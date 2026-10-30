"use client";

import { Eye, EyeOff, Pencil, Plug, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CATEGORY_COLORS } from "@/features/energy/constants/constants";
import { ReferenceSourceDetails } from "@/features/energy/components/ReferenceSourceDetails";
import { AdminAppliancePreset } from "../types/reference.types";

interface AppliancePresetTableProps {
  presets: AdminAppliancePreset[];
  onEdit: (preset: AdminAppliancePreset) => void;
  onToggleActive: (preset: AdminAppliancePreset) => void;
  onDelete: (preset: AdminAppliancePreset) => void;
}

function PresetActions({
  preset,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{ preset: AdminAppliancePreset } & Omit<AppliancePresetTableProps, "presets">>) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onToggleActive(preset)}
        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
        title={preset.is_active ? "Hide from households" : "Show to households"}
        aria-label={`${preset.is_active ? "Hide" : "Show"} ${preset.name}`}
      >
        {preset.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onEdit(preset)}
        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
        title="Edit"
        aria-label={`Edit ${preset.name}`}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onDelete(preset)}
        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
        title="Delete"
        aria-label={`Delete ${preset.name}`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

function CategoryLabel({ category }: Readonly<{ category: string }>) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span
        className="size-2 rounded-full shrink-0"
        style={{ backgroundColor: CATEGORY_COLORS[category] || CATEGORY_COLORS.Other }}
      />
      {category}
    </span>
  );
}

export function AppliancePresetTable({
  presets,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<AppliancePresetTableProps>) {
  if (presets.length === 0) {
    return (
      <div className="rounded-2xl border border-border shadow-xs bg-card px-6 py-12 text-center">
        <div className="flex flex-col items-center gap-2">
          <Plug className="h-10 w-10 text-muted-foreground/50" />
          <span className="text-sm font-semibold uppercase tracking-wider">
            No common appliances yet
          </span>
          <span className="text-xs text-muted-foreground">
            Add appliances households often own, like an electric fan or a rice cooker.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border shadow-xs bg-card">
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground/70 bg-muted/30">
              <th className="px-5 py-3.5 font-semibold">Appliance</th>
              <th className="px-5 py-3.5 font-semibold">Category</th>
              <th className="px-5 py-3.5 text-right font-semibold">Wattage</th>
              <th className="px-5 py-3.5 text-right font-semibold">Hrs/Day</th>
              <th className="px-5 py-3.5 text-right font-semibold">Monthly kWh</th>
              <th className="px-5 py-3.5 font-semibold">Households</th>
              <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 text-sm">
            {presets.map((preset) => (
              <tr
                key={preset.id}
                className={cn("hover:bg-muted/40", !preset.is_active && "opacity-60")}
              >
                <td className="px-5 py-4 max-w-xs">
                  <p className="font-semibold">{preset.name}</p>
                  <div className="mt-1"><ReferenceSourceDetails source={preset} /></div>
                </td>
                <td className="px-5 py-4">
                  <CategoryLabel category={preset.category} />
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-muted-foreground">
                  {preset.wattage_watts} W
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-muted-foreground">
                  {preset.daily_usage_hours}
                </td>
                <td className="px-5 py-4 text-right tabular-nums font-medium">
                  {preset.monthly_kwh.toFixed(1)}
                </td>
                <td className="px-5 py-4 text-xs font-medium whitespace-nowrap">
                  {preset.is_active ? "Can pick it" : "Hidden"}
                </td>
                <td className="px-5 py-4">
                  <PresetActions
                    preset={preset}
                    onEdit={onEdit}
                    onToggleActive={onToggleActive}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="md:hidden divide-y divide-border/60">
        {presets.map((preset) => (
          <div
            key={preset.id}
            className={cn("p-4 flex flex-col gap-2", !preset.is_active && "opacity-60")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm">{preset.name}</p>
                <CategoryLabel category={preset.category} />
                <div className="mt-1"><ReferenceSourceDetails source={preset} /></div>
              </div>
              <span className="text-xs font-medium shrink-0">
                {preset.is_active ? "Can pick it" : "Hidden"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground tabular-nums">
                {preset.wattage_watts} W · {preset.daily_usage_hours} hrs/day ·{" "}
                {preset.monthly_kwh.toFixed(1)} kWh/mo
              </span>
              <PresetActions
                preset={preset}
                onEdit={onEdit}
                onToggleActive={onToggleActive}
                onDelete={onDelete}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
