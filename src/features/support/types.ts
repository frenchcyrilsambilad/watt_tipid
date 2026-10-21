export type TicketKind = "feedback" | "inquiry";
export type TicketTopic =
  | "account"
  | "estimates"
  | "appliances"
  | "ai"
  | "technical"
  | "other";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export interface TicketSummary {
  id: string;
  kind: TicketKind;
  topic: TicketTopic;
  subject: string;
  status: TicketStatus;
  reply_count: number;
  has_unread_reply: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamReply {
  author_name: string;
  body: string;
  created_at: string;
}

export interface MyTicket extends TicketSummary {
  message: string;
  rating: number | null;
  replies: TeamReply[];
}

export interface FeedbackInput {
  topic: TicketTopic;
  rating: number;
  message: string;
}

export interface InquiryInput {
  topic: TicketTopic;
  subject: string;
  message: string;
}
