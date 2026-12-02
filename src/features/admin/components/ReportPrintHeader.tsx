import { AppLogo } from "@/shared/ui/AppLogo";

/** Philippine time, the zone every admin report uses */
export const formatManilaDateTime = (iso: string) =>
  new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
  });

/**
 * The WattTipid letterhead at the top of every printed admin report: logo, report title,
 * period and when it was generated. Hidden on screen, where the page heading says the same.
 */
export function ReportPrintHeader({
  title,
  period,
  generatedAt,
}: Readonly<{ title: string; period: string; generatedAt: string }>) {
  return (
    // Not a <header>: the print stylesheet hides the app header element
    <div data-report-letterhead className="hidden print:flex items-end justify-between gap-6 border-b-2 border-primary pb-3 text-black [print-color-adjust:exact]">
      <div className="flex items-center gap-3">
        <AppLogo size={44} />
        <div className="leading-tight">
          <p className="text-lg font-extrabold tracking-tight text-primary">WattTipid</p>
          <p className="text-[9pt] text-neutral-600">Admin report</p>
        </div>
      </div>
      <div className="min-w-0 text-right leading-snug">
        <h2 className="text-base font-bold">{title}</h2>
        <p className="text-[9pt]">{period}</p>
        <p className="text-[8pt] text-neutral-600">Generated {formatManilaDateTime(generatedAt)} Philippine time</p>
      </div>
    </div>
  );
}
