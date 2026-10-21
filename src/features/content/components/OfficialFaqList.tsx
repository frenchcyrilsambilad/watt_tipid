"use client";

import { BadgeCheck, ChevronDown } from "lucide-react";
import { usePublishedContent } from "../hooks/usePublishedContent";

interface OfficialFaqListProps {
  limit?: number;
}

/**
 * Fixed answers written by WattTipid admins, labelled so they are never
 * confused with Gorlock's AI-generated replies.
 */
export function OfficialFaqList({ limit = 5 }: Readonly<OfficialFaqListProps>) {
  const { items } = usePublishedContent("faq");

  if (items.length === 0) return null;

  return (
    <div className="w-full mt-6 text-left">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-sm font-semibold text-foreground">
          Common questions
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xxs font-semibold text-primary">
          <BadgeCheck className="h-3 w-3" />
          Official answers, not AI-generated
        </span>
      </div>
      <div className="rounded-xl border border-border/60 bg-card/60 divide-y divide-border/60">
        {items.slice(0, limit).map((faq) => (
          <details key={faq.id} className="group px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
              {faq.title}
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-sm text-muted-foreground whitespace-pre-line">
              {faq.body}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
