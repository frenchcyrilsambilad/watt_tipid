import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ConversationMessage {
  key: string;
  from: "household" | "team";
  author: string;
  body: string;
  at: string;
  rating?: number | null;
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

/** The household's message followed by the team's replies, oldest first */
export function TicketConversation({ messages }: Readonly<{ messages: ConversationMessage[] }>) {
  return (
    <ol className="space-y-4">
      {messages.map((message) => (
        <li
          key={message.key}
          className={cn("flex", message.from === "team" ? "justify-start" : "justify-end")}
        >
          <div
            className={cn(
              "max-w-[min(42rem,100%)] rounded-2xl border px-4 py-3 space-y-1.5",
              message.from === "team"
                ? "border-primary/20 bg-primary/5"
                : "border-border bg-card",
            )}
          >
            <p className="text-xs font-semibold text-muted-foreground">
              {message.author} · {formatTime(message.at)}
            </p>
            {message.rating ? (
              <p className="flex items-center gap-0.5" aria-label={`${message.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    className={cn(
                      "h-4 w-4",
                      value <= (message.rating ?? 0)
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/30",
                    )}
                  />
                ))}
              </p>
            ) : null}
            <p className="text-sm whitespace-pre-line break-words">{message.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
