"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { agentService } from "../services/agent.service";
import { ChatMessageItem, AgentStreamEvent } from "../types/agent.types";
import { conversationService } from "../services/conversation.service";
import { CONVERSATION_KEYS } from "./useConversations";
import { FAILED_REPLY_TEXT, titleFromMessage } from "../utils/conversation.utils";
import { MUTATION_TOOL_NAMES } from "../constants/agent.constants";
import { useAgentStore } from "../store/agent.store";

interface UseAgentOptions {
  /** The saved conversation being viewed; a new one is made on the first question */
  conversationId?: string | null;
  onConversationCreated?: (id: string) => void;
}

export const useAgent = ({
  conversationId,
  onConversationCreated,
}: UseAgentOptions = {}) => {
  const queryClient = useQueryClient();
  const {
    messages,
    addMessage,
    appendMessageContent,
    updateMessageActivity,
    updateMessageToolCall,
    setExecutionTime,
    finalizeMessageActivities,
    resetMessages,
    markMessageFailed,
    removeFailedExchange,
    setActiveStreamCancel,
  } = useAgentStore();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const hasMutatedAppliancesRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsSending(false);
  }, []);

  // Lets New chat and the chat list stop a reply before switching chats
  useEffect(() => {
    setActiveStreamCancel(cancelStream);
    return () => setActiveStreamCancel(null);
  }, [cancelStream, setActiveStreamCancel]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const sendMessage = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || isSending) return;

    cancelStream();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const startTime = Date.now();

    setError(null);
    setIsSending(true);

    const userMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: new Date(),
    };

    const assistantMsgId = `assistant-${Date.now()}`;
    const assistantMsg: ChatMessageItem = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      createdAt: new Date(),
    };

    addMessage(userMsg);
    addMessage(assistantMsg);

    let hasReceivedTokens = false;
    let hasFinished = false;

    const finishStream = (errText?: string) => {
      if (hasFinished || controller.signal.aborted) return;
      hasFinished = true;
      const durationSeconds = Number(
        ((Date.now() - startTime) / 1000).toFixed(1),
      );
      setExecutionTime(assistantMsgId, durationSeconds);
      finalizeMessageActivities(assistantMsgId);

      if (errText) {
        toast.error(errText);
        setError(new Error(errText));
        if (!hasReceivedTokens) {
          appendMessageContent(assistantMsgId, FAILED_REPLY_TEXT);
        }
        markMessageFailed(assistantMsgId, trimmed);
      }
      // The saved chat changed (new turn, answered or not)
      queryClient.invalidateQueries({ queryKey: CONVERSATION_KEYS.list });
      setIsSending(false);
    };

    try {
      // Every chat is saved: create the conversation with the first question
      let savedId = conversationId ?? null;
      if (!savedId) {
        try {
          const created = await conversationService.create(titleFromMessage(trimmed));
          // New chat/navigation may have cancelled while creation was pending.
          // A late response must not reopen that chat or send its question.
          if (controller.signal.aborted) return;
          savedId = created.id;
          onConversationCreated?.(created.id);
        } catch {
          if (controller.signal.aborted) return;
          finishStream("Couldn't start a new chat. Check your connection and try again.");
          return;
        }
      }

      await agentService.streamMessage(
        {
          message: trimmed,
          conversation_id: savedId,
          request_id: crypto.randomUUID(),
        },
        (event: AgentStreamEvent) => {
          if (controller.signal.aborted) return;

          switch (event.type) {
            case "activity":
              updateMessageActivity(assistantMsgId, {
                id: event.id,
                message: event.message,
                status: event.status,
              });
              break;

            case "tool_start":
              updateMessageToolCall(assistantMsgId, event.tool_name, "started");
              break;

            case "tool_end":
              updateMessageToolCall(
                assistantMsgId,
                event.tool_name,
                "completed",
              );
              if (MUTATION_TOOL_NAMES.has(event.tool_name)) {
                hasMutatedAppliancesRef.current = true;
              }
              break;

            case "token":
              hasReceivedTokens = true;
              appendMessageContent(assistantMsgId, event.token);
              break;

            case "error":
              finishStream(event.error || "An unexpected error occurred.");
              break;

            case "complete":
              if (hasMutatedAppliancesRef.current) {
                queryClient.invalidateQueries({ queryKey: ["appliances"] });
                queryClient.invalidateQueries({
                  queryKey: ["dashboardSummary"],
                });
                hasMutatedAppliancesRef.current = false;
              }
              finishStream();
              break;
          }
        },
        controller.signal,
      );
      if (!hasFinished && !controller.signal.aborted) {
        finishStream("The connection ended before the answer was confirmed. Reload this chat to check whether it was saved.");
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return;

      const errorMessage =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      finishStream(errorMessage);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsSending(false);
      }
    }
  };

  const retryMessage = (assistantMsgId: string) => {
    const failed = useAgentStore
      .getState()
      .messages.find((m) => m.id === assistantMsgId);
    if (!failed?.failedQuestion || isSending) return;
    removeFailedExchange(assistantMsgId);
    void sendMessage(failed.failedQuestion);
  };

  return {
    messages,
    sendMessage,
    retryMessage,
    cancelStream,
    resetChat: resetMessages,
    isSending,
    error,
  };
};
