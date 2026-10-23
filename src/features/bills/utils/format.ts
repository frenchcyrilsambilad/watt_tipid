const toDate = (isoDate: string) => new Date(`${isoDate}T00:00:00`);

export const formatBillDate = (isoDate: string) =>
  toDate(isoDate).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });

export const formatBillMonth = (month: string) =>
  toDate(`${month}-01`).toLocaleDateString("en-PH", { month: "long", year: "numeric" });

export const periodDays = (start: string, end: string) =>
  Math.round((toDate(end).getTime() - toDate(start).getTime()) / 86_400_000) + 1;

export const formatPeriod = (start: string, end: string) =>
  `${formatBillDate(start)} – ${formatBillDate(end)} (${periodDays(start, end)} days)`;

export const peso = (value: number) =>
  `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Days from today until the due date (negative when past due) */
export const daysUntil = (isoDate: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((toDate(isoDate).getTime() - today.getTime()) / 86_400_000);
};
