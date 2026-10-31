"use client";

import Link from "next/link";
import { CloudOff, House, RefreshCw } from "lucide-react";

interface ErrorScreenProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  reference?: string;
  /** Adds a second button that leaves the broken page */
  homeHref?: string;
  homeLabel?: string;
}

export function ErrorScreen({
  title = "Something went wrong",
  description = "We couldn't load this page. Try again in a moment.",
  onRetry = () => window.location.reload(),
  retryLabel = "Try again",
  isRetrying = false,
  reference,
  homeHref,
  homeLabel = "Go to dashboard",
}: Readonly<ErrorScreenProps>) {
  return (
    <div className="flex h-full min-h-[50vh] items-center justify-center p-4">
      <div
        role="alert"
        className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border bg-card p-6 sm:p-8 text-center shadow-xs"
      >
        <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <CloudOff className="size-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
          {reference && <p className="break-all text-xs font-mono text-muted-foreground">{reference}</p>}
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            aria-busy={isRetrying}
            className="cursor-pointer inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <RefreshCw className="size-4" />
            {isRetrying ? "Trying again…" : retryLabel}
          </button>
          {homeHref && (
            <Link
              href={homeHref}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl border text-sm font-semibold text-foreground hover:bg-muted transition-colors"
            >
              <House className="size-4" />
              {homeLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
