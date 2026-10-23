"use client";

import Link from "next/link";
import { CircleCheck, Lightbulb, ListTodo, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterTab } from "../types/types";

interface SavingTipsEmptyStateProps {
  totalTipsCount: number;
  activeTab: FilterTab;
  needsReviewCount?: number;
}

const TAB_MESSAGES: Record<
  FilterTab,
  { title: string; description: string; icon: typeof Lightbulb }
> = {
  active: {
    title: "Nothing left to do",
    description:
      "You've finished every tip. Get new tips later to keep lowering your bill.",
    icon: CircleCheck,
  },
  completed: {
    title: "No finished tips yet",
    description:
      "When you follow a tip, press \"I did this\" and it will show up here.",
    icon: ListTodo,
  },
  review: {
    title: "Everything is up to date",
    description: "None of your tips need updating.",
    icon: CircleCheck,
  },
  all: {
    title: "No tips here",
    description: "There are no tips to show.",
    icon: Lightbulb,
  },
};

export function SavingTipsEmptyState({
  totalTipsCount,
  activeTab,
  needsReviewCount = 0,
}: Readonly<SavingTipsEmptyStateProps>) {
  const isGlobalEmpty = totalTipsCount === 0;

  const { title, description, icon: Icon } = isGlobalEmpty
    ? {
        title: "No tips yet",
        description:
          "Press \"Get my tips\" above and we'll look at your appliances to find ways to save.",
        icon: Lightbulb,
      }
    : activeTab === "active" && needsReviewCount > 0
      ? {
          title: "No current tips to do",
          description: "Open Needs update to review tips for appliances you changed or removed.",
          icon: ListTodo,
        }
      : TAB_MESSAGES[activeTab];

  return (
    <div className="flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-2xl border bg-card/40 border-dashed my-4">
      <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-xl font-bold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="text-sm text-muted-foreground max-w-md mt-1.5 mb-6 leading-relaxed">
        {description}
      </p>

      {isGlobalEmpty && (
        <Link href="/appliances">
          <Button className="rounded-xl gap-2 font-medium cursor-pointer">
            <PlusCircle className="h-4 w-4" />
            <span>Manage Appliances</span>
          </Button>
        </Link>
      )}
    </div>
  );
}
