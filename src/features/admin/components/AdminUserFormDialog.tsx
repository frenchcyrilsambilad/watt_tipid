"use client";

import { useEffect } from "react";
import { Resolver, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { FormError } from "@/shared/ui/FormError";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import {
  adminUserCreateSchema,
  adminUserEditSchema,
  AdminUserCreateInput,
} from "../schemas/adminUser.schema";
import { ROLE_LABELS } from "../constants/constants";
import { AdminUser, AdminUserCreate, AdminUserUpdate } from "../types/types";

interface AdminUserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The account being edited; omit to create a new account */
  user?: AdminUser | null;
  /** Admins can't change their own role */
  isSelf?: boolean;
  isSubmitting: boolean;
  submitError: unknown;
  onCreate: (data: AdminUserCreate) => void;
  onUpdate: (id: string, data: AdminUserUpdate) => void;
}

const ROLE_OPTIONS = [
  { value: "user", label: ROLE_LABELS.user },
  { value: "admin", label: ROLE_LABELS.admin },
];

const toErrorText = (error: unknown): string | null => {
  if (!error) return null;
  const message = getAxiosErrorMessage(error);
  // FastAPI validation errors arrive as a list rather than a sentence
  return typeof message === "string"
    ? message
    : "Please check the form and try again.";
};

export function AdminUserFormDialog({
  open,
  onOpenChange,
  user,
  isSelf = false,
  isSubmitting,
  submitError,
  onCreate,
  onUpdate,
}: Readonly<AdminUserFormDialogProps>) {
  const isEditing = Boolean(user);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<AdminUserCreateInput>({
    // Editing skips the password field, so it validates against the narrower schema
    resolver: (isEditing
      ? zodResolver(adminUserEditSchema)
      : zodResolver(adminUserCreateSchema)) as Resolver<AdminUserCreateInput>,
  });

  const role = useWatch({ control, name: "role" });

  useEffect(() => {
    if (open) {
      reset({
        firstName: user?.first_name ?? "",
        lastName: user?.last_name ?? "",
        barangayCity: user?.barangay_city ?? "",
        email: user?.email ?? "",
        password: "",
        role: user?.role ?? "user",
      });
    }
  }, [open, user, reset]);

  const onSubmit = (values: AdminUserCreateInput) => {
    const details = {
      email: values.email.trim(),
      first_name: values.firstName,
      last_name: values.lastName,
      barangay_city: values.barangayCity,
    };

    if (user) {
      onUpdate(user.id, isSelf ? details : { ...details, role: values.role });
    } else {
      onCreate({ ...details, password: values.password, role: values.role });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit account" : "Add account"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Changes apply the next time this person loads a page."
              : "The person can sign in right away with this email and password."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormError message={toErrorText(submitError)} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              id="admin-user-first-name"
              label="First name"
              disabled={isSubmitting}
              error={errors.firstName?.message}
              {...register("firstName")}
            />
            <FormInput
              id="admin-user-last-name"
              label="Last name"
              disabled={isSubmitting}
              error={errors.lastName?.message}
              {...register("lastName")}
            />
          </div>

          <FormInput
            id="admin-user-email"
            type="email"
            label="Email address"
            placeholder="juandelacruz@email.com"
            disabled={isSubmitting}
            error={errors.email?.message}
            {...register("email")}
          />

          <FormInput
            id="admin-user-location"
            label="Barangay / City"
            placeholder="Optional"
            disabled={isSubmitting}
            error={errors.barangayCity?.message}
            {...register("barangayCity")}
          />

          {!isEditing && (
            <FormInput
              id="admin-user-password"
              type="password"
              label="Temporary password"
              placeholder="••••••••••"
              disabled={isSubmitting}
              error={errors.password?.message}
              {...register("password")}
            />
          )}

          <div className="space-y-1.5">
            <FormSelect
              id="admin-user-role"
              label="Role"
              options={ROLE_OPTIONS}
              value={role}
              disabled={isSubmitting || isSelf}
              error={errors.role?.message}
              {...register("role")}
            />
            {isSelf && (
              <p className="text-xs text-muted-foreground">
                You can&apos;t change your own role. Ask another admin if needed.
              </p>
            )}
          </div>

          <FormSubmitButton
            isLoading={isSubmitting}
            loadingText="Saving..."
            className="py-6"
          >
            {isEditing ? "Save changes" : "Create account"}
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
