"use client";

import { ReferenceSourceDetails } from "@/features/energy/components/ReferenceSourceDetails";

import { Pencil, Receipt, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AdminElectricityRate, RateStatus } from "../types/reference.types";

interface ElectricityRateTableProps {
  rates: AdminElectricityRate[];
  onEdit: (rate: AdminElectricityRate) => void;
  onDelete: (rate: AdminElectricityRate) => void;
}

const STATUS_STYLES: Record<RateStatus, { label: string; className: string }> = {
  current: {
    label: "In effect",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  upcoming: {
    label: "Upcoming",
    className: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  past: { label: "Past", className: "bg-muted text-muted-foreground" },
};

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const describePeriod = (rate: AdminElectricityRate) =>
  rate.effective_to
    ? `${formatDate(rate.effective_from)} – ${formatDate(rate.effective_to)}`
    : `From ${formatDate(rate.effective_from)}`;

export function ElectricityRateTable({
  rates,
  onEdit,
  onDelete,
}: Readonly<ElectricityRateTableProps>) {
  if (rates.length === 0) {
    return (
      <div className="rounded-2xl border border-border shadow-xs bg-card px-6 py-12 text-center">
        <div className="flex flex-col items-center gap-2">
          <Receipt className="h-10 w-10 text-muted-foreground/50" />
          <span className="text-sm font-semibold uppercase tracking-wider">
            No rates recorded yet
          </span>
          <span className="text-xs text-muted-foreground">
            Add your provider&apos;s current rate, e.g. VECO&apos;s ₱/kWh from the latest advisory.
          </span>
        </div>
      </div>
    );
  }

  // The API returns rates grouped by provider, newest first
  const providers = [...new Set(rates.map((r) => r.provider))];

  return (
    <div className="flex flex-col gap-6">
      {providers.map((provider) => (
        <section key={provider} className="space-y-2" aria-label={`${provider} rates`}>
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            {provider}
          </h3>
          <ul className="rounded-2xl border border-border shadow-xs bg-card divide-y divide-border/60">
            {rates
              .filter((rate) => rate.provider === provider)
              .map((rate) => {
                const status = STATUS_STYLES[rate.status];
                const canDelete = rate.status === "upcoming";
                return (
                  <li
                    key={rate.id}
                    className={cn(
                      "flex flex-col sm:flex-row sm:items-center gap-3 p-4 sm:px-5",
                      rate.status === "past" && "text-muted-foreground",
                    )}
                  >
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold tabular-nums text-foreground">
                          ₱{rate.rate_php_per_kwh.toFixed(4)}
                          <span className="ml-1 text-xs font-medium text-muted-foreground">
                            per kWh
                          </span>
                        </span>
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            status.className,
                          )}
                        >
                          {status.label}
                        </span>
                      </div>
                      <p className="text-sm tabular-nums">{describePeriod(rate)}</p>
                      {rate.notes && (
                        <p className="text-xs text-muted-foreground break-words">{rate.notes}</p>
                      )}
                        <ReferenceSourceDetails source={rate} />
                    </div>
                    <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(rate)}
                        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                        title={canDelete ? "Edit" : "Edit notes"}
                        aria-label={`Edit ${provider} rate from ${rate.effective_from}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(rate)}
                        disabled={!canDelete}
                        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
                        title={canDelete ? "Delete" : "Rates already in effect are kept as history"}
                        aria-label={`Delete ${provider} rate from ${rate.effective_from}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
