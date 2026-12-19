"use client";

import { Pencil, Trash2, Plug } from "lucide-react";
import { formatUsage } from "../utils/usage";
import { Button } from "@/components/ui/button";
import { ApplianceResponse } from "../types/types";
import { CATEGORY_COLORS } from "../constants/constants";
import { AnalysisStatusBadge } from "./AnalysisStatusBadge";
import { formatPeso } from "../utils/estimates";
import { consumptionShare, formatShare, rankByConsumption } from "../utils/consumption";

function QuantityBadge({ quantity }: Readonly<{ quantity?: number }>) {
  if (!quantity || quantity <= 1) return null;
  return (
    <span
      className="ml-2 inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground"
      title={`You have ${quantity} of these`}
    >
      × {quantity}
    </span>
  );
}

/** "40% running · 5 days/wk" when the appliance doesn't run full power every day */
function RunningPattern({ app }: Readonly<{ app: ApplianceResponse }>) {
  const duty = app.duty_cycle_percent ?? 100;
  const days = app.days_per_week ?? 7;
  const parts = [
    ...(duty < 100 ? [`${duty}% running`] : []),
    ...(days < 7 ? [`${days} ${days === 1 ? "day" : "days"}/wk`] : []),
  ];
  if (!parts.length) return null;
  return (
    <span
      className="block text-xs text-muted-foreground/80"
      title="Running time at full power and days used per week, from your appliance details"
    >
      {parts.join(" · ")}
    </span>
  );
}

