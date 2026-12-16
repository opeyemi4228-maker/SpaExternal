/**
 * Client & staff messaging (spec §10).
 *
 * Every message becomes a MessageLog row. Rows due now are sent at once; rows
 * with a future `scheduledFor` (reminders, aftercare, review requests, gift-card
 * delivery) sit in the outbox until /api/cron/dispatch sends them. Cancelling a
 * booking cancels its scheduled rows, so nobody is reminded of an appointment
 * that no longer exists.
 *
 * Providers: WhatsApp Business Platform (Meta Cloud API), Termii SMS, Postmark
 * email. A channel without credentials is LOGGED (written to the log and the
 * server console) instead of sent, so development needs no accounts.
 *
 * WhatsApp business-initiated messages must use Meta-approved templates. Each
 * template id below is submitted to Meta under the same name, with the body
 * variables in the order given by `params`.
 */
import "server-only";
import { db } from "./db";
import { naira } from "./money";
import { fmtDate, fmtTime, fmtDateLong, fmtDuration } from "./time";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const url = (path) => `${SITE_URL}${path}`;

// ─── Templates ──────────────────────────────────────────────────────────────
// Each returns { text, subject, params } — text for SMS/email/log, params for WhatsApp.

const TEMPLATES = {
  booking_confirmed: (v) => ({
    subject: `Your booking is confirmed: ${v.service}, ${fmtDate(v.start)}`,
    text: `Hi ${v.name}, your ${v.service} is confirmed for ${fmtDate(v.start)}, ${fmtTime(v.start)}${v.therapist ? ` with ${v.therapist}` : ""}. Please arrive 15 min early. Ref ${v.ref}. Manage booking: ${url(`/booking/${v.token}`)}`,
    params: [v.name, v.service, `${fmtDate(v.start)}, ${fmtTime(v.start)}`, v.therapist ?? "our team", url(`/booking/${v.token}`)],
  }),
  intake_form: (v) => ({
    subject: "Please complete your health form before your visit",
    text: `Hi ${v.name}, please complete your short health form before your visit so your therapist can tailor your treatment: ${url(`/booking/${v.token}/health`)}`,
    params: [v.name, url(`/booking/${v.token}/health`)],
  }),
  reminder_24h: (v) => ({
    subject: `Reminder: ${v.service} tomorrow at ${fmtTime(v.start)}`,
    text: `Reminder: your ${v.service} is tomorrow at ${fmtTime(v.start)}. Confirm or reschedule here: ${url(`/booking/${v.token}`)}`,
    params: [v.service, fmtTime(v.start), url(`/booking/${v.token}`)],
  }),
  reminder_2h: (v) => ({
    subject: `See you at ${fmtTime(v.start)} today`,
    text: `See you at ${fmtTime(v.start)} today! Directions: ${v.mapUrl}`,
    params: [fmtTime(v.start), v.mapUrl],
  }),
  aftercare: (v) => ({
    subject: "Thank you for visiting ESB Brand",
    text: `Thank you for visiting, ${v.name}! Drink plenty of water today and take it easy. Shop the products from your treatment: ${url("/shop?recommended=1")}`,
    params: [v.name, url("/shop?recommended=1")],
  }),
  review_request: (v) => ({
    subject: "How was your visit?",
    text: `How was your visit, ${v.name}? Tap to rate us, it takes 30 seconds: ${url(`/booking/${v.token}/review`)}`,
    params: [v.name, url(`/booking/${v.token}/review`)],
  }),
  booking_cancelled: (v) => ({
    subject: `Booking ${v.ref} cancelled`,
    text: `Your booking ${v.ref} (${v.service}, ${fmtDate(v.start)}) has been cancelled. ${v.outcome} Book again anytime: ${url("/book")}`,
    params: [v.ref, v.service, fmtDate(v.start), v.outcome, url("/book")],
  }),
  booking_rescheduled: (v) => ({
    subject: `Booking moved to ${fmtDate(v.start)}, ${fmtTime(v.start)}`,
    text: `Done! Your ${v.service} is now on ${fmtDate(v.start)} at ${fmtTime(v.start)}. Manage booking: ${url(`/booking/${v.token}`)}`,
    params: [v.service, `${fmtDate(v.start)}, ${fmtTime(v.start)}`, url(`/booking/${v.token}`)],
  }),
  booking_payment_issue: (v) => ({
    subject: `About your booking ${v.ref}`,
    text: `Hi ${v.name}, we received your payment for ${v.ref} but the time you chose was taken while payment was processing. Our team will call you shortly to rebook or refund in full.`,
    params: [v.name, v.ref],
  }),
  waitlist_opening: (v) => ({
    subject: `A slot just opened for ${v.service}`,
    text: `Good news, ${v.name}: a ${v.service} slot just opened on ${fmtDateLong(v.date)}. First to book gets it: ${url(`/book?service=${v.serviceSlug}&date=${v.dateKey}`)}`,
    params: [v.name, v.service, fmtDateLong(v.date), url(`/book?service=${v.serviceSlug}&date=${v.dateKey}`)],
  }),
  order_confirmed: (v) => ({
    subject: `Order ${v.ref} confirmed`,
    text: `Thank you, ${v.name}! Order ${v.ref} (${naira(v.total)}) is confirmed. ${v.fulfilment === "PICKUP" ? "We'll let you know when it's ready for pickup." : v.fulfilment === "DIGITAL" ? "Your gift cards and credits are on their way." : "We'll let you know when it ships."} Track: ${url(`/orders/${v.token}`)}`,
    params: [v.name, v.ref, naira(v.total), url(`/orders/${v.token}`)],
  }),
  order_status: (v) => ({
    subject: `Order ${v.ref}: ${v.statusLabel}`,
    text: `Order ${v.ref}: ${v.statusLabel}. ${v.note ?? ""} Track: ${v.trackingUrl ?? url(`/orders/${v.token}`)}`.replace(/\s+/g, " "),
    params: [v.ref, v.statusLabel, v.trackingUrl ?? url(`/orders/${v.token}`)],
  }),
  gift_card_delivered: (v) => ({
    subject: `${v.buyer} sent you an ESB Brand gift card`,
    text: `${v.buyer} sent you a ${naira(v.amount)} ESB Brand gift card!${v.message ? ` “${v.message}”` : ""} Code: ${v.code}. Valid until ${fmtDate(v.expiresAt)}. View & book: ${url(`/gift-cards/view/${v.code}`)}`,
    params: [v.buyer, naira(v.amount), v.code, url(`/gift-cards/view/${v.code}`)],
  }),
  gift_card_receipt: (v) => ({
    subject: `Your gift card for ${v.recipient} is scheduled`,
    text: `Thank you! Your ${naira(v.amount)} gift card for ${v.recipient} will be delivered on ${fmtDate(v.deliverAt)}. Code: ${v.code}.`,
    params: [naira(v.amount), v.recipient, fmtDate(v.deliverAt), v.code],
  }),
  package_purchased: (v) => ({
    subject: `Your ${v.packageName} credits are ready`,
    text: `Your ${v.packageName} is active with ${v.credits} credit${v.credits === 1 ? "" : "s"} valid until ${fmtDate(v.expiresAt)}. Book with your credits: ${url("/book")}`,
    params: [v.packageName, String(v.credits), fmtDate(v.expiresAt), url("/book")],
  }),
  package_expiring: (v) => ({
    subject: "Your treatment credits are expiring",
    text: `You have ${v.remaining} ${v.service} credit${v.remaining === 1 ? "" : "s"} expiring on ${fmtDate(v.expiresAt)}. Book now: ${url("/book")}`,
    params: [String(v.remaining), v.service, fmtDate(v.expiresAt), url("/book")],
  }),
  membership_welcome: (v) => ({
    subject: `Welcome to ${v.plan}`,
    text: `Welcome to ${v.plan}, ${v.name}! Your monthly credits are in your account and member pricing applies automatically. Book: ${url("/book")}`,
    params: [v.plan, v.name, url("/book")],
  }),
  membership_payment_failed: (v) => ({
    subject: "We couldn't process your membership payment",
    text: `We couldn't process your ${v.plan} payment. We'll retry on ${fmtDate(v.retryAt)}. Update your card: ${url("/account/membership")}`,
    params: [v.plan, fmtDate(v.retryAt), url("/account/membership")],
  }),
  otp: (v) => ({
    subject: `${v.code} is your ESB Brand code`,
    text: `${v.code} is your ESB Brand verification code. It expires in 10 minutes. Never share it.`,
    params: [v.code],
  }),
  referral_reward: (v) => ({
    subject: "You earned a referral reward",
    text: `${v.friend} just had their first visit, so ${naira(v.amount)} store credit has been added to your account. Thank you for sharing!`,
    params: [v.friend, naira(v.amount)],
  }),
  // ── Staff alerts ──
  staff_new_booking: (v) => ({
    subject: `New online booking ${v.ref}`,
    text: `New booking: ${v.client}, ${v.service}, ${fmtDate(v.start)} ${fmtTime(v.start)}, ${v.room} (${v.ref}, ${fmtDuration(v.duration)})`,
    params: [v.client, v.service, `${fmtDate(v.start)} ${fmtTime(v.start)}`, v.room],
  }),
  staff_new_order: (v) => ({
    subject: `New online order ${v.ref}`,
    text: `New online order ${v.ref}: ${v.items} item(s), ${naira(v.total)}, ${v.fulfilment}. Open the fulfilment queue.`,
    params: [v.ref, String(v.items), naira(v.total), v.fulfilment],
  }),
  staff_low_stock: (v) => ({
    subject: `Low stock: ${v.product}`,
    text: `Low stock: ${v.product} (${v.onHand} left, reorder level ${v.reorderLevel})`,
    params: [v.product, String(v.onHand), String(v.reorderLevel)],
  }),
  course_application_paid: (v) => ({
    subject: `Your place on ${v.course} is held`,
    text: `Thank you, ${v.name}! We've received ${naira(v.paid)} for ${v.course}, starting ${fmtDateLong(v.start)}.${v.balance ? ` The balance of ${naira(v.balance)} is due before the first day.` : ""} Ref ${v.ref}. Your application: ${url(`/institute/application/${v.token}`)}`,
    params: [v.name, v.course, fmtDateLong(v.start), naira(v.paid), url(`/institute/application/${v.token}`)],
  }),
  staff_alert: (v) => ({ subject: v.subject, text: v.text, params: [v.text] }),
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES);

