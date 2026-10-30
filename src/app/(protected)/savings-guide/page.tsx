"use client";

import Link from "next/link";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSavingTips } from "@/features/saving_tips";
import { GeneralTipsSection } from "@/features/content";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";

export default function SavingsGuidePage() {
  const { tips, isLoadingTips, tipsError } = useSavingTips();
  const current = tips.filter((tip) =>
    (tip.status === "active" || tip.status === "completed") && !tip.review_reasons?.length,
  );
  if (isLoadingTips) return <p role="status">Loading your household guide…</p>;
  if (tipsError) return <ErrorScreen title="Couldn't load your guide" homeHref="/savings-tips" />;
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
      {current.length === 0 ? <p>No current personal tips to print. Generate or update your Savings Tips first. General guidance is listed below.</p> : (
        <ol className="space-y-4">
          {current.map((tip, index) => (
            <li key={tip.id} className="break-inside-avoid rounded-xl border p-4 space-y-2 print:border-gray-500">
              <h2 className="font-bold">☐ {index + 1}. {tip.title}</h2>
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
