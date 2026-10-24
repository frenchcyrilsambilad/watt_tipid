"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import {
  ConversationMessage,
  TOPIC_LABELS,
  TicketConversation,
  TicketStatusBadge,
  useMyTicket,
} from "@/features/support";

export default function SupportTicketPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const { user } = useAuthStore();
  const { ticket, isLoading, error } = useMyTicket(ticketId);

  if (error) {
    return (
      <ErrorScreen
        title="This request isn't available"
        description="It may have been removed, or it belongs to another account."
        homeHref="/support"
        homeLabel="Back to my requests"
      />
    );
  }

  if (isLoading || !ticket) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const messages: ConversationMessage[] = [
    {
      key: "original",
      from: "household",
      author: user ? `${user.first_name} (you)` : "You",
      body: ticket.message,
      at: ticket.created_at,
      rating: ticket.rating,
    },
    ...ticket.replies.map((reply, index) => ({
      key: `reply-${index}`,
      from: "team" as const,
      author: `${reply.author_name} · WattTipid team`,
      body: reply.body,
      at: reply.created_at,
    })),
  ];

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-col gap-3 border-b border-border/40 pb-6">
        <Link
          href="/support"
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Help &amp; Support
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight break-words">{ticket.subject}</h1>
            <p className="text-sm text-muted-foreground">
              {ticket.kind === "feedback" ? "Feedback" : "Question"} · {TOPIC_LABELS[ticket.topic]}
            </p>
          </div>
          <TicketStatusBadge status={ticket.status} audience="household" />
        </div>
      </div>

      <TicketConversation messages={messages} />

      {ticket.replies.length === 0 && ticket.status !== "closed" && (
        <p className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          <Clock className="h-4 w-4 shrink-0" />
          {ticket.kind === "feedback"
            ? "Thanks for your feedback. The team reads every message."
            : "The WattTipid team will reply here. Check back soon."}
        </p>
      )}
    </div>
  );
}
