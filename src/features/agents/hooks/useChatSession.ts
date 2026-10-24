"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AxiosError } from "axios";
import { conversationService } from "../services/conversation.service";
import { useAgentStore } from "../store/agent.store";
import { turnsToMessages } from "../utils/conversation.utils";

const POLL_MS = 3000;

type LoadResult = { id: string; status: "ok" | "error" | "missing" };

/**
 * The open chat lives in the URL (?c=<id>) so a reload restores it.
 * Loading a saved chat replaces the messages; while its reply is still being
 * written on the server, it checks again every few seconds.
 */
export function useChatSession() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const conversationId = searchParams.get("c");
  const { hydrateMessages, resetMessages } = useAgentStore();

  // A chat created by this page while sending already has its messages
  const createdHereRef = useRef<string | null>(null);
  const [loaded, setLoaded] = useState<LoadResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!conversationId) {
      createdHereRef.current = null;
      resetMessages();
      return;
    }
    if (createdHereRef.current === conversationId) return;
    // Opening any other chat (even coming back later) loads it from the server
    createdHereRef.current = null;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const detail = await conversationService.get(conversationId);
        if (cancelled) return;
        hydrateMessages(turnsToMessages(detail));
        setLoaded({ id: conversationId, status: "ok" });
        if (detail.busy) timer = setTimeout(load, POLL_MS);
      } catch (error) {
        if (cancelled) return;
        const status = (error as AxiosError)?.response?.status;
        setLoaded({ id: conversationId, status: status === 404 ? "missing" : "error" });
      }
    };
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [conversationId, reloadKey, hydrateMessages, resetMessages]);

  const isRestoring = Boolean(conversationId) && loaded?.id !== conversationId;
  const loadProblem =
    conversationId && loaded?.id === conversationId && loaded.status !== "ok"
      ? loaded.status
      : null;

  const onConversationCreated = useCallback(
    (id: string) => {
      createdHereRef.current = id;
      setLoaded({ id, status: "ok" });
      router.replace(`${pathname}?c=${id}`, { scroll: false });
    },
    [pathname, router],
  );

  const retryLoad = () => {
    setLoaded(null);
    setReloadKey((k) => k + 1);
  };

  return {
    conversationId,
    isRestoring,
    loadProblem,
    retryLoad,
    onConversationCreated,
  };
}

/** Stop any reply in progress, clear the chat and open a blank one */
export function useStartNewChat() {
  const router = useRouter();
  return useCallback(() => {
    const { activeStreamCancel, resetMessages } = useAgentStore.getState();
    activeStreamCancel?.();
    resetMessages();
    router.push("/chat");
  }, [router]);
}
