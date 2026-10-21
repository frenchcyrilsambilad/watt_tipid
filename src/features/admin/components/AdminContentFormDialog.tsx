"use client";

import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { FormError } from "@/shared/ui/FormError";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { CATEGORY_COLORS } from "@/features/energy/constants/constants";
import { ContentType } from "@/features/content/types/types";
import { CONTENT_LIMITS, CONTENT_TYPE_LABELS } from "../constants/constants";
import {
  AdminContentCreate,
  AdminContentInput,
  AdminContentItem,
} from "../types/content.types";

const FIELD_LABELS: Record<
  ContentType,
  { title: string; body: string; titlePlaceholder: string; bodyPlaceholder: string }
> = {
  tip: {
    title: "Title",
    body: "Tip",
    titlePlaceholder: "Clean your aircon filter every two weeks",
    bodyPlaceholder: "A dusty filter makes the compressor run longer and raises your bill.",
  },
  faq: {
    title: "Question",
    body: "Answer",
    titlePlaceholder: "How does WattTipid estimate my bill?",
    bodyPlaceholder: "We multiply each appliance's wattage by its daily hours...",
  },
  announcement: {
    title: "Title",
    body: "Message",
    titlePlaceholder: "Scheduled maintenance this Sunday",
    bodyPlaceholder: "WattTipid will be unavailable from 2:00 to 4:00 AM.",
  },
};

const CATEGORY_OPTIONS = [
  { value: "none", label: "No category" },
  ...Object.keys(CATEGORY_COLORS).map((category) => ({
    value: category,
    label: category,
  })),
];

const TONE_OPTIONS = [
  { value: "info", label: "Information (blue)" },
  { value: "success", label: "Good news (green)" },
  { value: "warning", label: "Warning (amber)" },
];

const buildSchema = (type: ContentType) => {
  const labels = FIELD_LABELS[type];
  const limits = CONTENT_LIMITS[type];
  return z
    .object({
      title: z
        .string()
        .trim()
        .min(1, `${labels.title} is required`)
        .max(limits.title, `${labels.title} must be ${limits.title} characters or fewer`),
      body: z
        .string()
        .trim()
        .min(1, `${labels.body} is required`)
        .max(limits.body, `${labels.body} must be ${limits.body} characters or fewer`),
      category: z.string(),
      tone: z.enum(["info", "success", "warning"]),
      isPublished: z.boolean(),
      sortOrder: z
        .number({ message: "Enter a number from 0 to 9999" })
        .int("Enter a whole number")
        .min(0, "Enter a number from 0 to 9999")
        .max(9999, "Enter a number from 0 to 9999"),
      startsAt: z.string(),
      endsAt: z.string(),
    })
    .refine(
      (values) =>
        !values.startsAt ||
        !values.endsAt ||
        new Date(values.endsAt) > new Date(values.startsAt),
      { path: ["endsAt"], message: "The end time must be after the start time" },
    );
};

type ContentFormValues = z.infer<ReturnType<typeof buildSchema>>;

/** ISO timestamp -> value for a datetime-local input, in the viewer's time zone */
const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

const fromLocalInput = (value: string): string | null =>
  value ? new Date(value).toISOString() : null;

const toErrorText = (error: unknown): string | null => {
  if (!error) return null;
  const message = getAxiosErrorMessage(error);
  return typeof message === "string"
    ? message
    : "Please check the form and try again.";
};

interface AdminContentFormDialogProps {
  type: ContentType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The item being edited; omit to create a new one */
  item?: AdminContentItem | null;
  isSubmitting: boolean;
  submitError: unknown;
  onCreate: (data: AdminContentCreate) => void;
  onUpdate: (id: string, data: AdminContentInput) => void;
}

