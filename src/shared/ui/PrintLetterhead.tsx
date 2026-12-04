import { AppLogo } from "@/shared/ui/AppLogo";

/**
 * The WattTipid letterhead printed at the top of every report (household and admin):
 * logo and name on the left, the report title and its details on the right.
 * Hidden on screen, where the page heading says the same.
 */
export function PrintLetterhead({
  kicker,
  title,
  lines,
}: Readonly<{
  /** Under the WattTipid name, e.g. "Household savings report" */
  kicker: string;
  title: string;
  /** Short detail lines under the title: period, who it is for, when it was made */
  lines: string[];
}>) {
  return (
    // Not a <header>: the print stylesheet hides the app header element
    <div
      data-report-letterhead
      className="hidden print:flex items-end justify-between gap-6 border-b-2 border-primary pb-3 text-black [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
    >
      <div className="flex items-center gap-3">
        <AppLogo size={44} />
        <div className="leading-tight">
          <p className="text-lg font-extrabold tracking-tight text-primary">WattTipid</p>
          <p className="text-[9pt] text-neutral-600">{kicker}</p>
        </div>
      </div>
      <div className="min-w-0 text-right leading-snug">
        <h2 className="text-base font-bold">{title}</h2>
        {lines.map((line, index) => (
          <p key={line} className={index === lines.length - 1 ? "text-[8pt] text-neutral-600" : "text-[9pt]"}>
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

/** The closing line printed after a report: what it is based on and where it came from */
export function PrintFooterNote({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="hidden print:flex items-center justify-between gap-4 border-t border-neutral-300 pt-2 text-[8pt] text-neutral-600 break-inside-avoid">
      <p className="min-w-0">{children}</p>
      <p className="shrink-0 font-semibold text-primary [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
        watt-tipid-ten.vercel.app
      </p>
    </div>
  );
}
