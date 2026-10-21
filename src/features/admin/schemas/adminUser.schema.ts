import { z } from "zod";
import { registerSchema } from "@/features/authentication/schemas/auth.schema";

const roleSchema = z.enum(["user", "admin"]);

export const adminUserCreateSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  barangayCity: z.string().trim(),
  email: z.email({ message: "Invalid email address" }),
  password: registerSchema.shape.password,
  role: roleSchema,
});

export const adminUserEditSchema = adminUserCreateSchema.omit({
  password: true,
});

export type AdminUserCreateInput = z.infer<typeof adminUserCreateSchema>;
export type AdminUserEditInput = z.infer<typeof adminUserEditSchema>;
