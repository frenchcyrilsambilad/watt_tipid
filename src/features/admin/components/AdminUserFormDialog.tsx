"use client";

import { useForm, useWatch } from "react-hook-form";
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
import { toFormErrorText as toErrorText } from "../utils/errors";
import {
  adminUserEditSchema,
  AdminUserEditInput,
} from "../schemas/adminUser.schema";
import { ROLE_LABELS } from "../constants/constants";
import { AdminUser, AdminUserUpdate } from "../types/types";

interface AdminUserFormDialogProps {
  onOpenChange: (open: boolean) => void;
  user: AdminUser;
  /** Admins can't change their own role */
  isSelf?: boolean;
  isSubmitting: boolean;
  submitError: unknown;
  onUpdate: (id: string, data: AdminUserUpdate) => void;
}

const ROLE_OPTIONS = [
  { value: "user", label: ROLE_LABELS.user },
  { value: "admin", label: ROLE_LABELS.admin },
];

export function AdminUserFormDialog({
  onOpenChange,
  user,
  isSelf = false,
  isSubmitting,
  submitError,
  onUpdate,
}: Readonly<AdminUserFormDialogProps>) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AdminUserEditInput>({
    resolver: zodResolver(adminUserEditSchema),
    defaultValues: {
      firstName: user.first_name,
      lastName: user.last_name,
      barangayCity: user.barangay_city,
      email: user.email,
      role: user.role,
    },
  });

  const role = useWatch({ control, name: "role" });

  const onSubmit = (values: AdminUserEditInput) => {
    const details = {
      email: values.email.trim(),
      first_name: values.firstName,
      last_name: values.lastName,
      barangay_city: values.barangayCity,
    };

    onUpdate(user.id, isSelf ? details : { ...details, role: values.role });
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit account</DialogTitle>
          <DialogDescription>Changes apply the next time this person loads a page.</DialogDescription>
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
            Save changes
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
