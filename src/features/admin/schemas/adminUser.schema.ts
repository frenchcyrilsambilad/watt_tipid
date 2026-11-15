import { z } from "zod";

const roleSchema = z.enum(["user", "admin"]);

export const adminUserEditSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  barangayCity: z.string().trim(),
  email: z.email({ message: "Invalid email address" }),
  role: roleSchema,
});

export type AdminUserEditInput = z.infer<typeof adminUserEditSchema>;
