"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { HEADER_GRADIENT_STYLES } from "../constants/constants";

export function SavingTipsSkeleton() {
  return (
    <div className="space-y-6">
      <div
        className={`rounded-3xl p-6 sm:p-8 shadow-md ${HEADER_GRADIENT_STYLES}`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-48 bg-white/20" />
            <Skeleton className="h-10 w-36 bg-white/30" />
            <Skeleton className="h-4 w-64 bg-white/20" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-24 bg-white/20 rounded-xl" />
            <Skeleton className="h-16 w-24 bg-white/20 rounded-xl" />
            <Skeleton className="h-16 w-24 bg-white/20 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-24 rounded-xl" />
      </div>

      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col sm:flex-row overflow-hidden rounded-2xl border border-border bg-card shadow-2xs"
          >
            <div className="flex sm:flex-col items-center justify-center gap-2 px-5 py-4 sm:py-6 sm:w-44 shrink-0 bg-muted/50">
              <Skeleton className="h-3 w-10 rounded-md" />
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-3 w-14 rounded-md" />
            </div>

            <div className="flex-1 space-y-3 p-5">
              <div className="flex items-center gap-2 flex-wrap">
                <Skeleton className="h-6 w-32 rounded-full" />
                <Skeleton className="h-6 w-40 rounded-full" />
              </div>
              <Skeleton className="h-6 w-2/3 rounded-md" />
              <Skeleton className="h-4 w-11/12 rounded-md" />
              <div className="flex items-center justify-between gap-4 pt-1">
                <Skeleton className="h-4 w-40 rounded-md" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
