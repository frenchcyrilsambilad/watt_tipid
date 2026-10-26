"use client";

import { Loader2, RefreshCw, TriangleAlert, CircleX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AI_ASSISTANT_NAME } from "../constants/constants";

interface SavingTipsStatusPanelProps {
  isGenerating: boolean;
  isFailed: boolean;
  failureMessage?: string | null;
  needsUpdate: boolean;
  reviewReasons: string[];
  applianceCount: number;
  canGenerate: boolean;
  /** e.g. "5h 20m 10s" while the 24-hour wait is on */
  cooldownText: string | null;
  onGenerate: () => void;
}

/** Explains what is happening with the advice right now, and what to do */
export function SavingTipsStatusPanel({
  isGenerating,
  isFailed,
  failureMessage,
  needsUpdate,
  reviewReasons,
  applianceCount,
  canGenerate,
  cooldownText,
  onGenerate,
}: Readonly<SavingTipsStatusPanelProps>) {
  const waitNote = cooldownText ? (
    <p className="text-sm">
      You can make new tips in <strong>{cooldownText}</strong> (once every 24
      hours).
    </p>
  ) : null;

  if (isGenerating) {
    return (
      <div
        role="status"
        className="flex items-start gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5"
      >
        <Loader2 className="size-6 shrink-0 animate-spin text-primary" />
        <div className="space-y-1">
          <p className="font-semibold">
            {AI_ASSISTANT_NAME} is working out your tips
          </p>
          <p className="text-sm text-muted-foreground">
            Looking at your {applianceCount} appliances and your electricity
            rate. This usually takes under a minute. You can leave this page;
            your tips will be here when you come back.
          </p>
        </div>
      </div>
    );
  }

  const failedCard = isFailed ? (
    <div
      role="alert"
      className="flex items-start gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-5"
    >
      <CircleX className="size-6 shrink-0 text-destructive" />
      <div className="space-y-2">
        <p className="font-semibold">We couldn&apos;t make your tips</p>
        <p className="text-sm text-muted-foreground">
          {failureMessage ||
            "Something went wrong while the AI was working. Nothing in your account was changed."}
        </p>
        {canGenerate ? (
          <Button
            type="button"
            onClick={onGenerate}
            className="rounded-xl gap-2"
          >
            <RefreshCw className="size-4" />
            Try again
          </Button>
        ) : (
          waitNote
        )}
      </div>
    </div>
  ) : null;

  const updateCard = needsUpdate ? (
    <div
      role="alert"
      className="flex items-start gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-amber-950 dark:text-amber-100"
    >
      <TriangleAlert className="size-6 shrink-0" />
      <div className="space-y-2">
        <p className="font-semibold">Your tips need updating</p>
        <ul className="list-disc pl-5 text-sm space-y-0.5">
          {reviewReasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <p className="text-sm">
          Tips under <strong>Needs update</strong> may show the wrong savings.
          Get new tips to match your home as it is now.
        </p>
        {/* After a failure, the failed card's Try again is the one action */}
        {!isFailed &&
          (canGenerate ? (
            <Button
              type="button"
              onClick={onGenerate}
              className="rounded-xl gap-2"
            >
              <RefreshCw className="size-4" />
              Update my tips
            </Button>
          ) : (
            waitNote
          ))}
      </div>
    </div>
  ) : null;

  if (!failedCard && !updateCard) return null;
  return (
    <div className="space-y-3">
      {failedCard}
      {updateCard}
    </div>
  );
}