export function render(template, vars) {
  const fn = TEMPLATES[template];
  if (!fn) throw new Error(`Unknown message template: ${template}`);
  return fn(vars);
}

// ─── Providers ──────────────────────────────────────────────────────────────

const configured = {
  WHATSAPP: () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
  SMS: () => Boolean(process.env.TERMII_API_KEY),
  EMAIL: () => Boolean(process.env.POSTMARK_SERVER_TOKEN),
};

export function channelConfigured(channel) {
  return configured[channel]?.() ?? false;
}

async function sendWhatsApp(to, template, rendered) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to.replace("+", ""),
      type: "template",
      template: {
        name: template,
        language: { code: "en" },
        components: [{ type: "body", parameters: rendered.params.map((text) => ({ type: "text", text: String(text) })) }],
      },
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message ?? `WhatsApp HTTP ${res.status}`);
  return json?.messages?.[0]?.id ?? null;
}

async function sendSms(to, rendered) {
  const res = await fetch("https://api.ng.termii.com/api/sms/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: process.env.TERMII_API_KEY,
      to: to.replace("+", ""),
      from: process.env.TERMII_SENDER_ID ?? "RejuvSpa",
      sms: rendered.text,
      type: "plain",
      channel: "dnd", // transactional route: reaches DND-registered numbers
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message ?? `Termii HTTP ${res.status}`);
  return json?.message_id ?? null;
}

