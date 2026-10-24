/** A saved conversation in the household's chat list */
export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  turn_count: number;
}

export interface ConversationTurn {
  request_id: string;
  user_message: string;
  assistant_message: string | null;
  status: "completed" | "failed" | "interrupted";
  created_at: string;
  finished_at: string;
}

/** A question whose reply is still running (or was cut off) when the page loaded */
export interface PendingConversationTurn {
  request_id: string;
  user_message: string;
  created_at: string;
  status: "pending" | "interrupted";
}

export interface ConversationDetail extends ConversationSummary {
  turns: ConversationTurn[];
  busy: boolean;
  pending_turn: PendingConversationTurn | null;
}
