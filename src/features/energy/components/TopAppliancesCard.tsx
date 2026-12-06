"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppliances } from "../hooks/useAppliances";
import { CATEGORY_COLORS } from "../constants/constants";
import { formatPeso } from "../utils/estimates";
import { consumptionShare, formatShare, rankByConsumption } from "../utils/consumption";

const TOP_COUNT = 5;

interface TopAppliancesCardProps {
  electricityRate: number;
}

/** Every appliance's monthly consumption, highest first (the top few until expanded) */
export function TopAppliancesCard({
  electricityRate,
}: Readonly<TopAppliancesCardProps>) {
  const { appliances, isLoading } = useAppliances();
  const [showAll, setShowAll] = useState(false);

  if (isLoading) {
    return <Skeleton className="h-full min-h-80 rounded-2xl" />;
  }

  const active = appliances.filter((a) => a.is_active && a.monthly_kwh > 0);
  const totalKwh = active.reduce((sum, a) => sum + a.monthly_kwh, 0);
  const ranked = rankByConsumption(active);
  const top = showAll ? ranked : ranked.slice(0, TOP_COUNT);
  const topFew = ranked.slice(0, TOP_COUNT);
  const topShare =
    totalKwh > 0
      ? Math.round((topFew.reduce((sum, a) => sum + a.monthly_kwh, 0) / totalKwh) * 100)
      : 0;

  return (
    <Card className="rounded-2xl shadow-sm h-full">
      <CardContent className="p-5 sm:p-6 flex flex-col gap-4 h-full">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Monthly consumption by appliance
            </h2>
            <p className="text-sm text-muted-foreground">
              Highest first · {totalKwh.toFixed(1)} kWh in all · cost at ₱{electricityRate.toFixed(2)} per kWh
            </p>
          </div>
          <Link
            href="/appliances"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Manage appliances
          </Link>
        </div>

        {top.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Add your appliances to see which ones cost the most.
          </p>
        ) : (
          <ol className="space-y-3.5">
            {top.map((app, index) => {
              const share = consumptionShare(app, totalKwh);
              const color = CATEGORY_COLORS[app.category] ?? CATEGORY_COLORS.Other;
              return (
                <li key={app.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      <span className="font-bold text-muted-foreground mr-2">
                        {index + 1}
                      </span>
                      <span className="font-semibold text-foreground">
                        {app.name}
                      </span>
                      {(app.quantity ?? 1) > 1 && (
                        <span className="text-muted-foreground"> × {app.quantity}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="font-bold text-foreground">
                        {app.monthly_kwh.toFixed(1)} kWh
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {formatPeso(app.monthly_kwh * electricityRate)} · {formatShare(share)}
                      </span>
                    </span>
                  </div>
                  <div
                    className="h-2 w-full rounded-full bg-muted overflow-hidden"
                    aria-hidden
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(share, 2)}%`, backgroundColor: color }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {ranked.length > TOP_COUNT && (
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="self-start text-sm font-semibold text-primary hover:underline cursor-pointer"
            aria-expanded={showAll}
          >
            {showAll ? `Show top ${TOP_COUNT} only` : `Show all ${ranked.length} appliances`}
          </button>
        )}

        {top.length > 0 && (
          <p className="mt-auto text-sm text-muted-foreground border-t pt-3">
            {ranked.length > TOP_COUNT
              ? `The top ${TOP_COUNT} make up ${topShare}% of your estimated usage. `
              : ""}
            <Link
              href="/savings-tips"
              className="font-semibold text-primary hover:underline"
            >
              See how to use them less
            </Link>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
