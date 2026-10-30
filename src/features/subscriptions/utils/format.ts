/** ₱ from integer centavos, e.g. 12345 -> "₱123.45" */
export const formatCentavos = (centavos: number): string =>
  `₱${(centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** API times are UTC; stored ones can come back without an offset, so add it */
const parseUtc = (iso: string): Date =>
  new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`);

/** Demo periods follow Philippine calendar months, so show them in Manila time */
export const formatManilaDate = (iso: string | null, withTime = false): string => {
  if (!iso) return "—";
  return parseUtc(iso).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
};

/** Converts a peso amount typed by an admin into whole centavos */
export const pesosToCentavos = (pesos: number): number => Math.round(pesos * 100);
