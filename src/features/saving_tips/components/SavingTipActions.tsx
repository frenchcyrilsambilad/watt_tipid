"use client";

import { Check, Undo2, Trash2 } from "lucide-react";
import { SavingTipStatus } from "../types/types";

interface SavingTipActionsProps {
  tipId: string;
  isCompleted: boolean;
  needsReview: boolean;
  isUpdating: boolean;
  onUpdateStatus: (
    id: string,
    status: Exclude<SavingTipStatus, "stale" | "outdated">,
  ) => void;
}

export function SavingTipActions({
  tipId,
  isCompleted,
  needsReview,
  isUpdating,
  onUpdateStatus,
}: Readonly<SavingTipActionsProps>) {
  return (
    <div className="flex items-center gap-2">
      {!needsReview && !isCompleted && (
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onUpdateStatus(tipId, "completed")}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-sm font-bold bg-[#1b5e20] text-white hover:bg-[#154d1a] shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Check className="size-4" />
          <span>I did this</span>
        </button>
      )}

      {isCompleted && (
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onUpdateStatus(tipId, "active")}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-sm font-medium border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Undo2 className="size-4" />
          <span>Not done yet</span>
        </button>
      )}

      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onUpdateStatus(tipId, "deleted")}
        title="Remove this tip from your list"
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Trash2 className="size-4" />
        <span>Remove</span>
      </button>
    </div>
  );
}
