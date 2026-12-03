"use client";

import Link from "next/link";
import { useAuth } from "@/features/authentication";
import { useDashboardSummary } from "@/features/energy";
import { BillSummaryCard } from "@/features/energy/components/BillSummaryCard";
import { TopAppliancesCard } from "@/features/energy/components/TopAppliancesCard";
import { EnergySavingScoreGauge } from "@/features/energy/components/EnergySavingScoreGauge";
import { ConsumptionTrendChart } from "@/features/energy/components/ConsumptionTrendChart";
import { CategoryPieChart } from "@/features/energy/components/CategoryPieChart";
import { BillHistoryChart } from "@/features/energy/components/BillHistoryChart";
import { AiInsightsBanner } from "@/features/energy/components/AiInsightsBanner";
import { DashboardSkeleton } from "@/features/energy/components/DashboardSkeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calculator, Sparkles, Plus } from "lucide-react";
import { dashboardFailure } from "@/features/energy/utils/dashboardFailure";

export default function DashboardPage() {
  const { user, logout, isLoggingOut } = useAuth();
  const { summary, isLoading, error, refetch, isFetching } = useDashboardSummary();
  const failure = dashboardFailure(error, typeof navigator === "undefined" ? undefined : navigator.onLine);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const getCurrentMonthYear = () => {
    return new Date().toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (!summary || (error && failure.accessDenied)) {
    return <ErrorScreen title={failure.title} description={failure.description}
      reference={failure.reference}
      retryLabel={failure.signIn ? "Sign in again" : "Try again"}
      isRetrying={isFetching || isLoggingOut}
      onRetry={failure.signIn ? () => logout() : () => { void refetch(); }} />;
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {!!error && <div role="alert" className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
        <p className="font-semibold">Showing the last loaded overview</p>
        <p>These figures may be out of date. {failure.description}</p>
        {failure.reference && <p className="break-all text-xs font-mono">{failure.reference}</p>}
        <Button type="button" variant="outline" disabled={isFetching} onClick={() => { void refetch(); }}>
          {isFetching ? "Trying again…" : "Try again"}
        </Button>
      </div>}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-foreground">
            {getGreeting()}, {user?.first_name || "Juan"}!
          </h1>
          <p className="text-sm font-medium text-muted-foreground">
            Here&apos;s your household energy overview and smart bill
            projections for{" "}
            <span className="font-bold">{getCurrentMonthYear()}</span>.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link href="/chat">
            <Button
              variant="outline"
              className="gap-2 rounded-2xl font-semibold text-xs shadow-sm"
            >
              <Sparkles className="size-4 text-primary" />
              <span>Ask WattBot</span>
            </Button>
          </Link>
          <Link href="/appliances">
            <Button className="gap-2 rounded-2xl font-semibold text-xs shadow-sm">
              <Plus className="size-4" />
              <span>Add Appliance</span>
            </Button>
          </Link>
        </div>
      </div>

      <AiInsightsBanner summary={summary} />

      <div
        data-tour="dashboard-stats"
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        <Card className="rounded-2xl shadow-sm h-full">
          <CardContent className="p-5 sm:p-6 flex flex-col gap-4 h-full">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <Calculator className="size-4" />
              Estimated bill this month
            </div>
            {summary.appliance_count === 0 ? (
              <div className="flex flex-1 flex-col justify-between gap-3">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  No estimate yet. Add the appliances in your home and
                  we&apos;ll work out what they cost each month.
                </p>
                <Link href="/appliances" className="self-start">
                  <Button className="rounded-xl gap-2">
                    <Plus className="size-4" />
                    Add appliances
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {getCurrentMonthYear()}
                  </p>
                  <p className="text-3xl sm:text-4xl font-black tracking-tight">
                    ₱
                    {summary.estimated_monthly_cost.toLocaleString("en-PH", {
                      maximumFractionDigits: 0,
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {summary.total_monthly_kwh.toLocaleString("en-PH", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    kWh from {summary.appliance_count}{" "}
                    {summary.appliance_count === 1 ? "appliance" : "appliances"}
                    {summary.appliance_unit_count !== undefined &&
                      summary.appliance_unit_count > summary.appliance_count &&
                      ` (${summary.appliance_unit_count} units)`}
                  </p>
                </div>
                <p className="mt-auto text-xs text-muted-foreground border-t pt-3">
                  Worked out from your appliance list at ₱
                  {summary.electricity_rate_php_kwh.toFixed(2)} per kWh over{" "}
                  {summary.estimation_days ?? 30} days. Your real bill can
                  differ.
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <BillSummaryCard />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TopAppliancesCard
            electricityRate={summary.electricity_rate_php_kwh}
          />
        </div>
        <div data-tour="dashboard-score">
          <EnergySavingScoreGauge
            score={summary.energy_saving_score}
            status={summary.score_status}
            hasData={summary.appliance_count > 0}
          />
        </div>
      </div>

      <div
        data-tour="dashboard-chart"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <div>
          <ConsumptionTrendChart data={summary.monthly_trend} />
        </div>
        <div>
          <BillHistoryChart data={summary.monthly_trend} />
        </div>
      </div>

      <CategoryPieChart data={summary.category_shares} />
    </div>
  );
}
