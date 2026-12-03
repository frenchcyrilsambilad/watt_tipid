import { useState } from "react";
import { formatUsage } from "../utils/usage";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { FormSelect } from "@/shared/ui/FormSelect";
import { ApplianceForm } from "./ApplianceForm";
import { ApplianceInput, CATEGORIES } from "../schemas/appliance.schema";
import { useAppliancePresets } from "../hooks/useReferenceData";
import { ReferenceSourceDetails } from "./ReferenceSourceDetails";

interface AddApplianceCardProps {
  onSubmit: (data: ApplianceInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
  electricityRate?: number;
}

type Category = (typeof CATEGORIES)[number];

export function AddApplianceCard({
  onSubmit,
  onCancel,
  isLoading = false,
  electricityRate,
}: Readonly<AddApplianceCardProps>) {
  const { presets } = useAppliancePresets();
  const [presetId, setPresetId] = useState("");
  const preset = presets.find((p) => p.id === presetId);

  const presetDefaults: Partial<ApplianceInput> | undefined = preset
    ? {
        name: preset.name,
        category: CATEGORIES.includes(preset.category as Category)
          ? (preset.category as Category)
          : "Other",
        wattage_watts: preset.wattage_watts,
        daily_usage_hours: preset.daily_usage_hours,
      }
    : undefined;

  return (
    <Card className="border-border rounded-2xl mb-6 shadow-sm">
      <CardHeader className="p-5 sm:p-6 pb-0 sm:pb-0 space-y-1">
        <CardTitle className="text-base sm:text-lg font-bold tracking-tight">
          Add New Appliance
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Input details to estimate this appliance&apos;s energy consumption.
          Use the model&apos;s label or measured average power when possible. Usage hours are operating hours, not simply time plugged in.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 pt-4 sm:pt-4 space-y-4">
        {presets.length > 0 && (
          <div className="max-w-md">
            <FormSelect
              id="appliance-preset"
              label="Start from a common appliance (optional)"
              placeholder="Choose an appliance to fill in typical values"
              options={presets.map((p) => ({
                value: p.id,
                label: `${p.name} · ${p.wattage_watts} W · ${formatUsage(p.daily_usage_hours)}/day`,
              }))}
              value={presetId}
              onChange={(e) => setPresetId(e.target.value)}
              disabled={isLoading}
            />
          </div>
        )}
        {preset && <ReferenceSourceDetails source={preset} audience="household" />}
        {preset && <p className="text-xs text-muted-foreground">These are starting values. Refrigerators cycle and inverter air conditioners vary their power; adjust the values to your actual model and use.</p>}
        {/* Remount the form so a chosen preset fills every field; values stay editable */}
        <ApplianceForm
          key={presetId || "blank"}
          onSubmit={onSubmit}
          onCancel={onCancel}
          submitLabel="Add Appliance"
          isLoading={isLoading}
          electricityRate={electricityRate}
          defaultValues={presetDefaults}
        />
      </CardContent>
    </Card>
  );
}
