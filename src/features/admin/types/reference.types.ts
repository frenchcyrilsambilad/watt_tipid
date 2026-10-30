import { ApplianceResponse, AppliancePreset, ReferenceSource } from "@/features/energy/types/types";
import { AdminUser } from "./types";

export type AdminAppliancePreset = AppliancePreset;

export interface AppliancePresetInput extends ReferenceSource {
  name: string;
  category: string;
  wattage_watts: number;
  daily_usage_hours: number;
  is_active: boolean;
}

export type RateStatus = "upcoming" | "current" | "past";

export interface AdminElectricityRate extends ReferenceSource {
  id: string;
  provider: string;
  rate_php_per_kwh: number;
  unit: string;
  effective_from: string;
  effective_to: string | null;
  status: RateStatus;
  notes: string;
  updated_at: string;
}

export interface ElectricityRateCreate extends ReferenceSource {
  provider: string;
  rate_php_per_kwh: number;
  effective_from: string;
  notes: string;
}

export type ElectricityRateUpdate = Partial<
  Omit<ElectricityRateCreate, "provider">
>;

export interface MonthlyEnergyRecord {
  month: string;
  kwh: number;
  cost_php: number;
  rate_php_kwh: number | null;
  created_at: string | null;
}

export interface MonthlyEnergyUpdate {
  kwh: number;
  cost_php?: number;
}

export interface AdminHousehold {
  user: AdminUser;
  electricity_rate_php_kwh: number;
  appliances: ApplianceResponse[];
  monthly_energy: MonthlyEnergyRecord[];
}
