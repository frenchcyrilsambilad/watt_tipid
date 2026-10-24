import { ChatMessageItem } from "../types/agent.types";
import { ConversationDetail } from "../types/conversation.types";

const TITLE_MAX = 60;

export const PENDING_REPLY_TEXT = "Gorlock is still answering this question…";
export const FAILED_REPLY_TEXT =
  "Sorry, I couldn't answer that just now. This can happen when the AI is busy or your connection drops.";

/** A short chat title from the first question */
export function titleFromMessage(message: string): string {
  const oneLine = message.replace(/\s+/g, " ").trim();
  return oneLine.length > TITLE_MAX ? `${oneLine.slice(0, TITLE_MAX - 1)}…` : oneLine;
}

/**
 * Rebuild the chat from saved turns. Only completed turns have an answer;
 * a failed or cut-off last turn offers Try again.
 */
export function turnsToMessages(detail: ConversationDetail): ChatMessageItem[] {
  const messages: ChatMessageItem[] = [];
  detail.turns.forEach((turn, index) => {
    const isLast = index === detail.turns.length - 1 && !detail.pending_turn;
    messages.push({
      id: `user-${turn.request_id}`,
      role: "user",
      content: turn.user_message,
      createdAt: new Date(turn.created_at),
    });
    if (turn.status === "completed" && turn.assistant_message) {
      messages.push({
        id: `assistant-${turn.request_id}`,
        role: "assistant",
        content: turn.assistant_message,
        createdAt: new Date(turn.finished_at),
      });
    } else {
      messages.push({
        id: `assistant-${turn.request_id}`,
        role: "assistant",
        content: FAILED_REPLY_TEXT,
        createdAt: new Date(turn.finished_at),
        // Only the latest unanswered question gets a Try again button
        failedQuestion: isLast ? turn.user_message : undefined,
        unanswered: true,
      });
    }
  });

  const pending = detail.pending_turn;
  if (pending) {
    messages.push({
      id: `user-${pending.request_id}`,
      role: "user",
      content: pending.user_message,
      createdAt: new Date(pending.created_at),
    });
    messages.push({
      id: `assistant-${pending.request_id}`,
      role: "assistant",
      content: detail.busy ? PENDING_REPLY_TEXT : FAILED_REPLY_TEXT,
      createdAt: new Date(pending.created_at),
      failedQuestion: detail.busy ? undefined : pending.user_message,
      unanswered: !detail.busy,
      pending: detail.busy,
    });
  }
  return messages;
}

/** "Today, 3:42 PM", "Yesterday" or "Oct 21" */
export function formatChatDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days === 0)
    return `Today, ${date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}`;
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}
