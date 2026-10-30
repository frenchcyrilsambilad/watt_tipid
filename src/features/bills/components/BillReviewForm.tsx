"use client";

import { FormEvent, useMemo, useState } from "react";
import { AxiosError } from "axios";
import { CalendarRange, CircleCheck, FileText, ReceiptText, TriangleAlert, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { cn } from "@/lib/utils";
import { BillExtraction, BillField, BillInput, BillSource, DuplicateBillDetail } from "../types";
import { allowedBillingDays, daysUntil, formatBillDate, formatBillMonth, peso, periodDays } from "../utils/format";

type Values = Record<BillField, string>;

const FIELDS: {
  key: BillField;
  label: string;
  type: string;
  step?: string;
  placeholder?: string;
  /** Where to find it on a paper or e-bill */
  hint: string;
}[] = [
  {
    key: "provider",
    label: "Electricity provider",
    type: "text",
    placeholder: "Visayan Electric (VECO)",
    hint: "Printed at the top of the bill.",
  },
  {
    key: "billing_period_start",
    label: "Billing period starts",
    type: "date",
    hint: "First date of the period the bill covers (often labelled Billing Period or Period Covered).",
  },
  {
    key: "billing_period_end",
    label: "Billing period ends",
    type: "date",
    hint: "Last date of that same period.",
  },
  {
    key: "billing_days",
    label: "No. of days (optional)",
    type: "number",
    step: "1",
    placeholder: "30",
    hint: "Printed on the bill as No of Days.",
  },
  {
    key: "kwh",
    label: "Total kWh used",
    type: "number",
    step: "any",
    placeholder: "213",
    hint: "Total used this period (often labelled kWh Used or Consumption), not the meter reading.",
  },
  {
    key: "amount_due_php",
    label: "Amount due (PHP)",
    type: "number",
    step: "0.01",
    placeholder: "2948.37",
    hint: "The total you need to pay (often labelled Total Amount Due).",
  },
  {
    key: "due_date",
    label: "Due date",
    type: "date",
    hint: "The pay-by date.",
  },
];

const BADGES = {
  read: { label: "Read from bill", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  unclear: { label: "Please check", className: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  missing: { label: "Not found, please enter", className: "bg-destructive/10 text-destructive" },
  edited: { label: "Corrected", className: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  recheck: { label: "Dates changed: please check", className: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  optional: { label: "Not found (optional)", className: "bg-muted text-muted-foreground" },
  entered: { label: "Entered by you", className: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  profile: { label: "From My Household", className: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
} as const;

const toValues = (extraction: BillExtraction | null): Values => ({
  provider: extraction?.provider ?? "",
  billing_period_start: extraction?.billing_period_start ?? "",
  billing_period_end: extraction?.billing_period_end ?? "",
  kwh: extraction?.kwh != null ? String(extraction.kwh) : "",
  amount_due_php: extraction?.amount_due_php != null ? String(extraction.amount_due_php) : "",
  due_date: extraction?.due_date ?? "",
  billing_days: extraction?.billing_days != null ? String(extraction.billing_days) : "",
});

const sameValue = (a: string, b: string) =>
  a.trim() === b.trim() || (a !== "" && b !== "" && !Number.isNaN(Number(a)) && Number(a) === Number(b));

interface BillReviewFormProps {
  extraction: BillExtraction | null;
  /** Re-reads saved bills after a "changed since you looked" conflict */
  onReloadBills?: () => void;
  previewUrl: string | null;
  fileName: string | null;
  isSaving: boolean;
  saveError: unknown;
  onSave: (data: BillInput) => void;
  onCancel: () => void;
}

export function BillReviewForm({
  extraction,
  previewUrl,
  fileName,
  isSaving,
  saveError,
  onSave,
  onCancel,
  onReloadBills,
}: Readonly<BillReviewFormProps>) {
  const source: BillSource = extraction ? "scanned" : "manual";
  const original = useMemo(() => toValues(extraction), [extraction]);
  const [values, setValues] = useState<Values>(original);
  const [touched, setTouched] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<BillInput | null>(null);
  const [dismissedError, setDismissedError] = useState<unknown>(null);

  // A 409 means this month already has a bill: ask before replacing it
  const conflict = saveError as AxiosError<{ detail?: DuplicateBillDetail | string }>;
  const conflictDetail =
    conflict?.response?.status === 409 ? conflict.response?.data?.detail : undefined;
  // "This month already has a bill" (object) vs "it changed since you looked" (message)
  const duplicate =
    conflictDetail && typeof conflictDetail === "object" ? conflictDetail : undefined;
  const isStale = typeof conflictDetail === "string";
  const isAskingToReplace = Boolean(
    duplicate && lastSubmitted && !lastSubmitted.replace_existing && dismissedError !== saveError,
  );

  const errors: Partial<Record<BillField, string>> = {};
  if (!values.provider.trim()) errors.provider = "Enter the electricity provider";
  if (!values.billing_period_start) errors.billing_period_start = "Enter the start date";
  if (!values.billing_period_end) errors.billing_period_end = "Enter the end date";
  else if (values.billing_period_start && values.billing_period_end < values.billing_period_start)
    errors.billing_period_end = "Must be after the start date";
  else if (values.billing_period_start && periodDays(values.billing_period_start, values.billing_period_end) > 63)
    errors.billing_period_end = "A billing period can't be longer than 62 days";
  if (!(Number(values.kwh) > 0)) errors.kwh = "Enter the kWh used (more than 0)";
  if (values.amount_due_php === "" || Number(values.amount_due_php) < 0) errors.amount_due_php = "Enter the amount due";
  const datesValid =
    Boolean(values.billing_period_start && values.billing_period_end) &&
    !errors.billing_period_start &&
    !errors.billing_period_end;
  const allowedDays = datesValid
    ? allowedBillingDays(values.billing_period_start, values.billing_period_end)
    : [];
  if (values.billing_days !== "") {
    const days = Number(values.billing_days);
    if (!Number.isInteger(days) || days < 1 || days > 63)
      errors.billing_days = "Enter a whole number of days, or leave it empty";
    else if (datesValid && !allowedDays.includes(days))
      errors.billing_days = `Doesn't match the dates: should be ${allowedDays.join(" or ")}`;
  }
  if (!values.due_date) errors.due_date = "Enter the due date";
  else if (values.billing_period_end && values.due_date < values.billing_period_end)
    errors.due_date = "Can't be before the billing period ends";
  const isValid = Object.keys(errors).length === 0;

  const datesChanged =
    !sameValue(values.billing_period_start, original.billing_period_start) ||
    !sameValue(values.billing_period_end, original.billing_period_end);

  const badgeFor = (key: BillField) => {
    if (!extraction) return null;
    if (key === "billing_days") {
      // Optional: a bill without a printed count just uses the dates
      if (!values.billing_days) return extraction.billing_days == null ? BADGES.optional : BADGES.edited;
      if (extraction.billing_days == null) return BADGES.entered;
      if (datesChanged && extraction.billing_days != null && sameValue(values.billing_days, original.billing_days))
        return BADGES.recheck;
    }
    if (original[key] && !sameValue(values[key], original[key])) return BADGES.edited;
    if (extraction.missing_fields.includes(key) && !values[key]) return BADGES.missing;
    if (key === "provider" && extraction.provider_from_profile) return BADGES.profile;
    if (extraction.unclear_fields.includes(key)) return BADGES.unclear;
    if (extraction.missing_fields.includes(key)) return BADGES.edited;
    return BADGES.read;
  };

  // Fields the AI couldn't read with confidence; the household should look at these first
  const needsAttention = extraction
    ? FIELDS.filter((f) => {
        const badge = badgeFor(f.key);
        return (
          badge === BADGES.unclear ||
          badge === BADGES.missing ||
          badge === BADGES.profile ||
          badge === BADGES.recheck
        );
      })
    : [];
  const warnings = extraction?.review_warnings ?? [];
  // Details the AI actually found (an optional day count may be absent)
  const readCount = extraction
    ? FIELDS.filter((f) => original[f.key] !== "" && !extraction.missing_fields.includes(f.key)).length
    : 0;
  const focusField = (key: BillField) => document.getElementById(`bill-${key}`)?.focus();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!isValid) {
      const firstInvalid = FIELDS.find((f) => errors[f.key]);
      if (firstInvalid) focusField(firstInvalid.key);
      return;
    }
    const edited = FIELDS.map((f) => f.key).filter(
      (key) => extraction && original[key] !== "" && !sameValue(values[key], original[key]),
    );
    const input: BillInput = {
      provider: values.provider.trim(),
      billing_period_start: values.billing_period_start,
      billing_period_end: values.billing_period_end,
      kwh: Number(values.kwh),
      amount_due_php: Number(values.amount_due_php),
      due_date: values.due_date,
      billing_days: values.billing_days === "" ? null : Number(values.billing_days),
      source,
      edited_fields: edited,
    };
    setLastSubmitted(input);
    onSave(input);
  };

  const serverError = duplicate || isStale ? null : getAxiosErrorMessage(saveError);
  const dueIn = values.due_date ? daysUntil(values.due_date) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 items-start">
      <figure className="rounded-2xl border border-border bg-muted/20 p-3 lg:sticky lg:top-24">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of the user's own file
          <img
            src={previewUrl}
            alt="Your bill"
            className="max-h-[70vh] w-full rounded-xl object-contain bg-background"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
            <FileText className="h-10 w-10" />
            {fileName ?? "Typing the details from your bill"}
          </div>
        )}
        <figcaption className="mt-2 text-center text-xs text-muted-foreground">
          {extraction ? "Compare each field with your bill before saving." : "Copy the details from your paper or e-bill."}
        </figcaption>
      </figure>

      <form onSubmit={submit} className="space-y-5" noValidate aria-label="Review bill details">
        {extraction && (
          <div
            className={cn(
              "rounded-xl border px-4 py-3 text-sm",
              needsAttention.length || warnings.length
                ? "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100",
            )}
          >
            {needsAttention.length === 0 && warnings.length === 0 ? (
              <p className="flex items-center gap-2">
                <CircleCheck className="size-4 shrink-0" />
                {readCount === FIELDS.length
                  ? `We read all ${FIELDS.length} details.`
                  : `We read ${readCount} of ${FIELDS.length} details.`}{" "}
                Compare them with your bill, then save.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="flex items-center gap-2 font-medium">
                  <TriangleAlert className="size-4 shrink-0" />
                  {readCount === FIELDS.length
                    ? `We read all ${FIELDS.length} details.`
                    : `We read ${readCount} of ${FIELDS.length} details.`}{" "}
                  {needsAttention.length === 0
                    ? "Please also check:"
                    : `${needsAttention.length === 1 ? "1 needs" : `${needsAttention.length} need`} your check:`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {needsAttention.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => focusField(f.key)}
                      className="rounded-full border border-amber-600/40 bg-background/70 px-3 py-1 text-xs font-semibold hover:bg-background cursor-pointer"
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {warnings.length > 0 && (
                  <ul className="list-disc pl-5 space-y-0.5">
                    {warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <CalendarRange className="h-3.5 w-3.5" /> Billing period
            </p>
            <p className="mt-1 text-sm font-semibold">
              {values.billing_period_start && values.billing_period_end && !errors.billing_period_end
                ? `${formatBillDate(values.billing_period_start)} – ${formatBillDate(values.billing_period_end)} (${
                    values.billing_days && !errors.billing_days
                      ? `${values.billing_days} days, printed`
                      : `${periodDays(values.billing_period_start, values.billing_period_end)} days`
                  })`
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Zap className="h-3.5 w-3.5" /> Total used
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {Number(values.kwh) > 0 ? `${Number(values.kwh).toLocaleString("en-PH")} kWh` : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <ReceiptText className="h-3.5 w-3.5" /> Amount due
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {values.amount_due_php !== "" ? peso(Number(values.amount_due_php)) : "—"}
            </p>
            {values.due_date && (
              <p className={cn("text-xs", dueIn !== null && dueIn < 0 ? "text-destructive" : "text-muted-foreground")}>
                Due {formatBillDate(values.due_date)}
                {dueIn !== null && (dueIn < 0 ? " (past due)" : dueIn === 0 ? " (today)" : ` (in ${dueIn} day${dueIn === 1 ? "" : "s"})`)}
              </p>
            )}
          </div>
        </div>

        <FormError message={typeof serverError === "string" ? serverError : null} />
        {isStale && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-950 dark:text-amber-100"
          >
            <span>
              {typeof conflictDetail === "string" ? conflictDetail : ""} Your
              details here are kept: reload, check the saved bill, then save again.
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLastSubmitted(null);
                setDismissedError(saveError);
                onReloadBills?.();
              }}
              className="shrink-0 rounded-xl"
            >
              Reload My Bills
            </Button>
          </div>
        )}
        {touched && !isValid && (
          <p role="alert" className="text-sm font-medium text-destructive">
            Fix the {Object.keys(errors).length === 1 ? "detail" : `${Object.keys(errors).length} details`} marked in red before saving.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FIELDS.map((field) => {
            const badge = badgeFor(field.key);
            const needsCheck =
              badge === BADGES.unclear ||
              badge === BADGES.missing ||
              badge === BADGES.profile ||
              badge === BADGES.recheck;
            const showHint = !extraction || needsCheck;
            return (
              <div
                key={field.key}
                className={cn(
                  "space-y-1 rounded-xl",
                  field.key === "provider" && "sm:col-span-2",
                  // Fields the AI wasn't sure about stand out until checked
                  needsCheck && "bg-amber-500/5 ring-1 ring-amber-500/50 p-2 -m-2",
                )}
              >
                <FormInput
                  id={`bill-${field.key}`}
                  label={field.label}
                  type={field.type}
                  step={field.step}
                  min={field.type === "number" ? 0 : undefined}
                  placeholder={field.placeholder}
                  value={values[field.key]}
                  disabled={isSaving}
                  error={touched ? errors[field.key] : undefined}
                  onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {badge && (
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xxs font-semibold", badge.className)}>
                      {badge.label}
                    </span>
                  )}
                  {badge === BADGES.edited && original[field.key] !== "" && (
                    <button
                      type="button"
                      onClick={() => setValues((prev) => ({ ...prev, [field.key]: original[field.key] }))}
                      className="text-xxs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Use what we read ({original[field.key]})
                    </button>
                  )}
                </div>
                {field.key === "billing_days" ? (
                  <p className="text-xs text-muted-foreground">
                    {values.billing_days
                      ? `From the bill's No of Days.${allowedDays.length ? ` For these dates it should be ${allowedDays.join(" or ")}.` : ""}`
                      : datesValid
                        ? `Leave empty and we'll count the dates: ${periodDays(values.billing_period_start, values.billing_period_end)} days.`
                        : "Printed on the bill as No of Days. Leave empty if it isn't there."}
                  </p>
                ) : (
                  showHint && <p className="text-xs text-muted-foreground">{field.hint}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 border-t border-border/60 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving} className="rounded-xl">
            {extraction ? "Scan another bill" : "Cancel"}
          </Button>
          <Button type="submit" disabled={isSaving} className="rounded-xl font-semibold">
            {isSaving ? "Saving..." : "Save bill"}
          </Button>
        </div>
      </form>

      <ConfirmationDialog
        open={isAskingToReplace}
        onOpenChange={(open) => !open && setDismissedError(saveError)}
        title={`Replace your ${values.billing_period_end ? formatBillMonth(values.billing_period_end.slice(0, 7)) : ""} bill?`}
        description={`${duplicate?.message ?? "You already saved a bill for this month."} Saving will replace it, and this month's dashboard record will use the new numbers.`}
        onConfirm={() => {
          setDismissedError(saveError);
          if (lastSubmitted) {
            const replacement: BillInput = {
              ...lastSubmitted,
              replace_existing: true,
              expected_bill_id: duplicate?.existing_bill_id,
              expected_updated_at: duplicate?.existing_updated_at,
            };
            setLastSubmitted(replacement);
            onSave(replacement);
          }
        }}
        confirmText="Replace bill"
      />
    </div>
  );
}
