"use client";

import { useState } from "react";
import { CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePublishedContent } from "../hooks/usePublishedContent";
import { DISMISSED_ANNOUNCEMENTS_STORAGE_KEY } from "../constants/constants";
import { AnnouncementTone, PublicContentItem } from "../types/types";

const TONE_STYLES: Record<
  AnnouncementTone,
  { container: string; icon: typeof Info }
> = {
  info: {
    container: "border-sky-500/25 bg-sky-500/10 text-sky-900 dark:text-sky-100",
    icon: Info,
  },
  success: {
    container:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100",
    icon: CircleCheck,
  },
  warning: {
    container:
      "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100",
    icon: TriangleAlert,
  },
};

// An edited announcement shows again, so the key includes its update time
const dismissKey = (item: PublicContentItem) => `${item.id}@${item.updated_at}`;

const readDismissed = (): string[] => {
  try {
    const raw = localStorage.getItem(DISMISSED_ANNOUNCEMENTS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
};

/** Active admin announcements shown above every household page */
export function AnnouncementBanner() {
  const { items } = usePublishedContent("announcement");
  // Only rendered client-side after sign-in, so reading storage here is safe
  const [dismissed, setDismissed] = useState<string[]>(readDismissed);

  const visible = items.filter((item) => !dismissed.includes(dismissKey(item)));
  if (visible.length === 0) return null;

  const dismiss = (item: PublicContentItem) => {
    const activeKeys = new Set(items.map(dismissKey));
    // Forget dismissals for announcements that are no longer active
    const next = [
      ...dismissed.filter((key) => activeKeys.has(key)),
      dismissKey(item),
    ];
    setDismissed(next);
    try {
      localStorage.setItem(
        DISMISSED_ANNOUNCEMENTS_STORAGE_KEY,
        JSON.stringify(next),
      );
    } catch {
      // Storage can be unavailable (private mode); the banner returns next visit
    }
  };

  return (
    <div
      className="flex flex-col gap-2 px-4 sm:px-6 md:px-8 pt-4"
      role="region"
      data-print-hidden
      aria-label="Announcements"
    >
      {visible.map((item) => {
        const tone = TONE_STYLES[item.tone ?? "info"];
        const Icon = tone.icon;
        return (
          <div
            key={item.id}
            className={cn(
              "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
              tone.container,
            )}
          >
            <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{item.title}</p>
              <p className="opacity-90 whitespace-pre-line break-words">
                {item.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismiss(item)}
              className="shrink-0 rounded-md p-1 opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              aria-label={`Dismiss announcement: ${item.title}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
