import { z } from "zod";

export const CATEGORIES = [
  "Kitchen",
  "Cooling",
  "Entertainment",
  "Laundry",
  "Lighting",
  "Devices",
  "Other",
] as const;

export const MAX_APPLIANCE_QUANTITY = 50;

export const applianceSchema = z.object({
  name: z
    .string()
    .min(2, "Appliance name must be at least 2 characters")
    .max(50, "Appliance name cannot exceed 50 characters")
    .trim(),
  category: z.enum(CATEGORIES, {
    message: "Please select a valid category",
  }),
  wattage_watts: z
    .number({ message: "Wattage must be a number" })
    .gt(0, "Wattage must be greater than 0 watts"),
  daily_usage_hours: z
    .number({ message: "Daily usage must be a number" })
    .gt(0, "Daily usage must be greater than 0 hours")
    .lte(24, "Daily usage cannot exceed 24 hours per day"),
  quantity: z
    .number({ message: "Enter how many you have" })
    .int("Enter a whole number")
    .min(1, "You need at least 1")
    .max(
      MAX_APPLIANCE_QUANTITY,
      `Enter ${MAX_APPLIANCE_QUANTITY} or fewer`,
    ),
  duty_cycle_percent: z
    .number({ message: "Enter a percent from 1 to 100" })
    .int("Enter a whole percent")
    .min(1, "Enter at least 1%")
    .max(100, "100% is the most"),
  days_per_week: z
    .number({ message: "Pick how many days a week" })
    .int()
    .min(1, "Pick at least 1 day")
    .max(7, "A week has 7 days"),
  icon: z.string(),
});

export type ApplianceInput = z.infer<typeof applianceSchema>;
