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
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">How is WattTipid working for you?</legend>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value > 1 ? "s" : ""}, ${RATING_WORDS[value]}`}
                disabled={isSending}
                onClick={() => setRating(value)}
                className="rounded-md p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star
                  className={cn(
                    "h-7 w-7 transition-colors",
                    value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                  )}
                />
              </button>
            ))}
            <span className="ml-2 text-sm text-muted-foreground">{RATING_WORDS[rating]}</span>
          </div>
          {touched && errors.rating && <p className="text-xs text-red-500">{errors.rating}</p>}
        </fieldset>
      )}

      {mode === "inquiry" && (
        <FormInput
          id="inquiry-subject"
          label="Subject"
          placeholder="My bill won't save after I correct the dates"
          value={subject}
          maxLength={120}
          disabled={isSending}
          error={touched ? errors.subject : undefined}
          onChange={(e) => setSubject(e.target.value)}
        />
      )}

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor={`${mode}-message`}>
            {mode === "feedback" ? "Your feedback" : "Your message"}
          </Label>
          <span className="text-xs text-muted-foreground tabular-nums">{message.length} / 2000</span>
        </div>
        <Textarea
          id={`${mode}-message`}
          rows={5}
          maxLength={2000}
          placeholder={
            mode === "feedback"
              ? "What do you like, and what could be better?"
              : "Tell us which screen failed, what you tried, and what happened. Do not include passwords or API keys."
          }
          value={message}
          disabled={isSending}
          onChange={(e) => setMessage(e.target.value)}
          className="rounded-md border-primary/20"
        />
        {touched && errors.message && <p className="text-xs text-red-500">{errors.message}</p>}
      </div>

      <FormSubmitButton isLoading={isSending} loadingText="Sending..." className="py-6">
        {mode === "feedback" ? "Send feedback" : "Send to the WattTipid team"}
      </FormSubmitButton>
    </form>
  );
}
