"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { ADMIN_KEYS } from "../constants/constants";

/**
 * Test mode with the PayMongo simulator: deliver a paid checkout's signed event again.
 * The report is refreshed so the unchanged totals show that retries are idempotent.
 */
export function ResendWebhookButton({ checkoutId }: Readonly<{ checkoutId: string }>) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<"idle" | "sending" | "done" | "unavailable">("idle");
  const [message, setMessage] = useState<string | null>(null);

  const resend = async () => {
    setState("sending");
    setMessage(null);
    try {
      await apiClient.post(`/admin/payments/${encodeURIComponent(checkoutId)}/resend-simulated-webhook`);
      await queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.SUBSCRIBER_REPORT });
      setState("done");
    } catch (error) {
      setState("unavailable");
      setMessage(getAxiosErrorMessage(error) ?? "Couldn't resend the webhook.");
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-0.5 print:hidden" data-print-hidden>
      <button
        type="button"
        onClick={resend}
        disabled={state === "sending"}
        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-60 cursor-pointer"
      >
        <RotateCw className={state === "sending" ? "size-3 animate-spin" : "size-3"} aria-hidden />
        {state === "sending" ? "Resending…" : "Resend webhook"}
      </button>
      {state === "done" && (
        <span role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
          Delivered again. Already fulfilled, so totals are unchanged.
        </span>
      )}
      {state === "unavailable" && message && <span role="alert" className="text-xs text-destructive">{message}</span>}
    </span>
  );
}
