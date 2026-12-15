import { redirect } from "next/navigation";

/** /signup is a friendly address for the Create account tab. */
export default async function SignupPage({ searchParams }) {
  const { next } = await searchParams;
  const q = new URLSearchParams({ mode: "signup", ...(typeof next === "string" ? { next } : {}) });
  redirect(`/login?${q}`);
}
