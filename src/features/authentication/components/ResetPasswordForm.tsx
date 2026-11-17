"use client";

import { FC, ReactElement, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck, MoveLeft } from "lucide-react";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { VerificationCodeInput } from "@/shared/ui/VerificationCodeInput";
import { resetPasswordSchema, ResetPasswordInput } from "../schemas/auth.schema";
import { usePasswordReset } from "../hooks/usePasswordReset";
import { useAuthStore } from "../store/auth.store";
import { PASSWORD_RESET_RESEND_SECONDS } from "../constants";
import {
  describeResetConfirmError,
  describeResetRequestError,
  ResetField,
} from "../utils/passwordReset";

/** Step 2 of password recovery: the emailed code and the new password */
export const ResetPasswordForm: FC = (): ReactElement => {
  const { resetEmail, setResetEmail, setAuthView, setRegisteredEmail, setLoginNotice } =
    useAuthStore();
  const { requestCode, isRequestingCode, confirmReset, isConfirmingReset } = usePasswordReset();
  const [cooldown, setCooldown] = useState(PASSWORD_RESET_RESEND_SECONDS);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { code: "", newPassword: "", confirmPassword: "" },
  });

  // Without an address there is nothing to reset, e.g. after the store was cleared
  useEffect(() => {
    if (!resetEmail) setAuthView("forgot_password");
  }, [resetEmail, setAuthView]);

  useEffect(() => {
    if (cooldown === 0) return;
    const timer = setInterval(() => setCooldown((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const onSubmit = (data: ResetPasswordInput): void => {
    setFormMessage(null);
    confirmReset(
      { email: resetEmail, data },
      {
        onSuccess: () => {
          setLoginNotice("Your password has been reset. Sign in with your new password.");
          setRegisteredEmail(resetEmail);
          setResetEmail("");
          setAuthView("login");
        },
        onError: (error) => {
          const problem = describeResetConfirmError(error);
          setFormMessage(problem.form);
          if (problem.clearCode) setValue("code", "");
          for (const [field, message] of Object.entries(problem.fields)) {
            setError(field as ResetField, { message });
          }
        },
      },
    );
  };

  const resend = (): void => {
    if (cooldown > 0 || isRequestingCode) return;
    setFormMessage(null);
    requestCode(resetEmail, {
      onSuccess: () => {
        setCooldown(PASSWORD_RESET_RESEND_SECONDS);
        setResent(true);
        setValue("code", "");
      },
      onError: (error) => setFormMessage(describeResetRequestError(error)),
    });
  };

  const busy = isConfirmingReset || isRequestingCode;

  return (
    <div className="space-y-4">
      <div
        role="status"
        className="flex gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-foreground"
      >
        <MailCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        {/* The same words for every address, so the screen never reveals whether an account exists */}
        {/* A resend answers 202 even when the cooldown or hourly limit stops delivery, so stay conditional */}
        {resent ? (
          <p>If a new code can be sent, it will arrive by email.</p>
        ) : (
          // min-w-0 lets this flex item shrink below the address's width, so a long address wraps
          <p className="min-w-0">
            If <span className="font-semibold break-words">{resetEmail}</span> can be used to reset a
            password, we&apos;ve sent it a 6-digit code. Check your inbox and spam folder. The code
            expires after a few minutes.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormError message={formMessage} />

        <div className="space-y-1">
          <p className="text-center text-sm font-medium">Code from the email</p>
          <VerificationCodeInput
            control={control}
            name="code"
            disabled={busy}
            error={errors.code?.message}
          />
        </div>

        <div className="space-y-1">
          <FormInput
            id="newPassword"
            type="password"
            label="New password"
            placeholder="••••••••"
            autoComplete="new-password"
            disabled={busy}
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          {!errors.newPassword && (
            <p className="text-xs text-muted-foreground">
              At least 8 characters, with an uppercase and a lowercase letter, a number and a
              symbol.
            </p>
          )}
        </div>

        <FormInput
          id="confirmPassword"
          type="password"
          label="Confirm password"
          placeholder="••••••••"
          autoComplete="new-password"
          disabled={busy}
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <FormSubmitButton isLoading={isConfirmingReset} loadingText="Resetting password...">
          Reset password
        </FormSubmitButton>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <button
          type="button"
          onClick={() => setAuthView("forgot_password")}
          className="flex items-center gap-1 py-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-none bg-transparent"
        >
          <MoveLeft className="h-3 w-3" />
          Use a different email
        </button>

        <button
          type="button"
          disabled={cooldown > 0 || busy}
          onClick={resend}
          className="py-2 font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline transition-colors cursor-pointer border-none bg-transparent"
        >
          {isRequestingCode
            ? "Sending..."
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : "Resend code"}
        </button>
      </div>
    </div>
  );
};
