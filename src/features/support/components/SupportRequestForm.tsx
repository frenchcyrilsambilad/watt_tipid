"use client";

import { FormEvent, useState } from "react";
import { Star } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { cn } from "@/lib/utils";
import { TOPIC_OPTIONS } from "../constants";
import { FeedbackInput, InquiryInput, TicketTopic } from "../types";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

interface SupportRequestFormProps {
  mode: "feedback" | "inquiry";
  isSending: boolean;
  error: unknown;
  onSendFeedback: (data: FeedbackInput, onDone: () => void) => void;
  onSendInquiry: (data: InquiryInput, onDone: () => void) => void;
}

export function SupportRequestForm({
  mode,
  isSending,
  error,
  onSendFeedback,
  onSendInquiry,
}: Readonly<SupportRequestFormProps>) {
  const [topic, setTopic] = useState<TicketTopic>(mode === "feedback" ? "ai" : "technical");
  const [rating, setRating] = useState(0);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);

  const errors = {
    rating: mode === "feedback" && rating === 0 ? "Choose a rating" : undefined,
    subject:
      mode === "inquiry" && subject.trim().length < 3 ? "Add a short subject (3+ characters)" : undefined,
    message:
      message.trim().length < (mode === "feedback" ? 5 : 10)
        ? mode === "feedback"
          ? "Tell us a little more (5+ characters)"
          : "Describe your question or concern (10+ characters)"
        : undefined,
  };
  const isValid = !errors.rating && !errors.subject && !errors.message;
  const serverError = getAxiosErrorMessage(error);

  const reset = () => {
    setRating(0);
    setSubject("");
    setMessage("");
    setTouched(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!isValid) return;
    if (mode === "feedback") {
      onSendFeedback({ topic, rating, message: message.trim() }, reset);
    } else {
      onSendInquiry({ topic, subject: subject.trim(), message: message.trim() }, reset);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormError message={typeof serverError === "string" ? serverError : null} />

      <FormSelect
        id={`${mode}-topic`}
        label={mode === "feedback" ? "What is your feedback about?" : "What is it about?"}
        options={TOPIC_OPTIONS}
        value={topic}
        disabled={isSending}
        onChange={(e) => setTopic(e.target.value as TicketTopic)}
      />

      {mode === "feedback" && (
        <fieldset className="min-w-0 space-y-2" aria-describedby={`feedback-rating-help${touched && errors.rating ? " feedback-rating-error" : ""}`}>
          <legend className="text-sm font-medium">How is WattTipid working for you?</legend>
          <div className="flex flex-wrap items-center gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-lg focus-within:ring-2 focus-within:ring-ring",
                  isSending ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-muted/50",
                )}
              >
                <input type="radio" name="feedback-rating" value={value} checked={rating === value}
                  aria-label={`${value} star${value > 1 ? "s" : ""}, ${RATING_WORDS[value]}`}
                  disabled={isSending} onChange={() => setRating(value)} className="sr-only" />
                <Star
                  aria-hidden="true"
                  className={cn(
                    "h-7 w-7 transition-colors",
                    value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                  )}
                />
              </label>
            ))}
          </div>
          <p id="feedback-rating-help" className="text-sm text-muted-foreground">
            {rating ? `${rating} out of 5 — ${RATING_WORDS[rating]}` : "Choose a rating from 1 to 5 stars."}
          </p>
          {touched && errors.rating && <p id="feedback-rating-error" className="text-xs text-red-500">{errors.rating}</p>}
        </fieldset>
      )}

      {mode === "inquiry" && (
        <div className="space-y-2">
          <FormInput
            id="inquiry-subject"
            label="Subject"
            placeholder="e.g. Bill won't save"
            value={subject}
            maxLength={120}
            disabled={isSending}
            error={touched ? errors.subject : undefined}
            aria-invalid={touched && !!errors.subject}
            aria-describedby={`inquiry-subject-help${touched && errors.subject ? " inquiry-subject-error" : ""}`}
            onChange={(e) => setSubject(e.target.value)}
          />
          <p id="inquiry-subject-help" className="text-sm text-muted-foreground">
            Use a short title. Put the full details in your message below.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor={`${mode}-message`}>
            {mode === "feedback" ? "Your feedback" : "Your message"}
          </Label>
          <span id={`${mode}-message-count`} className="shrink-0 whitespace-nowrap text-xs text-muted-foreground tabular-nums"
            aria-label={`${message.length} of 2000 characters used`}>{message.length} / 2,000</span>
        </div>
        <div id={`${mode}-message-help`} className="text-sm text-muted-foreground">
          {mode === "feedback" ? (
            <p>Tell us what worked well and what we could improve.</p>
          ) : (
            <><p>To help us understand the problem, include:</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                <li>The page or feature you were using.</li>
                <li>What you tried to do.</li>
                <li>What happened, including any error message.</li>
              </ul>
            </>
          )}
        </div>
        <Textarea
          id={`${mode}-message`}
          rows={6}
          maxLength={2000}
          placeholder={
            mode === "feedback"
              ? "Write your feedback…"
              : "Describe the problem…"
          }
          value={message}
          disabled={isSending}
          aria-invalid={touched && !!errors.message}
          aria-describedby={`${mode}-message-help ${mode}-message-privacy ${mode}-message-count${touched && errors.message ? ` ${mode}-message-error` : ""}`}
          onChange={(e) => setMessage(e.target.value)}
          className="field-sizing-fixed min-h-40 resize-y rounded-md border-primary/20 leading-relaxed"
        />
        <p id={`${mode}-message-privacy`} className="text-sm text-muted-foreground">
          Keep passwords, verification codes and API keys out of your message.
        </p>
        {touched && errors.message && <p id={`${mode}-message-error`} className="text-xs text-red-500">{errors.message}</p>}
      </div>

      <FormSubmitButton isLoading={isSending} loadingText="Sending..." className="py-6">
        {mode === "feedback" ? "Send feedback" : "Send to the WattTipid team"}
      </FormSubmitButton>
    </form>
  );
}
