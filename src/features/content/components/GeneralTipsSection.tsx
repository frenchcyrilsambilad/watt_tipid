"use client";

import { Lightbulb } from "lucide-react";
import { usePublishedContent } from "../hooks/usePublishedContent";

interface GeneralTipsSectionProps {
  title?: string;
  description?: string;
}

/** Admin-published energy-saving tips that apply to every household */
export function GeneralTipsSection({
  title = "Energy-saving basics",
  description = "Simple habits from the WattTipid team that work in most Filipino homes.",
}: Readonly<GeneralTipsSectionProps>) {
  const { items } = usePublishedContent("tip");

  if (items.length === 0) return null;

  return (
    <section className="space-y-4 pt-2" aria-labelledby="general-tips-heading">
      <div className="flex flex-col gap-1">
        <h2
          id="general-tips-heading"
          className="text-xl font-bold tracking-tight"
        >
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((tip) => (
          <article
            key={tip.id}
            className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <Lightbulb className="h-4 w-4" />
              </span>
              {tip.category && (
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {tip.category}
                </span>
              )}
            </div>
            <h3 className="font-semibold leading-snug">{tip.title}</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-line">
              {tip.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
