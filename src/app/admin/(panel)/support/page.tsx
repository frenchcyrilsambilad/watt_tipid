"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Inbox, MessageSquareText, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FormSelect } from "@/shared/ui/FormSelect";
import { MetricCard } from "@/features/energy/components/MetricCard";
import {
  STATUS_LABELS,
  TOPIC_LABELS,
  TicketKind,
  TicketStatus,
  TicketStatusBadge,
} from "@/features/support";
import {
  SUPPORT_PAGE_SIZE,
  SupportFilters,
  useSupportQueue,
  useSupportSummary,
} from "@/features/admin";

const KIND_OPTIONS = [
  { value: "all", label: "Questions and feedback" },
  { value: "inquiry", label: "Questions only" },
  { value: "feedback", label: "Feedback only" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  ...(Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => ({
    value: s,
    label: STATUS_LABELS[s].admin,
  })),
];

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

export default function AdminSupportPage() {
  const { summary } = useSupportSummary();
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<SupportFilters>({
    kind: "",
    status: "open",
    search: "",
    page: 1,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { tickets, total, isLoading, isFetching, error } = useSupportQueue(filters);
  const totalPages = Math.max(1, Math.ceil(total / SUPPORT_PAGE_SIZE));

  if (error) return <ErrorScreen title="Couldn't load support requests" homeHref="/admin" homeLabel="Go to overview" />;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Help &amp; Support</h1>
        <p className="text-sm text-muted-foreground">
          Questions and feedback from households. Replies go only to the household that sent them.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summary ? (
          <>
            <MetricCard
              title="Open"
              value={summary.by_status.open}
              subtext="Waiting for the team"
              accentBorderColor="border-t-sky-500/40"
            />
            <MetricCard
              title="In progress"
              value={summary.by_status.in_progress}
              subtext="Being handled"
              accentBorderColor="border-t-amber-500/40"
            />
            <MetricCard
              title="Resolved"
              value={summary.by_status.resolved}
              subtext={`${summary.by_status.closed} closed`}
              accentBorderColor="border-t-emerald-500/40"
            />
            <MetricCard
              title="Average rating"
              value={summary.average_rating ? `${summary.average_rating.toFixed(1)} ★` : "—"}
              subtext={`From ${summary.rated_feedback} feedback`}
            />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 items-end">
        <div className="space-y-2">
          <Label htmlFor="support-search">Search</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              id="support-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Subject, message, name or email"
              className="h-10 pl-9 rounded-md border-primary/20"
            />
          </div>
        </div>
        <FormSelect
          id="support-kind"
          label="Type"
          options={KIND_OPTIONS}
          value={filters.kind || "all"}
          onChange={(e) =>
            setFilters({ ...filters, kind: e.target.value === "all" ? "" : (e.target.value as TicketKind), page: 1 })
          }
        />
        <FormSelect
          id="support-status"
          label="Status"
          options={STATUS_OPTIONS}
          value={filters.status || "all"}
          onChange={(e) =>
            setFilters({ ...filters, status: e.target.value === "all" ? "" : (e.target.value as TicketStatus), page: 1 })
          }
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <Inbox className="h-10 w-10 text-muted-foreground/50" />
          <span className="text-sm font-semibold uppercase tracking-wider">Nothing here</span>
          <span className="text-xs text-muted-foreground">
            {filters.status === "open" && !filters.search
              ? "No open requests. Households' new questions and feedback will appear here."
              : "No requests match these filters."}
          </span>
        </div>
      ) : (
        <ul
          className={cn(
            "rounded-2xl border border-border bg-card shadow-xs divide-y divide-border/60",
            isFetching && "opacity-70 transition-opacity",
          )}
        >
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link
                href={`/admin/support/${ticket.id}`}
                className="flex flex-col sm:flex-row sm:items-start gap-3 px-5 py-4 hover:bg-muted/40 transition-colors"
              >
                <span className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {ticket.kind === "feedback" ? (
                    <Star className="h-4 w-4" />
                  ) : (
                    <MessageSquareText className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm break-words">{ticket.subject}</p>
                    {ticket.rating && (
                      <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                        {"★".repeat(ticket.rating)}
                        <span className="text-muted-foreground/40">{"★".repeat(5 - ticket.rating)}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 break-words">
                    {ticket.message_preview}
                  </p>
                  <p className="text-xs text-muted-foreground break-all">
                    {ticket.user_name} · {ticket.user_email} · {TOPIC_LABELS[ticket.topic]} ·{" "}
                    {formatTime(ticket.updated_at)}
                    {ticket.reply_count > 0 &&
                      ` · ${ticket.reply_count} repl${ticket.reply_count === 1 ? "y" : "ies"}`}
                  </p>
                </div>
                <TicketStatusBadge status={ticket.status} audience="admin" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {total > SUPPORT_PAGE_SIZE && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg gap-1"
            disabled={filters.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="tabular-nums px-1">
            Page {filters.page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg gap-1"
            disabled={filters.page >= totalPages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
