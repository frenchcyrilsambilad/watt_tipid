"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppliances, useUserSettings } from "@/features/energy";
import { ApplianceTable } from "@/features/energy/components/ApplianceTable";
import { AddApplianceCard } from "@/features/energy/components/AddApplianceCard";
import { EditApplianceCard } from "@/features/energy/components/EditApplianceCard";
import { ReplacementComparisonCard } from "@/features/energy/components/ReplacementComparisonCard";
import { ApplianceSkeleton } from "@/features/energy/components/ApplianceSkeleton";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { PlanAccessNotice, PlanGate } from "@/features/subscriptions/components/PlanAccess";
import { usePlanAccess } from "@/features/subscriptions/hooks/usePlanAccess";
import {
  ApplianceCreate,
  ApplianceResponse,
  ApplianceUpdate,
} from "@/features/energy/types/types";

export default function AppliancesPage() {
  const {
    appliances,
    isLoading: appliancesLoading,
    createAppliance,
    isCreating,
    updateAppliance,
    isUpdating,
    deleteAppliance,
    error: appliancesError,
  } = useAppliances();
  const { settings, isLoading: settingsLoading } = useUserSettings();
  const { state: plan } = usePlanAccess();

  const [isAdding, setIsAdding] = useState(false);
  const [editingAppliance, setEditingAppliance] =
    useState<ApplianceResponse | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const isLoading = appliancesLoading || settingsLoading;

  if (isLoading) {
    return <ApplianceSkeleton />;
  }

  if (appliancesError || !settings) {
    return <ErrorScreen title="Couldn't load your appliances" homeHref="/dashboard" />;
  }

  // Calculate totals
  const activeAppliances = appliances.filter((app) => app.is_active);
  const limit = plan?.access_enforced ? plan.current_plan.appliance_limit : null;
  const atLimit = limit != null && activeAppliances.length >= limit;
  const totalKwh = activeAppliances.reduce(
    (acc, app) => acc + app.monthly_kwh,
    0,
  );
  const estimatedCost = totalKwh * settings.electricity_rate_php_kwh;

  const handleAddSubmit = (data: ApplianceCreate) => {
    createAppliance(data, {
      onSuccess: () => {
        setIsAdding(false);
      },
    });
  };

  const handleEditSubmit = (data: ApplianceUpdate) => {
    if (editingAppliance) {
      updateAppliance(
        { id: editingAppliance.id, data },
        {
          onSuccess: () => {
            setEditingAppliance(null);
          },
        },
      );
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
  };

  const handleConfirmDelete = () => {
    if (deleteTargetId) {
      deleteAppliance(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div data-tour="appliances-header" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Appliance Manager
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your appliances to estimate energy usage accurately.
          </p>
          {limit != null && <p className="text-sm font-medium">{activeAppliances.length} of {limit} appliance entries used</p>}
        </div>

        {!atLimit && !isAdding && !editingAppliance && (
          <Button
            data-tour="appliances-add-btn"
            onClick={() => setIsAdding(true)}
            className="shrink-0 self-start sm:self-auto font-semibold gap-2 rounded-xl"
          >
            <Plus className="h-4 w-4" />
            <span>Add Appliance</span>
          </Button>
        )}
      </div>

      {atLimit && (
        <PlanAccessNotice
          title="Appliance limit reached"
          // After a downgrade a household can be over the limit: say how many to remove
          description={`${plan?.current_plan.name} allows ${limit} appliance entries. You can still edit or remove the ones you saved${
            activeAppliances.length > limit ? `; remove ${activeAppliances.length - limit + 1} to add a new one` : ""
          }.`}
          applianceLimit={limit}
        />
      )}

      {isAdding && !atLimit && (
        <AddApplianceCard
          onSubmit={handleAddSubmit}
          onCancel={() => setIsAdding(false)}
          isLoading={isCreating}
          electricityRate={settings.electricity_rate_php_kwh}
        />
      )}

      {editingAppliance && (
        <EditApplianceCard
          appliance={editingAppliance}
          electricityRate={settings.electricity_rate_php_kwh}
          onSubmit={handleEditSubmit}
          onCancel={() => setEditingAppliance(null)}
          isLoading={isUpdating}
        />
      )}

      <ApplianceTable
        appliances={appliances}
        onEdit={(app) => {
          setIsAdding(false);
          setEditingAppliance(app);
        }}
        onDelete={handleDeleteClick}
        totalKwh={totalKwh}
        estimatedCost={estimatedCost}
        electricityRate={settings.electricity_rate_php_kwh}
      />

      {activeAppliances.length > 0 && (
        <PlanGate feature="replacement_comparison">
          {(enforced) => <ReplacementComparisonCard appliances={appliances} showRecommendations={enforced} />}
        </PlanGate>
      )}

      <ConfirmationDialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
        title="Delete Appliance"
        description="Are you sure you want to delete this appliance? This action cannot be undone."
        onConfirm={handleConfirmDelete}
        confirmText="Delete"
      />
    </div>
  );
}
