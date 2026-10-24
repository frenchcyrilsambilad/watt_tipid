"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageSquare, SquarePen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { cn } from "@/lib/utils";
import { useConversations } from "../hooks/useConversations";
import { useStartNewChat } from "../hooks/useChatSession";
import { useAgentStore } from "../store/agent.store";
import { formatChatDate } from "../utils/conversation.utils";
import { ConversationSummary } from "../types/conversation.types";

interface ConversationListProps {
  activeId: string | null;
  /** Called after picking a chat or New chat (closes the phone drawer) */
  onNavigate?: () => void;
}

/** Saved chats with New chat and delete */
export function ConversationList({ activeId, onNavigate }: Readonly<ConversationListProps>) {
  const { conversations, isLoading, error, refetch, deleteConversation, isDeleting } =
    useConversations();
  const startNewChat = useStartNewChat();
  const [toDelete, setToDelete] = useState<ConversationSummary | null>(null);

  return (
    <nav aria-label="Saved chats" className="flex h-full flex-col gap-3">
      <Button
        type="button"
        onClick={() => {
          startNewChat();
          onNavigate?.();
        }}
        className="w-full justify-center gap-2 rounded-xl"
      >
        <SquarePen className="size-4" />
        New chat
      </Button>

      <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Your chats
      </h2>

      <div className="-mx-1 flex-1 overflow-y-auto px-1">
        {isLoading ? (
          <div className="space-y-2" role="status" aria-label="Loading your chats">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border p-3 text-sm">
            <p className="text-muted-foreground">Couldn&apos;t load your chats.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="rounded-lg">
              Try again
            </Button>
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-1 text-sm text-muted-foreground">
            No saved chats yet. Your questions to Gorlock will be kept here.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((chat) => {
              const isActive = chat.id === activeId;
              return (
                <li key={chat.id} className="group relative">
                  <Link
                    href={`/chat?c=${chat.id}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      if (!isActive) useAgentStore.getState().activeStreamCancel?.();
                      onNavigate?.();
                    }}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl px-3 py-2.5 pr-10 text-sm transition-colors",
                      isActive ? "bg-primary/10 text-foreground" : "hover:bg-muted",
                    )}
                  >
                    <MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{chat.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatChatDate(chat.updated_at)} · {chat.turn_count}{" "}
                        {chat.turn_count === 1 ? "question" : "questions"}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setToDelete(chat)}
                    disabled={isDeleting}
                    aria-label={`Delete chat: ${chat.title}`}
                    className="absolute right-1.5 top-2 rounded-lg p-1.5 text-muted-foreground opacity-100 transition-opacity hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmationDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this chat?"
        description={`"${toDelete?.title ?? ""}" and all its messages will be erased. This can't be undone.`}
        confirmText="Delete chat"
        onConfirm={() => {
          if (!toDelete) return;
          const wasActive = toDelete.id === activeId;
          deleteConversation(toDelete.id, {
            onSuccess: () => {
              if (wasActive) startNewChat();
            },
          });
          setToDelete(null);
        }}
      />
    </nav>
  );
}
