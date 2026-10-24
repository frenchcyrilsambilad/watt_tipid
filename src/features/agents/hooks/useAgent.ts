"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { agentService } from "../services/agent.service";
import {
  ChatMessageItem,
  AgentStreamEvent,
  ChatHistoryMessage,
} from "../types/agent.types";
import { MUTATION_TOOL_NAMES } from "../constants/agent.constants";
import { useAgentStore } from "../store/agent.store";

export const useAgent = () => {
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

    // Read the latest messages (a retry may have just removed a failed one)
    const historyPayload: ChatHistoryMessage[] = useAgentStore
      .getState()
      .messages.filter(
        (msg) => msg.content && msg.content.trim() !== "" && !msg.failedQuestion,
      )
      .slice(-10)
      .map((msg) => ({
        role: msg.role,
        content: msg.content.trim(),
      }));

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

    const finishStream = (errText?: string) => {
      const durationSeconds = Number(
        ((Date.now() - startTime) / 1000).toFixed(1),
      );
      setExecutionTime(assistantMsgId, durationSeconds);
      finalizeMessageActivities(assistantMsgId);

      if (errText) {
        toast.error(errText);
        setError(new Error(errText));
        if (!hasReceivedTokens) {
          appendMessageContent(
            assistantMsgId,
            "Sorry, I couldn't answer that just now. This can happen when the AI is busy or your connection drops.",
          );
        }
        markMessageFailed(assistantMsgId, trimmed);
      }
      setIsSending(false);
    };

    try {
      await agentService.streamMessage(
        { message: trimmed, history: historyPayload },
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
