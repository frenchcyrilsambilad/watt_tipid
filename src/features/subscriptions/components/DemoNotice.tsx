import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shown wherever plans or prices appear: nothing here is a real payment */
export function DemoNotice({ className, enforced = false }: Readonly<{ className?: string; enforced?: boolean }>) {
  return (
    <aside
      className={cn(
        "flex items-start gap-3 rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-sm text-sky-900 dark:text-sky-100 print:border-black print:bg-transparent print:text-black",
        className,
      )}
    >
      <Info className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold">Demo only — no real payment</p>
        <p className="opacity-90">
          {enforced
            ? "Each demo plan applies its listed features and appliance limit. Your saved records stay available when you change plans."
            : "Prices and features are shown for the capstone demonstration. All features are currently available."}
        </p>
      </div>
    </aside>
  );
}
