"use client";

import Link from "next/link";
import { ChevronRight, Inbox, MessageSquareText, Star } from "lucide-react";
import { TOPIC_LABELS } from "../constants";
import { TicketSummary } from "../types";
import { TicketStatusBadge } from "./TicketStatusBadge";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });

export function MyTicketList({ tickets }: Readonly<{ tickets: TicketSummary[] }>) {
  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-6 py-10 text-center">
        <Inbox className="h-9 w-9 text-muted-foreground/50" />
        <span className="text-sm font-semibold">Nothing sent yet</span>
        <span className="text-xs text-muted-foreground">
          Questions and feedback you send appear here with the team&apos;s replies.
        </span>
      </div>
    );
  }

  return (
    <ul className="rounded-2xl border border-border bg-card shadow-xs divide-y divide-border/60">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <Link
            href={`/support/${ticket.id}`}
            className="flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {ticket.kind === "feedback" ? (
                <Star className="h-4 w-4" />
              ) : (
                <MessageSquareText className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{ticket.subject}</p>
              <p className="text-xs text-muted-foreground">
                {TOPIC_LABELS[ticket.topic]} · {formatDate(ticket.created_at)}
                {ticket.reply_count > 0 &&
                  ` · ${ticket.reply_count} repl${ticket.reply_count === 1 ? "y" : "ies"}`}
              </p>
            </div>
            {ticket.has_unread_reply && (
              <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xxs font-bold text-primary-foreground">
                New reply
              </span>
            )}
            <TicketStatusBadge status={ticket.status} audience="household" />
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
