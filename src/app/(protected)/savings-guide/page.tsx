"use client";

import Link from "next/link";
import { Lightbulb, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { savingTipService } from "@/features/saving_tips/services/saving_tip.service";
import { PlanGate } from "@/features/subscriptions/components/PlanAccess";
import { GeneralTipsSection } from "@/features/content";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";

function GuideSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6" role="status" aria-label="Loading your household guide">
      <Skeleton className="h-9 w-40 ml-auto rounded-lg" />
      <div className="space-y-3 border-b pb-4">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-8 w-80 max-w-full" />
        <Skeleton className="h-4 w-full" />
      </div>
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
    </div>
  );
}

export default function SavingsGuidePage() {
  return (
    <PlanGate feature="printable_guide" pageTitle="Savings Guide">
      {(enforced) => <SavingsGuide protectedInput={enforced} />}
    </PlanGate>
  );
}

function SavingsGuide({ protectedInput }: Readonly<{ protectedInput: boolean }>) {
  const { data: tips = [], isLoading, error } = useQuery({
    queryKey: protectedInput ? ["savingTips", "guide"] : ["savingTips"],
    queryFn: () => savingTipService.getSavingTips(protectedInput),
  });
  const current = tips.filter((tip) =>
    (tip.status === "active" || tip.status === "completed") && !tip.review_reasons?.length,
  );
  if (isLoading) return <GuideSkeleton />;
  if (error) return <ErrorScreen title="Couldn't load your guide" homeHref="/savings-tips" />;
  return (
    <div className="mx-auto max-w-3xl space-y-6 print:text-black">
      <div className="flex flex-wrap items-center justify-between gap-3" data-print-hidden>
        <Link href="/savings-tips" className="text-sm underline">Back to Savings Tips</Link>
        <Button onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" />Print or save as PDF</Button>
      </div>
      <section className="space-y-2 border-b pb-4">
        <p className="text-sm font-semibold text-primary print:text-black">WattTipid · Household guide</p>
        <h1 className="text-3xl font-bold">Small actions for your home</h1>
        <p className="text-sm text-muted-foreground print:text-black">Keep this guide somewhere your household can see it. Tick an action after doing it. Estimates are potential savings, not a reduction already measured on your bill.</p>
      </section>
      {current.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center" data-print-hidden>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Lightbulb className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-bold">No personal tips to print yet</h2>
          <p className="max-w-md text-sm text-muted-foreground">Get tips for your own appliances first. They will appear here as a checklist you can print.</p>
          <Link href="/savings-tips" className={buttonVariants({ className: "rounded-lg" })}>Go to Savings Tips</Link>
        </div>
      ) : (
        <ol className="space-y-4">
          {current.map((tip, index) => (
            <li key={tip.id} className="break-inside-avoid rounded-xl border p-4 space-y-2 print:border-gray-500">
              <h2 className="flex items-start gap-2 font-bold">
                <span className="mt-0.5 h-4 w-4 shrink-0 rounded-sm border-2 border-current" aria-hidden="true" />
                <span>{index + 1}. {tip.title}</span>
              </h2>
              <p className="text-sm">{tip.appliance_name} · Priority: {tip.priority.toLowerCase()} · Effort: {tip.effort_level.toLowerCase()} · {tip.status === "completed" ? "Marked done in WattTipid" : "To do"}</p>
              <p className="text-sm whitespace-pre-line">{tip.description}</p>
              {tip.estimated_monthly_savings != null && <p className="text-sm font-medium">Estimated potential: ₱{tip.estimated_monthly_savings.toLocaleString("en-PH", { maximumFractionDigits: 2 })}/month. Do not add overlapping actions together.</p>}
              {tip.basis && <p className="text-xs">Basis: ₱{tip.basis.electricity_rate_php_kwh}/kWh · {tip.basis.projection_days} days · {tip.basis.bill ? `${tip.basis.bill.billing_month} bill` : "appliance estimates"}.</p>}
              {tip.source_url && /^https?:\/\//i.test(tip.source_url) && <p className="text-xs break-words">Source: <a className="underline" href={tip.source_url} target="_blank" rel="noopener noreferrer">{tip.source_name || tip.source_url}</a><span className="hidden print:inline"> ({tip.source_url})</span></p>}
            </li>
          ))}
        </ol>
      )}
      <GeneralTipsSection />
      <p className="border-t pt-3 text-xs">Refresh this guide after changing appliances, usage or electricity rates. Compare your next saved bill in Savings Report to see actual bill differences.</p>
    </div>
  );
}
