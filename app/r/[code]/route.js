import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/** Referral links: /r/CODE remembers who referred this visitor for 30 days, then lands them on the home page. */
export async function GET(req, { params }) {
  const { code } = await params;
  const clean = String(code ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  const res = NextResponse.redirect(new URL("/?welcome=friend", req.nextUrl.origin));
  if (clean && (await db.client.findUnique({ where: { referralCode: clean }, select: { id: true } }))) {
    res.cookies.set("rs_ref", clean, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return res;
}
