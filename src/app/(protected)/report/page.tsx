"use client";

import { SavingsReport } from "@/features/report/components/SavingsReport";
import { PlanGate } from "@/features/subscriptions/components/PlanAccess";

export default function ReportPage() {
  return (
    <div className="max-w-5xl mx-auto">
      <PlanGate feature="savings_reports" pageTitle="Savings Report">
        {(enforced) => <SavingsReport protectedInput={enforced} />}
      </PlanGate>
    </div>
  );
}