function emailHtml(rendered) {
  const linked = rendered.text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" style="color:#2f4a3f">$1</a>');
  return `<!doctype html><html><body style="margin:0;background:#f7f2ea;font-family:Helvetica,Arial,sans-serif;color:#1f2a24">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf9;border-radius:16px;overflow:hidden">
<tr><td style="background:#2f4a3f;padding:28px 32px;color:#f7f2ea;font-family:Georgia,serif;font-size:22px;letter-spacing:3px">ESB <span style="font-size:12px;letter-spacing:4px">BRAND</span></td></tr>
<tr><td style="padding:32px;font-size:16px;line-height:1.6">${linked}</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #efe7da;font-size:12px;color:#6b746e">ESB Brand · You're receiving this because of a booking, order or account with us. <a href="${url("/account/settings")}" style="color:#6b746e">Communication preferences</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendEmail(to, rendered) {
  const res = await fetch("https://api.postmarkapp.com/email", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Postmark-Server-Token": process.env.POSTMARK_SERVER_TOKEN,
    },
    body: JSON.stringify({
      From: process.env.EMAIL_FROM ?? "ESB Brand <hello@rejuvenatingspa.ng>",
      To: to,
      Subject: rendered.subject,
      TextBody: rendered.text,
      HtmlBody: emailHtml(rendered),
      MessageStream: "outbound",
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ErrorCode) throw new Error(json?.Message ?? `Postmark HTTP ${res.status}`);
  return json?.MessageID ?? null;
}

/** Send one MessageLog row now. Updates its status. Never throws. */
export async function dispatch(log) {
  const rendered = { text: log.body, subject: log.subject, params: log.providerRef ? JSON.parse(log.providerRef) : [log.body] };
  try {
    if (!channelConfigured(log.channel)) {
      console.info(`[message:${log.channel}] → ${log.to} (${log.template})\n  ${log.body}`);
      return db.messageLog.update({ where: { id: log.id }, data: { status: "LOGGED", sentAt: new Date(), providerRef: null } });
    }
    let ref;
    if (log.channel === "WHATSAPP") ref = await sendWhatsApp(log.to, log.template, rendered);
    else if (log.channel === "SMS") ref = await sendSms(log.to, rendered);
    else ref = await sendEmail(log.to, rendered);
    return db.messageLog.update({ where: { id: log.id }, data: { status: "SENT", sentAt: new Date(), providerRef: ref } });
  } catch (err) {
    console.error(`[message:${log.channel}] failed`, err.message);
    return db.messageLog.update({ where: { id: log.id }, data: { status: "FAILED", error: String(err.message).slice(0, 500) } });
  }
}

/**
 * Queue (and, if due, send) a message on one or more channels.
 * `to` = { phone, email }. Channels default to WhatsApp for phones and email
 * for emails; SMS is used when WhatsApp isn't configured but SMS is.
 */
export async function notify({ template, vars, to, channels, clientId = null, bookingId = null, orderId = null, scheduledFor = null }) {
  const rendered = render(template, vars);
  const wanted = channels ?? defaultChannels(to);
  const when = scheduledFor ?? new Date();
  const created = [];
  for (const channel of wanted) {
    const address = channel === "EMAIL" ? to.email : to.phone;
    if (!address) continue;
    created.push(
      await db.messageLog.create({
        data: {
          channel,
          template,
          to: address,
          subject: rendered.subject,
          body: rendered.text,
          // WhatsApp template params travel in providerRef until the row is sent.
          providerRef: JSON.stringify(rendered.params),
          clientId,
          bookingId,
          orderId,
          status: "SCHEDULED",
          scheduledFor: when,
        },
      })
    );
  }
  if (when <= new Date()) await Promise.all(created.map(dispatch));
  return created;
}

function defaultChannels(to) {
  const out = [];
  if (to.phone) out.push(channelConfigured("WHATSAPP") || !channelConfigured("SMS") ? "WHATSAPP" : "SMS");
  if (to.email) out.push("EMAIL");
  return out;
}

/** Alert the spa team (configured numbers/emails in Setting "alerts"). */
export async function alertStaff(template, vars, { kind = "bookings" } = {}) {
  const alerts = (await db.setting.findUnique({ where: { key: "alerts" } }))?.value ?? {};
  const target = alerts[kind] ?? alerts.default ?? {};
  if (!target.phone && !target.email) {
    console.info(`[staff-alert:${kind}] ${render(template, vars).text}`);
    return [];
  }
  return notify({ template, vars, to: target });
}

/** Send everything in the outbox that is due. Used by the cron route. */
export async function dispatchDue(limit = 100) {
  const due = await db.messageLog.findMany({
    where: { status: "SCHEDULED", scheduledFor: { lte: new Date() } },
    orderBy: { scheduledFor: "asc" },
    take: limit,
  });
  for (const log of due) await dispatch(log);
  return due.length;
}
