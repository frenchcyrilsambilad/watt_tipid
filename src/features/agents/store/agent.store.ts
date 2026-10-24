import { create } from "zustand";
import {
  AgentActivity,
  AgentToolCall,
  ChatMessageItem,
} from "../types/agent.types";
import { getToolLabel } from "../utils/agent.utils";

interface AgentState {
  messages: ChatMessageItem[];
  addMessage: (msg: ChatMessageItem) => void;
  appendMessageContent: (id: string, chunk: string) => void;
  updateMessageActivity: (msgId: string, activity: AgentActivity) => void;
  updateMessageToolCall: (
    msgId: string,
    toolName: string,
    status: "started" | "completed",
  ) => void;
  setExecutionTime: (msgId: string, durationSeconds: number) => void;
  finalizeMessageActivities: (msgId: string) => void;
  resetMessages: () => void;
  markMessageFailed: (msgId: string, question: string) => void;
  /** Replace the chat with messages restored from a saved conversation */
  hydrateMessages: (messages: ChatMessageItem[]) => void;
  /** Stops the reply being streamed, if any (set by the chat while sending) */
  activeStreamCancel: (() => void) | null;
  setActiveStreamCancel: (cancel: (() => void) | null) => void;
  /** Removes a failed reply and the question before it, ready to ask again */
  removeFailedExchange: (assistantMsgId: string) => void;
}

export const useAgentStore = create<AgentState>((set) => ({
  messages: [],

  addMessage: (msg: ChatMessageItem) =>
    set((state) => ({
      messages: [...state.messages, msg],
    })),

  appendMessageContent: (id: string, chunk: string) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === id ? { ...msg, content: msg.content + chunk } : msg,
      ),
    })),

  updateMessageActivity: (msgId: string, activity: AgentActivity) =>
    set((state) => ({
      messages: state.messages.map((msg) => {
        if (msg.id !== msgId) return msg;
        const currentActivities = msg.activities || [];
        const existsIndex = currentActivities.findIndex(
          (a) => a.id === activity.id,
        );
        let updatedActivities: AgentActivity[];

        if (existsIndex >= 0) {
          updatedActivities = [...currentActivities];
          updatedActivities[existsIndex] = activity;
        } else {
          updatedActivities = [...currentActivities, activity];
        }

        return { ...msg, activities: updatedActivities };
      }),
    })),

  updateMessageToolCall: (
    msgId: string,
    toolName: string,
    status: "started" | "completed",
  ) =>
    set((state) => ({
      messages: state.messages.map((msg) => {
        if (msg.id !== msgId) return msg;
        const currentTools = msg.tools || [];
        const existsIndex = currentTools.findIndex((t) => t.name === toolName);
        let updatedTools: AgentToolCall[];

        const toolCall: AgentToolCall = {
          id: `tool-${toolName}`,
          name: toolName,
          label: getToolLabel(toolName),
          status,
        };

        if (existsIndex >= 0) {
          updatedTools = [...currentTools];
          updatedTools[existsIndex] = toolCall;
        } else {
          updatedTools = [...currentTools, toolCall];
        }

        return { ...msg, tools: updatedTools };
      }),
    })),

  setExecutionTime: (msgId: string, durationSeconds: number) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === msgId
          ? { ...msg, executionTimeSeconds: durationSeconds }
          : msg,
      ),
    })),

  finalizeMessageActivities: (msgId: string) =>
    set((state) => ({
      messages: state.messages.map((msg) => {
        if (msg.id !== msgId) return msg;
        const completedActivities = (msg.activities || []).filter(
          (a) => a.status === "completed",
        );
        const completedTools = (msg.tools || []).filter(
          (t) => t.status === "completed",
        );
        return {
          ...msg,
          activities:
            completedActivities.length > 0 ? completedActivities : undefined,
          tools: completedTools.length > 0 ? completedTools : undefined,
        };
      }),
    })),

  resetMessages: () =>
    set({
      messages: [],
    }),

  hydrateMessages: (messages: ChatMessageItem[]) => set({ messages }),

  activeStreamCancel: null,
  setActiveStreamCancel: (cancel) => set({ activeStreamCancel: cancel }),

  markMessageFailed: (msgId: string, question: string) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === msgId ? { ...msg, failedQuestion: question } : msg,
      ),
    })),

  removeFailedExchange: (assistantMsgId: string) =>
    set((state) => {
      const index = state.messages.findIndex((m) => m.id === assistantMsgId);
      if (index < 0) return state;
      const start =
        index > 0 && state.messages[index - 1].role === "user" ? index - 1 : index;
      return {
        messages: [
          ...state.messages.slice(0, start),
          ...state.messages.slice(index + 1),
        ],
      };
    }),
}));
