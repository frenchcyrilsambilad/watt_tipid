import { z } from "zod";
import { apiClient } from "@/shared/api";

export interface HouseholdProfile {
  barangay: string;
  city: string;
  home_type: string;
  member_count: number;
  electricity_provider_id: "visayan_electric" | "other";
  electricity_provider_other_name: string | null;
  updated_at: string;
}

export interface HouseholdResponse {
  profile: HouseholdProfile | null;
  registration_location: string;
  home_types: { id: string; label: string }[];
  electricity_providers: { id: string; label: string }[];
}

export const householdSchema = z.object({
  barangay: z.string().trim().min(1, "Enter your barangay.").max(120, "Use 120 characters or fewer."),
  city: z.string().trim().min(1, "Enter your city or municipality.").max(120, "Use 120 characters or fewer."),
  home_type: z.string().min(1, "Choose your home type."),
  member_count: z.string().trim().regex(/^\d+$/, "Enter a whole number from 1 to 100.")
    .refine((value) => Number(value) >= 1 && Number(value) <= 100, "Enter a whole number from 1 to 100."),
  electricity_provider_id: z.string().min(1, "Choose your electricity provider.")
    .refine((value) => ["visayan_electric", "other"].includes(value), "Choose a valid electricity provider."),
  electricity_provider_other_name: z.string().trim().max(160, "Use 160 characters or fewer."),
}).superRefine((values, ctx) => {
  if (values.electricity_provider_id === "other" && !values.electricity_provider_other_name) {
    ctx.addIssue({ code: "custom", path: ["electricity_provider_other_name"], message: "Enter your electricity provider's name." });
  }
});

export type HouseholdFormValues = z.infer<typeof householdSchema>;

export function toFormValues(profile: HouseholdProfile | null): HouseholdFormValues {
  return {
    barangay: profile?.barangay ?? "",
    city: profile?.city ?? "",
    home_type: profile?.home_type ?? "",
    member_count: profile?.member_count.toString() ?? "",
    electricity_provider_id: profile?.electricity_provider_id ?? "",
    electricity_provider_other_name: profile?.electricity_provider_other_name ?? "",
  };
}

export const householdService = {
  async get(): Promise<HouseholdResponse> {
    return (await apiClient.get<HouseholdResponse>("/users/household")).data;
  },
  async save(values: HouseholdFormValues): Promise<HouseholdProfile> {
    return (await apiClient.put<HouseholdProfile>("/users/household", {
      ...values,
      member_count: Number(values.member_count),
      electricity_provider_other_name: values.electricity_provider_id === "other"
        ? values.electricity_provider_other_name : null,
    })).data;
  },
};

export function householdError(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return "Please check your household details and try again.";
  return "We couldn't connect. Your edits are still here. Please try again.";
}
