"use client";

import { FC, ReactElement } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MoveLeft } from "lucide-react";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { forgotPasswordSchema, ForgotPasswordInput } from "../schemas/auth.schema";
import { usePasswordReset } from "../hooks/usePasswordReset";
import { useAuthStore } from "../store/auth.store";
import { describeResetRequestError } from "../utils/passwordReset";

/** Step 1 of password recovery: the account's email address */
export const ForgotPasswordForm: FC = (): ReactElement => {
  const { resetEmail, setResetEmail, setAuthView } = useAuthStore();
  const { requestCode, isRequestingCode, requestCodeError } = usePasswordReset();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: resetEmail },
  });

  const onSubmit = ({ email }: ForgotPasswordInput): void => {
    const address = email.trim();
    requestCode(address, {
      // The answer is the same for every address, so the next screen never says whether an account exists
      onSuccess: () => {
        setResetEmail(address);
        setAuthView("reset_password");
      },
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Enter the email address you sign in with. We&apos;ll send you a 6-digit code to set a
        new password.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormError message={describeResetRequestError(requestCodeError)} />

        <FormInput
          id="resetEmail"
          type="email"
          label="Email address"
          placeholder="juandelacruz@email.com"
          autoComplete="email"
          disabled={isRequestingCode}
          error={errors.email?.message}
          {...register("email")}
        />

        <FormSubmitButton isLoading={isRequestingCode} loadingText="Sending code...">
          Send code
        </FormSubmitButton>
      </form>

      <button
        type="button"
        onClick={() => setAuthView("login")}
        className="flex items-center gap-1 py-2 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-none bg-transparent"
      >
        <MoveLeft className="h-3 w-3" />
        Back to sign in
      </button>
    </div>
  );
};
