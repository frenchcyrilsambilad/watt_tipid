"use client";

import React, { useRef, useEffect, useState } from "react";
import { History } from "lucide-react";
import { useAgent } from "../hooks/useAgent";
import { useChatSession, useStartNewChat } from "../hooks/useChatSession";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { SuggestedPrompts } from "./SuggestedPrompts";
import { ConversationList } from "./ConversationList";
import { OfficialFaqList } from "@/features/content/components/OfficialFaqList";
import { useSystemStatus } from "@/features/system";
import { usePlanAccess } from "@/features/subscriptions/hooks/usePlanAccess";
import { PlanAccessNotice } from "@/features/subscriptions/components/PlanAccess";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

export const ChatWindow: React.FC = () => {
  const { conversationId, isRestoring, loadProblem, retryLoad, onConversationCreated } =
    useChatSession();
  const { messages, sendMessage, retryMessage, cancelStream, isSending } = useAgent({
    conversationId,
    onConversationCreated,
  });
  const startNewChat = useStartNewChat();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { status } = useSystemStatus();
  const access = usePlanAccess();
  const canSend = access.allows("saved_chats") && !access.error;
  const isAiOff = status?.ai_features_enabled === false;
  // A reply still being written on the server (restored after a reload)
  const isWaitingOnServer = messages.some((m) => m.pending);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const renderThread = () => {
    if (loadProblem) {
      return (
        <div role="alert" className="my-auto flex flex-col items-center gap-3 text-center">
          <p className="text-lg font-semibold">
            {loadProblem === "missing" ? "This chat isn't available" : "Couldn't open this chat"}
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {loadProblem === "missing"
              ? "It may have been deleted. Start a new chat or pick another one."
              : "Check your connection and try again."}
          </p>
          <div className="flex gap-2">
            {loadProblem === "error" && (
              <Button type="button" onClick={retryLoad} className="rounded-xl">
                Try again
              </Button>
            )}
            <Button type="button" variant="outline" onClick={startNewChat} className="rounded-xl">
              New chat
            </Button>
          </div>
        </div>
      );
    }

    if (isRestoring) {
      return (
        <div className="space-y-6" role="status" aria-label="Opening your chat">
          <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
          <Skeleton className="h-28 w-5/6 rounded-2xl" />
          <Skeleton className="ml-auto h-12 w-1/2 rounded-2xl" />
        </div>
      );
    }

    if (messages.length === 0) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center text-center animate-in fade-in-50 duration-500 max-w-3xl mx-auto px-1 py-4 sm:py-8 my-auto">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15] max-w-2xl">
            What can{" "}
            <span className="bg-linear-to-r from-chart-5 via-chart-3 to-chart-4 bg-clip-text text-transparent">
              Gorlock
            </span>{" "}
            help you save today?
          </h1>

          <p className="text-xs sm:text-base text-muted-foreground mt-2 sm:mt-3.5 max-w-lg leading-relaxed font-normal">
            Ask about your appliance costs, electricity bill calculations, or
            personalized energy saving advice. Your chats are saved so you can
            come back to them.
          </p>

          <div data-tour="chat-prompts" className="w-full">
            <SuggestedPrompts onSelectPrompt={sendMessage} disabled={isSending || isAiOff || !canSend} />
          </div>

          <OfficialFaqList />
        </div>
      );
    }

    return messages.map((msg) => {
      const hasData =
        Boolean(msg.content) ||
        Boolean(msg.activities && msg.activities.length > 0) ||
        Boolean(msg.tools && msg.tools.length > 0);

      return msg.role === "assistant" && !hasData ? null : (
        <ChatMessage
          key={msg.id}
          message={msg}
          onRetry={
            msg.failedQuestion && !isSending && !isAiOff && canSend ? () => retryMessage(msg.id) : undefined
          }
        />
      );
    });
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r bg-sidebar/40 p-4">
        <ConversationList activeId={conversationId} />
      </aside>

      <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <SheetContent side="left" className="w-80 max-w-[85vw] p-4 pt-12">
          <SheetTitle className="sr-only">Your chats</SheetTitle>
          <ConversationList activeId={conversationId} onNavigate={() => setIsHistoryOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center gap-2 border-b px-3 py-2 md:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsHistoryOpen(true)}
            className="gap-2 rounded-xl"
          >
            <History className="size-4" />
            Chats
          </Button>
        </div>

        <div
          data-tour="chat-messages"
          className="flex-1 overflow-y-auto w-full px-3 md:px-6 py-4 md:py-6 scroll-smooth flex flex-col"
        >
          <div className="max-w-3xl md:max-w-4xl mx-auto w-full space-y-6 flex-1 flex flex-col">
            {renderThread()}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <footer data-tour="chat-input" className="w-full px-3 md:px-6 pt-2 pb-4 shrink-0">
          <div className="max-w-3xl md:max-w-4xl mx-auto w-full">
            {access.error ? (
              <Button type="button" variant="outline" onClick={() => access.refetch()}>Retry checking plan access</Button>
            ) : !access.isLoading && !canSend ? (
              <PlanAccessNotice title="Ask Gorlock new questions" description="Your saved chats stay readable in Chats on every plan." feature="saved_chats" />
            ) : null}
            {isAiOff && (
              <p className="mb-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-900 dark:text-amber-100">
                Gorlock is turned off for now. You can still read your saved chats.
              </p>
            )}
            {isWaitingOnServer && (
              <p className="mb-2 text-sm text-muted-foreground">
                Wait for Gorlock to finish answering before asking another question.
              </p>
            )}
            {canSend && <ChatInput
              onSend={sendMessage}
              onCancel={cancelStream}
              isSending={isSending}
              disabled={isAiOff || isWaitingOnServer || Boolean(loadProblem) || isRestoring}
            />}
          </div>
        </footer>
      </div>
    </div>
  );
};
