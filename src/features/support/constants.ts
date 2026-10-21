import { TicketStatus, TicketTopic } from "./types";

export const TOPIC_LABELS: Record<TicketTopic, string> = {
  account: "My account",
  estimates: "Bill estimates",
  appliances: "Appliances",
  ai: "AI advisor & tips",
  technical: "Something isn't working",
  other: "Something else",
};

export const TOPIC_OPTIONS = (Object.keys(TOPIC_LABELS) as TicketTopic[]).map((value) => ({
  value,
  label: TOPIC_LABELS[value],
}));

/** How each state reads to admins and households */
export const STATUS_LABELS: Record<TicketStatus, { admin: string; household: string }> = {
  open: { admin: "Open", household: "Received" },
  in_progress: { admin: "In progress", household: "Being handled" },
  resolved: { admin: "Resolved", household: "Answered" },
  closed: { admin: "Closed", household: "Closed" },
};

export const STATUS_STYLES: Record<TicketStatus, string> = {
  open: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  in_progress: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  resolved: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  closed: "bg-muted text-muted-foreground",
};

export const SUPPORT_KEYS = {
  MY_TICKETS: ["mySupportTickets"],
  MY_TICKET: (id: string) => ["mySupportTicket", id] as const,
} as const;
