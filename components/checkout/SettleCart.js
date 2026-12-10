"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { settleCartAfterOrder } from "@/app/actions/checkout";

/** Runs once on a paid order's page: empties the bag that placed it and refreshes the header count. */
export default function SettleCart({ token }) {
  const router = useRouter();
  useEffect(() => {
    settleCartAfterOrder(token).then((r) => r?.ok && router.refresh());
  }, [token, router]);
  return null;
}
