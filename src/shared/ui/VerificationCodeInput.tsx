"use client";

import { ReactElement } from "react";
import { Controller, Control, FieldValues, Path } from "react-hook-form";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const CODE_SLOTS = [0, 1, 2, 3, 4, 5];

// Six 48px boxes need 328px, wider than the form on phones under 375px, so they shrink to 40px there.
// The first:/last: overrides keep the end boxes from taking the group's pill-shaped corners.
const SLOT_CLASS =
  "size-10 min-[375px]:size-12 rounded-md first:rounded-md last:rounded-md border border-input text-lg font-semibold bg-background";

interface VerificationCodeInputProps<
  TFieldValues extends FieldValues = FieldValues,
> {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  disabled?: boolean;
  error?: string;
}

export const VerificationCodeInput = <
  TFieldValues extends FieldValues = FieldValues,
>({
  control,
  name,
  disabled,
  error,
}: VerificationCodeInputProps<TFieldValues>): ReactElement => {
  return (
    <div className="space-y-2">
      <div className="flex justify-center py-2">
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <InputOTP maxLength={6} disabled={disabled} {...field}>
              <InputOTPGroup className="gap-1.5 min-[375px]:gap-2">
                {CODE_SLOTS.map((index) => (
                  <InputOTPSlot key={index} index={index} className={SLOT_CLASS} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          )}
        />
      </div>
      {error && (
        <p className="text-xs font-medium text-destructive text-center">
          {error}
        </p>
      )}
    </div>
  );
};
