import { cn } from "@/lib/utils";
import { STATUS_LABELS, STATUS_STYLES } from "../constants";
import { TicketStatus } from "../types";

interface TicketStatusBadgeProps {
  status: TicketStatus;
  audience: "admin" | "household";
}

export function TicketStatusBadge({ status, audience }: Readonly<TicketStatusBadgeProps>) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        STATUS_STYLES[status],
      )}
    >
      {STATUS_LABELS[status][audience]}
    </span>
  );
}
