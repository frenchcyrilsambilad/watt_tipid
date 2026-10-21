"use client";

import { ChevronDown } from "lucide-react";
import { SectionHeader } from "@/features/landing/components/SectionHeader";
import { usePublishedContent } from "../hooks/usePublishedContent";

/** Landing-page FAQ; hidden until an admin publishes at least one question */
export function FaqSection() {
  const { items } = usePublishedContent("faq");

  if (items.length === 0) return null;

  return (
    <section id="faq" className="py-20 bg-background">
      <div className="mx-auto max-w-3xl px-6">
        <SectionHeader
          badge="FAQ"
          title="Frequently asked questions"
          subtitle="Answers from the WattTipid team."
          align="center"
        />
        <div className="rounded-2xl border border-border bg-card divide-y divide-border">
          {items.map((faq) => (
            <details key={faq.id} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {faq.title}
                <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm md:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                {faq.body}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
