import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { changeWords } from "../utils/format";

/**
 * One month-to-month change, in words: "kWh down 18.5%", "Bill up 13.4%".
 * Using more electricity or paying more is the "bad" (red) direction.
 */
export function BillChange({
  label,
  percent,
}: Readonly<{ label: string; percent: number | null }>) {
  if (percent === null) {
    return <span className="text-xs text-muted-foreground">{label}: can&apos;t compare</span>;
  }
  if (percent === 0) {
    return <span className="text-xs text-muted-foreground">{label}: no change</span>;
  }
  const up = percent > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-semibold",
        up ? "text-destructive" : "text-emerald-600 dark:text-emerald-400",
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {label} {changeWords(percent)}
    </span>
  );
}
