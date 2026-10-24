"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatMessageItem } from "../types/agent.types";
import { ASSISTANT_NAME } from "../constants/agent.constants";
import { AgentAvatar } from "./AgentAvatar";
import { UserAvatar } from "./UserAvatar";
import { AgentExecutionTimeline } from "./AgentExecutionTimeline";
import { AgentWebSources } from "./AgentWebSources";
import { MARKDOWN_COMPONENTS } from "./MarkdownComponents";

interface ChatMessageProps {
  message: ChatMessageItem;
  /** Shown on a failed reply to ask the same question again */
  onRetry?: () => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onRetry }) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        "flex gap-3 md:gap-4 items-start w-full transition-all duration-200 animate-in fade-in-50 slide-in-from-bottom-2 group",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {isUser ? (
        <UserAvatar size="md" className="mt-0.5" />
      ) : (
        <AgentAvatar size="md" className="mt-0.5" />
      )}

      <div
        className={cn(
          "flex flex-col gap-1 w-full max-w-full overflow-hidden",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "flex items-center w-full px-1",
            isUser ? "flex-row-reverse justify-start" : "justify-between"
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2",
              isUser && "flex-row-reverse"
            )}
          >
            <span className="text-xs font-semibold text-foreground">
              {isUser ? "You" : ASSISTANT_NAME}
            </span>
            <span className="text-xxxs text-muted-foreground/70">
              {message.createdAt.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          {!isUser && message.content && (
            <button
              type="button"
              onClick={handleCopy}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-muted/60 text-xxs text-muted-foreground hover:text-foreground cursor-pointer"
              title="Copy message to clipboard"
            >
              {copied ? (
                <>
                  <Check className="size-3 text-primary" />
                  <span className="text-primary font-medium">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>

        {isUser ? (
          <div className="rounded-2xl px-4 py-3 text-sm transition-all leading-relaxed relative group shadow-2xs bg-linear-to-br from-primary to-sidebar-primary text-white rounded-tr-xs">
            <p className="whitespace-pre-wrap wrap-break-words">
              {message.content}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 items-start w-full">
            <AgentExecutionTimeline
              activities={message.activities}
              executionTimeSeconds={message.executionTimeSeconds}
            />

            {message.content && (
              <div className="w-full flex flex-col gap-2">
                <div className="rounded-2xl rounded-tl-xs px-4 py-3 text-sm transition-all leading-relaxed relative group shadow-none border bg-card text-card-foreground">
                  <div className="max-w-none space-y-2 text-foreground leading-relaxed wrap-break-words">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={MARKDOWN_COMPONENTS}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                </div>

                <AgentWebSources content={message.content} />
              </div>
            )}

            {message.pending && (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Checking for the answer…
              </p>
            )}

            {(message.failedQuestion || message.unanswered) && (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
              >
                <span>
                  Your question wasn&apos;t answered.
                  {message.failedQuestion &&
                    " If you asked Gorlock to change an appliance, check your Appliances list before trying again."}
                </span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold text-foreground hover:bg-muted cursor-pointer"
                  >
                    <RefreshCw className="size-3.5" />
                    Try again
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
