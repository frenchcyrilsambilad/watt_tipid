"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageSquareText, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { MyTicketList, SupportRequestForm, useMyTickets } from "@/features/support";

type Mode = "inquiry" | "feedback";

const MODES: { id: Mode; label: string; description: string; icon: typeof Star }[] = [
  {
    id: "inquiry",
    label: "Technical support",
    description: "Report an account or website problem. The team's reply appears in My requests; open your request to read it.",
    icon: MessageSquareText,
  },
  {
    id: "feedback",
    label: "Send feedback",
    description: "Tell us what works and what doesn't. It helps us improve WattTipid.",
    icon: Star,
  },
];

export default function SupportPage() {
  const [mode, setMode] = useState<Mode>("inquiry");
  const {
    tickets,
    isLoading,
    error,
    sendFeedback,
    isSendingFeedback,
    feedbackError,
    resetFeedback,
    sendInquiry,
    isSendingInquiry,
    inquiryError,
    resetInquiry,
  } = useMyTickets();

  const active = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Help &amp; Support</h1>
        <p className="text-sm text-muted-foreground">
          Report a website problem or share feedback. Only you and the team can see
          your messages.
        </p>
      </div>

      <aside className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-4 text-sm space-y-1">
        <p className="font-semibold">Questions about a high bill or saving electricity?</p>
        <p>Ask the <Link href="/chat" className="font-semibold underline">AI adviser</Link> for energy guidance. Use technical support if a feature, scan, account or saved record is not working. The team replies here in WattTipid.</p>
      </aside>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 items-start">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-5">
          <div role="tablist" aria-label="Message type" className="grid grid-cols-2 gap-2">
            {MODES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={m.id === mode}
                  onClick={() => {
                    setMode(m.id);
                    resetFeedback();
                    resetInquiry();
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                    m.id === mode
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground">{active.description}</p>
          <SupportRequestForm
            key={mode}
            mode={mode}
            isSending={mode === "feedback" ? isSendingFeedback : isSendingInquiry}
            error={mode === "feedback" ? feedbackError : inquiryError}
            onSendFeedback={(data, onDone) => sendFeedback(data, { onSuccess: onDone })}
            onSendInquiry={(data, onDone) => sendInquiry(data, { onSuccess: onDone })}
          />
        </section>

        <section className="space-y-3" aria-labelledby="my-requests">
          <h2 id="my-requests" className="text-xl font-bold tracking-tight">
            My requests
          </h2>
          {error ? (
            <ErrorScreen title="Couldn't load your requests" />
          ) : isLoading ? (
            <Skeleton className="h-48 rounded-2xl" />
          ) : (
            <MyTicketList tickets={tickets} />
          )}
        </section>
      </div>
    </div>
  );
}
