"use client";

import IntakeForm from "@/components/booking/IntakeForm";
import { intakeAction } from "@/app/actions/manage";

export default function HealthFormClient({ token, conditions }) {
  return <IntakeForm conditions={conditions} onSubmit={(answers) => intakeAction(token, answers)} />;
}