export function AdminContentFormDialog({
  type,
  open,
  onOpenChange,
  item,
  isSubmitting,
  submitError,
  onCreate,
  onUpdate,
}: Readonly<AdminContentFormDialogProps>) {
  const labels = FIELD_LABELS[type];
  const limits = CONTENT_LIMITS[type];
  const typeLabel = CONTENT_TYPE_LABELS[type].singular;
  const schema = useMemo(() => buildSchema(type), [type]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ContentFormValues>({ resolver: zodResolver(schema) });

  const [body, category, tone] = useWatch({
    control,
    name: ["body", "category", "tone"],
  });

  useEffect(() => {
    if (open) {
      reset({
        title: item?.title ?? "",
        body: item?.body ?? "",
        category: item?.category ?? "none",
        tone: item?.tone ?? "info",
        isPublished: item?.is_published ?? false,
        sortOrder: item?.sort_order ?? 0,
        startsAt: toLocalInput(item?.starts_at ?? null),
        endsAt: toLocalInput(item?.ends_at ?? null),
      });
    }
  }, [open, item, reset]);

  const onSubmit = (values: ContentFormValues) => {
    const isAnnouncement = type === "announcement";
    const data: AdminContentInput = {
      title: values.title,
      body: values.body,
      category: type === "tip" && values.category !== "none" ? values.category : null,
      tone: isAnnouncement ? values.tone : null,
      is_published: values.isPublished,
      sort_order: values.sortOrder,
      starts_at: isAnnouncement ? fromLocalInput(values.startsAt) : null,
      ends_at: isAnnouncement ? fromLocalInput(values.endsAt) : null,
    };

    if (item) {
      onUpdate(item.id, data);
    } else {
      onCreate({ ...data, type });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {item ? `Edit ${typeLabel.toLowerCase()}` : `Add ${typeLabel.toLowerCase()}`}
          </DialogTitle>
          <DialogDescription>
            Drafts stay hidden. Households see this only after you publish it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormError message={toErrorText(submitError)} />

          <FormInput
            id="content-title"
            label={labels.title}
            placeholder={labels.titlePlaceholder}
            disabled={isSubmitting}
            error={errors.title?.message}
            {...register("title")}
          />

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="content-body">{labels.body}</Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {body?.length ?? 0} / {limits.body}
              </span>
            </div>
            <Textarea
              id="content-body"
              rows={type === "faq" ? 6 : 4}
              placeholder={labels.bodyPlaceholder}
              disabled={isSubmitting}
              className="rounded-md border-primary/20"
              {...register("body")}
            />
            {errors.body && (
              <p className="text-xs text-red-500">{errors.body.message}</p>
            )}
          </div>

          {type === "tip" && (
            <FormSelect
              id="content-category"
              label="Appliance category"
              options={CATEGORY_OPTIONS}
              value={category}
              disabled={isSubmitting}
              {...register("category")}
            />
          )}

          {type === "announcement" && (
            <>
              <FormSelect
                id="content-tone"
                label="Banner style"
                options={TONE_OPTIONS}
                value={tone}
                disabled={isSubmitting}
                {...register("tone")}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  id="content-starts-at"
                  type="datetime-local"
                  label="Show from (optional)"
                  disabled={isSubmitting}
                  error={errors.startsAt?.message}
                  {...register("startsAt")}
                />
                <FormInput
                  id="content-ends-at"
                  type="datetime-local"
                  label="Show until (optional)"
                  disabled={isSubmitting}
                  error={errors.endsAt?.message}
                  {...register("endsAt")}
                />
              </div>
              <p className="text-xs text-muted-foreground -mt-2">
                Leave both empty to show the banner as long as it is published.
              </p>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <FormInput
              id="content-sort-order"
              type="number"
              min={0}
              max={9999}
              label="Display order"
              disabled={isSubmitting}
              error={errors.sortOrder?.message}
              {...register("sortOrder", { valueAsNumber: true })}
            />
            <label
              htmlFor="content-published"
              className="flex items-center gap-3 rounded-md border border-primary/20 bg-muted px-3 py-2.5 text-sm cursor-pointer"
            >
              <input
                id="content-published"
                type="checkbox"
                className="h-4 w-4 accent-primary cursor-pointer"
                disabled={isSubmitting}
                {...register("isPublished")}
              />
              Published (visible to households)
            </label>
          </div>
          <p className="text-xs text-muted-foreground -mt-2">
            Lower numbers appear first.
          </p>

          <FormSubmitButton
            isLoading={isSubmitting}
            loadingText="Saving..."
            className="py-6"
          >
            {item ? "Save changes" : `Add ${typeLabel.toLowerCase()}`}
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