/** Rank number by monthly consumption; blank for paused appliances */
function RankBadge({ rank }: Readonly<{ rank?: number }>) {
  return (
    <span
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        rank === 1
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground"
      }`}
      aria-label={rank ? `Rank ${rank} by monthly consumption` : "Not counted"}
    >
      {rank ?? "–"}
    </span>
  );
}

/** Thin bar sized to the appliance's share of the household's monthly kWh */
function UsageBar({ share, color, className = "" }: Readonly<{ share: number; color: string; className?: string }>) {
  return (
    <div className={`h-1.5 rounded-full bg-muted overflow-hidden ${className}`} aria-hidden>
      <div
        className="h-full rounded-full"
        style={{ width: `${share > 0 ? Math.max(share, 2) : 0}%`, backgroundColor: color }}
      />
    </div>
  );
}

interface ApplianceTableProps {
  appliances: ApplianceResponse[];
  onEdit: (appliance: ApplianceResponse) => void;
  onDelete: (id: string) => void;
  totalKwh: number;
  estimatedCost: number;
  electricityRate: number;
}

export function ApplianceTable({
  appliances,
  onEdit,
  onDelete,
  totalKwh,
  estimatedCost,
  electricityRate,
}: Readonly<ApplianceTableProps>) {
  const hasAppliances = appliances && appliances.length > 0;
  // Highest monthly consumption first; paused appliances go last and are not ranked
  const ranked = rankByConsumption(appliances ?? []);
  const shareOf = (app: ApplianceResponse) => consumptionShare(app, totalKwh);
  const colorOf = (app: ApplianceResponse) =>
    CATEGORY_COLORS[app.category] || CATEGORY_COLORS.Other;
  const rankOf = new Map(
    ranked.filter((a) => a.is_active).map((a, index) => [a.id, index + 1]),
  );

  return (
    <div data-tour="appliances-table" className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-2xl border border-border shadow-xs bg-card">
        {!hasAppliances ? (
          <div className="px-6 py-12 text-center text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <Plug className="h-10 w-10 text-muted-foreground/50" />
              <span className="text-sm font-semibold text-foreground uppercase tracking-wider">
                No Appliances Logged
              </span>
              <span className="text-xs text-muted-foreground">
                Use the{" "}
                <span className="text-primary font-semibold">
                  + Add Appliance
                </span>{" "}
                button to begin tracking your energy usage.
              </span>
            </div>
          </div>
        ) : (
          <>
            <p className="border-b border-border bg-muted/20 px-5 py-2.5 text-xs sm:text-sm text-muted-foreground">
              Ranked by <span className="font-semibold text-foreground">monthly use, highest first</span>
              {" · "}
              <span className="whitespace-nowrap">
                <span className="font-semibold text-foreground">{totalKwh.toFixed(1)} kWh</span> total
              </span>
            </p>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground/70 bg-muted/30">
                    <th className="pl-6 pr-2 py-3.5 font-semibold w-12" aria-label="Rank">#</th>
                    <th className="px-4 py-3.5 font-semibold">Appliance</th>
                    <th className="px-6 py-3.5 font-semibold">Category</th>
                    <th className="px-6 py-3.5 font-semibold">Savings tips</th>
                    <th className="px-6 py-3.5 text-right font-semibold">
                      Wattage
                    </th>
                    <th className="px-6 py-3.5 text-right font-semibold">
                      Hrs/Day
                    </th>
                    <th className="px-6 py-3.5 text-right font-semibold">
                      Monthly kWh ↓
                    </th>
                    <th className="px-6 py-3.5 text-right font-semibold">
                      Cost / month
                    </th>
                    <th className="px-6 py-3.5 text-center font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50 text-sm text-foreground">
                  {ranked.map((app) => (
                    <tr
                      key={app.id}
                      className={`transition-colors hover:bg-muted/40 ${
                        !app.is_active ? "opacity-50" : ""
                      }`}
                    >
                      <td className="pl-6 pr-2 py-4">
                        <RankBadge rank={rankOf.get(app.id)} />
                      </td>

                      <td className="px-4 py-4 font-semibold text-foreground">
                        {app.name}
                        <QuantityBadge quantity={app.quantity} />
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <span
                            className="size-2 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                CATEGORY_COLORS[app.category] ||
                                CATEGORY_COLORS.Other,
                            }}
                          />
                          {app.category}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <AnalysisStatusBadge status={app.analysis_status} />
                      </td>

                      <td className="px-6 py-4 text-right text-muted-foreground">
                        {app.wattage_watts} W
                      </td>

                      <td className="px-6 py-4 text-right text-muted-foreground">
                        {formatUsage(app.daily_usage_hours)}
                        <RunningPattern app={app} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        <span className="font-semibold text-foreground">
                          {app.monthly_kwh.toFixed(1)} kWh
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {app.is_active ? `${formatShare(shareOf(app))} of total` : "Paused"}
                        </span>
                        {app.is_active && (
                          <UsageBar
                            share={shareOf(app)}
                            color={colorOf(app)}
                            className="mt-1.5 ml-auto w-28"
                          />
                        )}
                      </td>

                      <td className="px-6 py-4 text-right font-bold text-foreground">
                        ≈ {formatPeso(app.monthly_kwh * electricityRate)}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEdit(app)}
                            className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDelete(app.id)}
                            className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-border/60">
              {ranked.map((app) => (
                <div
                  key={app.id}
                  className={`p-4 space-y-3 transition-colors ${
                    !app.is_active ? "opacity-50" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <RankBadge rank={rankOf.get(app.id)} />
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <h3 className="font-bold text-base text-foreground truncate leading-snug">
                        {app.name}
                        <QuantityBadge quantity={app.quantity} />
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              CATEGORY_COLORS[app.category] ||
                              CATEGORY_COLORS.Other,
                          }}
                        />
                        <span>{app.category}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      <AnalysisStatusBadge status={app.analysis_status} />
                      <div className="flex items-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(app)}
                          className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(app.id)}
                          className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-2 p-2.5 rounded-xl bg-muted/40 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                        Wattage
                      </span>
                      <span className="font-medium text-foreground">
                        {app.wattage_watts} W
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                        Usage
                      </span>
                      <span className="font-medium text-foreground">
                        {formatUsage(app.daily_usage_hours)}/day
                      </span>
                      <RunningPattern app={app} />
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                        Monthly
                      </span>
                      <span className="font-semibold text-foreground">
                        {app.monthly_kwh.toFixed(1)} kWh
                      </span>
                      {app.is_active && (
                        <span className="block text-[10px] text-muted-foreground">
                          {formatShare(shareOf(app))} of total
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                        Cost
                      </span>
                      <span className="font-bold text-foreground">
                        ≈ {formatPeso(app.monthly_kwh * electricityRate)}
                      </span>
                    </div>
                  </div>
                  {app.is_active && (
                    <UsageBar share={shareOf(app)} color={colorOf(app)} />
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t border-border bg-muted/30 px-5 py-4 text-xs sm:text-sm font-medium">
              <span className="text-muted-foreground">
                Total (
                <span className="text-foreground font-bold">
                  {appliances.length}
                </span>{" "}
                appliances)
              </span>
              <div className="flex items-center gap-6 sm:gap-10 w-full sm:w-auto justify-between sm:justify-end">
                <span className="text-muted-foreground">
                  <span className="text-foreground font-bold">
                    {totalKwh.toFixed(1)} kWh
                  </span>
                  /mo
                </span>
                <span className="text-muted-foreground">
                  About{" "}
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {formatPeso(estimatedCost)}
                  </span>{" "}
                  a month
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
