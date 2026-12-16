/**
 * Skin Institute: courses, intakes (dates and seats) and paid applications.
 *
 * An application holds no seat until it is paid (in full, or the deposit when
 * the course has one). Paystack and the test checkout both land in
 * finalizeCourseApplication through lib/payments, which is idempotent.
 */
import "server-only";
import { cache } from "react";
import { db } from "./db";
import * as paystack from "./payments/paystack";
import { paymentRef, code, secretToken } from "./ids";
import { normalizePhone } from "./phone";
import { notify, alertStaff } from "./notify";

const HOLDING = ["DEPOSIT_PAID", "PAID", "ACCEPTED"];

async function seatsTaken(intakeIds) {
  if (!intakeIds.length) return {};
  const rows = await db.courseApplication.groupBy({ by: ["intakeId"], where: { intakeId: { in: intakeIds }, status: { in: HOLDING } }, _count: true });
  return Object.fromEntries(rows.map((r) => [r.intakeId, r._count]));
}

function withSeats(course, taken, now = new Date()) {
  const intakes = course.intakes
    .filter((i) => i.startDate > now)
    .map((i) => {
      const left = Math.max(0, i.seats - (taken[i.id] ?? 0));
      return { ...i, seatsLeft: left, canApply: i.isOpen && left > 0 };
    });
  return { ...course, intakes };
}

export const getCourses = cache(async () => {
  const courses = await db.course.findMany({
    where: { isPublished: true },
    include: { intakes: { orderBy: { startDate: "asc" } } },
    orderBy: { sort: "asc" },
  });
  const taken = await seatsTaken(courses.flatMap((c) => c.intakes.map((i) => i.id)));
  return courses.map((c) => withSeats(c, taken));
});

export const getCourse = cache(async (slug) => {
  const course = await db.course.findUnique({ where: { slug }, include: { intakes: { orderBy: { startDate: "asc" } } } });
  if (!course || !course.isPublished) return null;
  return withSeats(course, await seatsTaken(course.intakes.map((i) => i.id)));
});

export class ApplicationError extends Error {
  constructor(message, field) {
    super(message);
    this.field = field;
  }
}

/** Create the application and its payment; returns the URL to pay at. */
export async function startApplication(input) {
  const intake = await db.courseIntake.findUnique({ where: { id: input.intakeId }, include: { course: true } });
  if (!intake || !intake.course.isPublished || intake.startDate <= new Date()) throw new ApplicationError("Please choose one of the dates shown.", "intakeId");
  const taken = (await seatsTaken([intake.id]))[intake.id] ?? 0;
  if (!intake.isOpen || taken >= intake.seats) throw new ApplicationError("Sorry, that date has just filled. Please choose another.", "intakeId");

  const phone = normalizePhone(input.phone);
  if (!phone) throw new ApplicationError("Please enter a valid phone number.", "phone");
  const { course } = intake;
  const payOption = input.payOption === "DEPOSIT" && course.deposit ? "DEPOSIT" : "FULL";
  const amount = payOption === "DEPOSIT" ? course.deposit : course.fee;

  const application = await db.courseApplication.create({
    data: {
      ref: `ESI-${code(6)}`,
      accessToken: secretToken(),
      intakeId: intake.id,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      phone,
      experience: input.experience || null,
      motivation: input.motivation || null,
      payOption,
      amountDue: course.fee,
    },
  });
  const payment = await db.payment.create({
    data: {
      ref: paymentRef("CRS"),
      provider: paystack.isLive() ? "PAYSTACK" : "TEST",
      purpose: "COURSE",
      amount,
      courseApplicationId: application.id,
      email: application.email,
    },
  });
  const { url } = await paystack.initialize({
    ref: payment.ref,
    amount,
    email: application.email,
    callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/payments/callback`,
    metadata: { purpose: "COURSE", course: course.slug, application: application.ref },
  });
  return { url, application };
}

/** Mark a course payment as received. Safe to call more than once. */
export async function finalizeCourseApplication(applicationId, gateway) {
  const result = await db.$transaction(async (tx) => {
    if (gateway) {
      const updated = await tx.payment.updateMany({
        where: { id: gateway.paymentId, status: { in: ["PENDING", "FAILED"] } },
        data: { status: "SUCCESS", paidAt: new Date(), gatewayRef: gateway.gatewayRef, channel: gateway.channel, raw: gateway.raw ?? undefined },
      });
      if (!updated.count) return { already: true };
    }
    const paid = await tx.payment.aggregate({ where: { courseApplicationId: applicationId, status: "SUCCESS" }, _sum: { amount: true } });
    const app = await tx.courseApplication.findUnique({ where: { id: applicationId } });
    if (!app) return null;
    const amountPaid = paid._sum.amount ?? 0;
    const status = amountPaid >= app.amountDue ? "PAID" : amountPaid > 0 ? "DEPOSIT_PAID" : app.status;
    const next = await tx.courseApplication.update({
      where: { id: applicationId },
      data: { amountPaid, status: ["ACCEPTED", "DECLINED", "CANCELLED"].includes(app.status) ? app.status : status, paidAt: app.paidAt ?? new Date() },
      include: { intake: { include: { course: true } } },
    });
    return { app: next };
  });
  if (!result?.app) return result;

  const { app } = result;
  const vars = {
    name: app.firstName,
    course: app.intake.course.title,
    start: app.intake.startDate,
    ref: app.ref,
    paid: app.amountPaid,
    balance: Math.max(0, app.amountDue - app.amountPaid),
    token: app.accessToken,
  };
  await notify({ template: "course_application_paid", vars, to: { email: app.email, phone: app.phone } }).catch((e) => console.error("[course notify]", e));
  await alertStaff("staff_alert", {
    subject: `New Skin Institute application: ${app.intake.course.title}`,
    text: `${app.firstName} ${app.lastName} (${app.email}, ${app.phone}) applied for ${app.intake.course.title} and paid ₦${app.amountPaid.toLocaleString("en-NG")}. Ref ${app.ref}.`,
  }).catch(() => {});
  return result;
}

/** Pay what is left after a deposit. Returns the URL to pay at. */
export async function startBalancePayment(token) {
  const app = await db.courseApplication.findUnique({ where: { accessToken: token } });
  if (!app || !["DEPOSIT_PAID"].includes(app.status)) throw new ApplicationError("There is nothing left to pay on this application.");
  const amount = app.amountDue - app.amountPaid;
  const payment = await db.payment.create({
    data: { ref: paymentRef("CRS"), provider: paystack.isLive() ? "PAYSTACK" : "TEST", purpose: "COURSE", amount, courseApplicationId: app.id, email: app.email },
  });
  const { url } = await paystack.initialize({
    ref: payment.ref,
    amount,
    email: app.email,
    callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/payments/callback`,
    metadata: { purpose: "COURSE", application: app.ref, balance: true },
  });
  return { url };
}

export const getApplicationByToken = (token) =>
  db.courseApplication.findUnique({ where: { accessToken: token }, include: { intake: { include: { course: true } }, payments: { orderBy: { createdAt: "desc" } } } });
