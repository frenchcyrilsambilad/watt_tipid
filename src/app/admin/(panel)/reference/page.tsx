"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import {
  AdminAppliancePreset,
  AdminElectricityRate,
  AppliancePresetDialog,
  AppliancePresetInput,
  AppliancePresetTable,
  ElectricityRateDialog,
  ElectricityRateTable,
  useAdminPresets,
  useAdminRates,
} from "@/features/admin";

type Tab = "presets" | "rates";

const TABS: { id: Tab; label: string; description: string }[] = [
  {
    id: "presets",
    label: "Common appliances",
    description:
      "Households can pick these when adding an appliance to fill in typical wattage and hours.",
  },
  {
    id: "rates",
    label: "Electricity rates",
    description:
      "Each provider's ₱/kWh with the date it took effect. Rates in effect are kept as history; households can apply the current one from Settings.",
  },
];

function PresetsPanel() {
  const {
    presets,
    isLoading,
    error,
    createPreset,
    isCreating,
    createError,
    resetCreate,
    updatePreset,
    isUpdating,
    updateError,
    resetUpdate,
    setPresetActive,
    deletePreset,
  } = useAdminPresets();
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<AdminAppliancePreset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminAppliancePreset | null>(null);

  if (error) return <ErrorScreen title="Error loading common appliances" />;

  const close = () => {
    setIsAdding(false);
    setEditing(null);
    resetCreate();
    resetUpdate();
  };

  const handleSubmit = (data: AppliancePresetInput, presetId?: string) => {
    if (presetId) {
      updatePreset({ id: presetId, data }, { onSuccess: close });
    } else {
      createPreset(data, { onSuccess: close });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setIsAdding(true)} className="font-semibold gap-2 rounded-xl">
          <Plus className="h-4 w-4" />
          Add Appliance
        </Button>
      </div>
      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <AppliancePresetTable
          presets={presets}
          onEdit={setEditing}
          onToggleActive={(p) => setPresetActive({ id: p.id, isActive: !p.is_active })}
          onDelete={setDeleteTarget}
        />
      )}
      <AppliancePresetDialog
        open={isAdding || editing !== null}
        onOpenChange={(open) => !open && close()}
        preset={editing}
        isSubmitting={isCreating || isUpdating}
        submitError={editing ? updateError : createError}
        onSubmit={handleSubmit}
      />
      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete common appliance"
        description={`"${deleteTarget?.name ?? ""}" will no longer be offered to households. Appliances they already added stay as they are. To keep it but stop offering it, hide it instead.`}
        onConfirm={() => {
          if (deleteTarget) deletePreset(deleteTarget.id);
          setDeleteTarget(null);
        }}
        confirmText="Delete"
      />
    </div>
  );
}

function RatesPanel() {
  const {
    rates,
    isLoading,
    error,
    createRate,
    isCreating,
    createError,
    resetCreate,
    updateRate,
    isUpdating,
    updateError,
    resetUpdate,
    deleteRate,
  } = useAdminRates();
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<AdminElectricityRate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminElectricityRate | null>(null);

  if (error) return <ErrorScreen title="Error loading electricity rates" />;

  const close = () => {
    setIsAdding(false);
    setEditing(null);
    resetCreate();
    resetUpdate();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setIsAdding(true)} className="font-semibold gap-2 rounded-xl">
          <Plus className="h-4 w-4" />
          Add Rate
        </Button>
      </div>
      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <ElectricityRateTable rates={rates} onEdit={setEditing} onDelete={setDeleteTarget} />
      )}
      <ElectricityRateDialog
        open={isAdding || editing !== null}
        onOpenChange={(open) => !open && close()}
        rate={editing}
        providers={[...new Set(rates.map((r) => r.provider))]}
        isSubmitting={isCreating || isUpdating}
        submitError={editing ? updateError : createError}
        onCreate={(data) => createRate(data, { onSuccess: close })}
        onUpdate={(id, data) => updateRate({ id, data }, { onSuccess: close })}
      />
      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete upcoming rate"
        description={`The ${deleteTarget?.provider ?? ""} rate starting ${deleteTarget?.effective_from ?? ""} hasn't taken effect yet, so it can be withdrawn.`}
        onConfirm={() => {
          if (deleteTarget) deleteRate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        confirmText="Delete"
      />
    </div>
  );
}

export default function AdminReferencePage() {
  const [activeTab, setActiveTab] = useState<Tab>("presets");
  const active = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Appliances &amp; Rates</h1>
        <p className="text-sm text-muted-foreground">
          Reference data households use when entering appliances and estimating bills.
        </p>
      </div>

      <div role="tablist" aria-label="Reference data" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === activeTab}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "rounded-xl border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
              tab.id === activeTab
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/50",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground -mt-2">{active.description}</p>

      {activeTab === "presets" ? <PresetsPanel /> : <RatesPanel />}
    </div>
  );
}
