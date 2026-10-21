"use client";

import { FC, ReactElement, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  loginSchema,
  LoginInput,
} from "@/features/authentication/schemas/auth.schema";
import { authService } from "@/features/authentication/services/auth.service";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { AUTH_KEYS } from "@/features/authentication/constants";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { getAxiosErrorMessage } from "@/shared/utils/error";

const NOT_ADMIN_MESSAGE =
  "This account doesn't have admin access. Use the household login instead.";

export const AdminLoginForm: FC = (): ReactElement => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setUser, clear } = useAuthStore();
  const [notAdmin, setNotAdmin] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const loginMutation = useMutation({
    mutationFn: (data: LoginInput) => authService.login(data),
    onSuccess: async (user) => {
      if (user.role !== "admin") {
        // Don't leave a household session open from the admin login page
        await authService.logout().catch(() => undefined);
        queryClient.clear();
        clear();
        setNotAdmin(true);
        return;
      }
      queryClient.setQueryData(AUTH_KEYS.ME, user);
      setUser(user);
      router.push("/admin");
    },
  });

  const onSubmit = (data: LoginInput): void => {
    setNotAdmin(false);
    loginMutation.mutate(data);
  };

  const errorMessage = notAdmin
    ? NOT_ADMIN_MESSAGE
    : getAxiosErrorMessage(loginMutation.error);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormError message={errorMessage} />

      <FormInput
        id="admin-email"
        type="email"
        label="Email address"
        placeholder="admin@email.com"
        autoComplete="username"
        disabled={loginMutation.isPending}
        error={errors.email?.message}
        {...register("email")}
      />

      <FormInput
        id="admin-password"
        type="password"
        label="Password"
        placeholder="••••••••••"
        autoComplete="current-password"
        disabled={loginMutation.isPending}
        error={errors.password?.message}
        {...register("password")}
      />

      <FormSubmitButton
        isLoading={loginMutation.isPending}
        loadingText="Signing in..."
      >
        Sign in to Admin
      </FormSubmitButton>
    </form>
  );
};
