"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FormError } from "@/shared/ui/FormError";
import { FormSelect } from "@/shared/ui/FormSelect";
import {
  ConversationMessage,
  STATUS_LABELS,
  TOPIC_LABELS,
  TicketConversation,
  TicketStatus,
  TicketStatusBadge,
} from "@/features/support";
import { toFormErrorText, useSupportTicket } from "@/features/admin";

const STATUSES = Object.keys(STATUS_LABELS) as TicketStatus[];

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

export default function AdminSupportTicketPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const { ticket, isLoading, error, reply, isReplying, replyError, setStatus, isChangingStatus } =
    useSupportTicket(ticketId);
  const [body, setBody] = useState("");
  const [statusAfterReply, setStatusAfterReply] = useState<TicketStatus | "keep">("resolved");

  if (error) return (
      <ErrorScreen
        title="This request isn't available"
        description="It may have been removed. Go back to the list to find it."
        homeHref="/admin/support"
        homeLabel="Back to support requests"
      />
    );
  if (isLoading || !ticket) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const messages: ConversationMessage[] = [
    {
      key: "original",
      from: "household",
      author: ticket.user_name,
      body: ticket.message,
      at: ticket.created_at,
      rating: ticket.rating,
    },
    ...ticket.replies.map((r) => ({
      key: r.id,
      from: "team" as const,
      author: `${r.author_name} · WattTipid team`,
      body: r.body,
      at: r.created_at,
    })),
  ];

  const sendReply = (event: FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return;
    reply(
      { body: body.trim(), status: statusAfterReply === "keep" ? undefined : statusAfterReply },
      { onSuccess: () => setBody("") },
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col gap-3 border-b border-border/40 pb-6">
        <Link
          href="/admin/support"
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Help &amp; Support
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight break-words">{ticket.subject}</h1>
            <p className="text-sm text-muted-foreground">
              {ticket.kind === "feedback" ? "Feedback" : "Question"} · {TOPIC_LABELS[ticket.topic]} ·
              sent {formatTime(ticket.created_at)}
            </p>
          </div>
          <TicketStatusBadge status={ticket.status} audience="admin" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_18rem] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <TicketConversation messages={messages} />
          {ticket.replies.length > 0 && (
            <p className="text-xs text-muted-foreground text-right">
              {ticket.has_unread_reply
                ? "The household hasn't opened the latest reply yet."
                : "The household has seen the latest reply."}
            </p>
          )}

          <form
            onSubmit={sendReply}
            className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4"
            aria-label="Reply to the household"
          >
            <FormError message={toFormErrorText(replyError)} />
            <div className="space-y-2">
              <Label htmlFor="support-reply">Reply to {ticket.user_name}</Label>
              <Textarea
                id="support-reply"
                rows={5}
                maxLength={2000}
                value={body}
                disabled={isReplying}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Only this household will see your reply, signed with your first name."
                className="rounded-md border-primary/20"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="sm:w-60">
                <FormSelect
                  id="support-reply-status"
                  label="After sending, mark as"
                  options={[
                    { value: "keep", label: `Keep as ${STATUS_LABELS[ticket.status].admin.toLowerCase()}` },
                    ...STATUSES.filter((s) => s !== ticket.status).map((s) => ({
                      value: s,
                      label: STATUS_LABELS[s].admin,
                    })),
                  ]}
                  value={statusAfterReply === ticket.status ? "keep" : statusAfterReply}
                  onChange={(e) => setStatusAfterReply(e.target.value as TicketStatus | "keep")}
                />
              </div>
              <Button
                type="submit"
                disabled={isReplying || !body.trim()}
                className="rounded-xl font-semibold"
              >
                {isReplying ? "Sending..." : "Send reply"}
              </Button>
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Household</h2>
            <div className="flex items-start gap-3">
              <UserRound className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{ticket.user_name}</p>
                <p className="text-xs text-muted-foreground break-all">{ticket.user_email}</p>
              </div>
            </div>
            <Link
              href={`/admin/users/${ticket.user_id}`}
              className="inline-block text-sm font-semibold text-primary hover:underline"
            >
              View their appliances and bills
            </Link>
          </section>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Status</h2>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Change status">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={isChangingStatus || s === ticket.status}
                  aria-pressed={s === ticket.status}
                  onClick={() => setStatus(s)}
                  className={cn(
                    "rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default",
                    s === ticket.status
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  {STATUS_LABELS[s].admin}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">History</h2>
            <ol className="space-y-2.5">
              {ticket.history.map((event, index) => (
                <li key={index} className="text-xs">
                  <p className="font-semibold">
                    {event.from_status
                      ? `${STATUS_LABELS[event.from_status].admin} → ${STATUS_LABELS[event.to_status].admin}`
                      : "Sent by the household"}
                  </p>
                  <p className="text-muted-foreground break-all">
                    {event.actor_label} · {formatTime(event.at)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
