import { z } from "zod";

/** The same strength rules the backend applies to new passwords */
const newPassword = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/\d/, "Password must contain at least one number.")
  .regex(
    /[ !"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/,
    "Password must contain at least one special character.",
  );

export const loginSchema = z.object({
  email: z.email({
    message: "Invalid email address",
  }),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  barangayCity: z.string().min(1, "Barangay / City is required"),
  email: z.email({
    message: "Invalid email address",
  }),
  password: newPassword,
});

export const forgotPasswordSchema = z.object({
  email: z.email({ message: "Enter the email address you sign in with." }),
});

export const resetPasswordSchema = z
  .object({
    // A string, so codes that start with 0 keep their leading zeros
    code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from the email."),
    newPassword: newPassword.refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Password is too long. Use 72 characters or fewer.",
    ),
    confirmPassword: z.string().min(1, "Type the new password again."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
