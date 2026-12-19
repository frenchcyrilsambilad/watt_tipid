"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { ApplianceForm } from "./ApplianceForm";
import { ApplianceInput, CATEGORIES } from "../schemas/appliance.schema";
import { ApplianceResponse } from "../types/types";

interface EditApplianceCardProps {
  appliance: ApplianceResponse;
  electricityRate: number;
  onSubmit: (data: ApplianceInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function EditApplianceCard({
  appliance,
  electricityRate,
  onSubmit,
  onCancel,
  isLoading = false,
}: Readonly<EditApplianceCardProps>) {
  return (
    <Card className="border-border rounded-2xl mb-6 shadow-sm">
      <CardHeader className="p-5 sm:p-6 pb-0 sm:pb-0 space-y-1">
        <CardTitle className="text-base sm:text-lg font-bold tracking-tight">
          Edit Appliance
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Change the details below. The estimate updates as you type.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 pt-4 sm:pt-4 space-y-4">
        <ApplianceForm
          onSubmit={onSubmit}
          onCancel={onCancel}
          defaultValues={{
            name: appliance.name,
            category: appliance.category as (typeof CATEGORIES)[number],
            wattage_watts: appliance.wattage_watts,
            daily_usage_hours: appliance.daily_usage_hours,
            quantity: appliance.quantity ?? 1,
            duty_cycle_percent: appliance.duty_cycle_percent ?? 100,
            days_per_week: appliance.days_per_week ?? 7,
            icon: appliance.icon,
          }}
          submitLabel="Save Changes"
          isLoading={isLoading}
          electricityRate={electricityRate}
        />
      </CardContent>
    </Card>
  );
}
