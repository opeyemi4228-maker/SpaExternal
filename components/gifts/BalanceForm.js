"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { checkBalanceAction } from "@/app/actions/giftcards";

export default function BalanceForm() {
  const [state, action, pending] = useActionState(checkBalanceAction, null);
  return (
    <div className="card mx-auto max-w-lg p-8">
      <form action={action}>
        <label htmlFor="code" className="field-label">Gift card code</label>
        <div className="flex gap-2">
          <input id="code" name="code" className="field font-mono uppercase tracking-widest" placeholder="XXXX-XXXX-XXXX" autoComplete="off" />
          <button className="btn-primary shrink-0" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check"}</button>
        </div>
      </form>
      {state?.error && <p className="field-error">{state.error}</p>}
      {state?.ok && (
        <div className="mt-6 rounded-2xl bg-mist/60 p-5 text-center">
          <p className="text-sm text-stone">Remaining balance</p>
          <p className="font-display text-5xl text-forest">₦{state.card.balance.toLocaleString("en-NG")}</p>
          <p className="mt-1 text-sm text-stone">
            of ₦{state.card.initialValue.toLocaleString("en-NG")} · {state.card.expired ? "expired" : `valid until ${new Date(state.card.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`}
          </p>
          {state.card.balance > 0 && <Link href="/book" className="btn-primary btn-sm mt-4">Book a treatment</Link>}
        </div>
      )}
    </div>
  );
}
