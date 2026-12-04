import { PrintLetterhead } from "@/shared/ui/PrintLetterhead";

/** Philippine time, the zone every admin report uses */
export const formatManilaDateTime = (iso: string) =>
  new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
  });

/** The WattTipid letterhead at the top of every printed admin report */
export function ReportPrintHeader({
  title,
  period,
  generatedAt,
}: Readonly<{ title: string; period: string; generatedAt: string }>) {
  return (
    <PrintLetterhead
      kicker="Admin report"
      title={title}
      lines={[period, `Generated ${formatManilaDateTime(generatedAt)} Philippine time`]}
    />
  );
}
