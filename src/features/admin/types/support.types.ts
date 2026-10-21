import { TicketKind, TicketStatus, TicketTopic } from "@/features/support/types";

export interface AdminTicketSummary {
  id: string;
  kind: TicketKind;
  topic: TicketTopic;
  subject: string;
  message_preview: string;
  rating: number | null;
  status: TicketStatus;
  user_id: string;
  user_email: string;
  user_name: string;
  reply_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminTicketList {
  items: AdminTicketSummary[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminTicketReply {
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface AdminTicketEvent {
  from_status: TicketStatus | null;
  to_status: TicketStatus;
  actor_label: string;
  at: string;
}

export interface AdminTicket {
  id: string;
  kind: TicketKind;
  topic: TicketTopic;
  subject: string;
  message: string;
  rating: number | null;
  status: TicketStatus;
  user_id: string;
  user_email: string;
  user_name: string;
  has_unread_reply: boolean;
  replies: AdminTicketReply[];
  history: AdminTicketEvent[];
  created_at: string;
  updated_at: string;
}

export interface SupportSummary {
  by_status: Record<TicketStatus, number>;
  by_kind: Record<TicketKind, number>;
  average_rating: number | null;
  rated_feedback: number;
}

export interface SupportFilters {
  kind: TicketKind | "";
  status: TicketStatus | "";
  search: string;
  page: number;
}
