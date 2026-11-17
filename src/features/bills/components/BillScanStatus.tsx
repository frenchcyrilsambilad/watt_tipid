"use client";

import { useEffect, useState } from "react";
import { Check, FileText, Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = ["Add your bill", "We read it", "You check it", "Save"] as const;

/** Where the household is in the scan flow (0 = add, 1 = reading, 2 = checking) */
export function BillSteps({ current }: Readonly<{ current: 0 | 1 | 2 }>) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm" aria-label="Steps">
      {STEPS.map((label, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={isCurrent ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-xs font-bold",
                isDone && "bg-primary text-primary-foreground",
                isCurrent && "bg-primary/15 text-primary ring-2 ring-primary",
                !isDone && !isCurrent && "bg-muted text-muted-foreground",
              )}
            >
              {isDone ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span className={cn("font-medium", isCurrent ? "text-foreground" : "text-muted-foreground")}>
              {label}
            </span>
            {index < STEPS.length - 1 && <span className="text-muted-foreground/50" aria-hidden>→</span>}
          </li>
        );
      })}
    </ol>
  );
}

const SLOW_AFTER_SECONDS = 20;

/** Shown while the AI reads the bill */
export function BillReading({
  previewUrl,
  fileName,
  onCancel,
}: Readonly<{ previewUrl: string | null; fileName: string | null; onCancel: () => void }>) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      role="status"
      className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-border bg-card p-6 sm:p-8"
    >
      <div className="relative w-32 shrink-0">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of the user's own file
          <img src={previewUrl} alt="" className="max-h-44 w-full rounded-xl object-cover opacity-80" />
        ) : (
          <div className="flex h-36 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <FileText className="size-10" />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-background/90 p-2 shadow">
            <Loader2 className="size-6 animate-spin text-primary" />
          </span>
        </div>
      </div>
      <div className="flex-1 space-y-2 text-center sm:text-left">
        <p className="text-lg font-semibold">Reading your bill…</p>
        <p className="text-sm text-muted-foreground">
          Finding the billing period, kWh, amount due and due date. This usually takes 5–20 seconds.
        </p>
        {fileName && <p className="text-xs text-muted-foreground truncate">{fileName}</p>}
        {seconds >= SLOW_AFTER_SECONDS && (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            Still reading. A slow connection or a busy AI can take up to a minute.
          </p>
        )}
        <Button type="button" variant="outline" onClick={onCancel} className="rounded-xl mt-2">
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** Why a scan failed, with ways forward */
export function BillScanError({
  message,
  onEnterManually,
  onRetrySame,
}: Readonly<{
  message: string;
  onEnterManually: () => void;
  /** Offered when the failure was temporary (AI busy, connection), not the photo */
  onRetrySame?: () => void;
}>) {
  return (
    <div role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-3">
      <p className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-100">
        <TriangleAlert className="size-5 shrink-0" />
        {onRetrySame ? "The scan didn’t finish" : "We couldn’t read that file"}
      </p>
      <p className="text-sm text-amber-900 dark:text-amber-100">{message}</p>
      {!onRetrySame && (
        <ul className="text-sm text-amber-900/90 dark:text-amber-100/90 list-disc pl-5 space-y-0.5">
          <li>Lay the bill flat in good light, without shadows or glare.</li>
          <li>Fit the whole bill in the photo, including the amount and dates.</li>
          <li>Or upload the PDF of your e-bill instead of a photo.</li>
        </ul>
      )}
      <div className="flex flex-col sm:flex-row gap-2 pt-1">
        {onRetrySame && (
          <Button type="button" onClick={onRetrySame} className="rounded-xl">
            Retry scan
          </Button>
        )}
        <Button
          type="button"
          variant={onRetrySame ? "outline" : "default"}
          onClick={() => document.getElementById("bill-file")?.click()}
          className="rounded-xl"
        >
          Choose another file
        </Button>
        <Button type="button" variant="outline" onClick={onEnterManually} className="rounded-xl">
          Enter the details yourself
        </Button>
      </div>
    </div>
  );
}
