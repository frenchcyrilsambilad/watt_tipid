"use client";

import { FC, ReactElement, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  loginSchema,
  LoginInput,
} from "@/features/authentication/schemas/auth.schema";
import { useAuth } from "@/features/authentication/hooks/useAuth";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { getAxiosErrorMessage } from "@/shared/utils/error";

export const LoginForm: FC = (): ReactElement => {
  const { login, isLoggingIn, loginError } = useAuth();
  const {
    registeredEmail,
    clearRegisteredEmail,
    loginNotice,
    setLoginNotice,
    setResetEmail,
    setAuthView,
  } = useAuthStore();

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: registeredEmail || "",
      password: "",
    },
  });

  useEffect(() => {
    if (registeredEmail) {
      setValue("email", registeredEmail);
      clearRegisteredEmail();
    }
  }, [registeredEmail, setValue, clearRegisteredEmail]);

  // Show the "password reset" message for this visit to the sign-in form only
  const [notice, setNotice] = useState(loginNotice);
  useEffect(() => {
    if (loginNotice) setLoginNotice(null);
  }, [loginNotice, setLoginNotice]);

  const onSubmit = (data: LoginInput): void => {
    setNotice(null);
    login(data);
  };

  const openForgotPassword = (): void => {
    setResetEmail(getValues("email").trim());
    setAuthView("forgot_password");
  };

  const errorMessage = getAxiosErrorMessage(loginError);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {notice && !errorMessage && (
        <p
          role="status"
          className="rounded-md border border-primary/20 bg-primary/10 p-3 text-sm text-primary"
        >
          {notice}
        </p>
      )}
      <FormError message={errorMessage} />

      <FormInput
        id="email"
        type="email"
        label="Email address"
        placeholder="juandelacruz@email.com"
        disabled={isLoggingIn}
        error={errors.email?.message}
        {...register("email")}
      />

      <FormInput
        id="password"
        type="password"
        label="Password"
        placeholder="••••••••••"
        disabled={isLoggingIn}
        error={errors.password?.message}
        {...register("password")}
      />

      <div className="-mt-2 flex justify-end">
        <button
          type="button"
          onClick={openForgotPassword}
          disabled={isLoggingIn}
          className="py-1 text-sm font-medium text-primary hover:underline cursor-pointer border-none bg-transparent disabled:opacity-50"
        >
          Forgot password?
        </button>
      </div>

      <FormSubmitButton isLoading={isLoggingIn} loadingText="Logging in...">
        Log In
      </FormSubmitButton>
    </form>
  );
};
