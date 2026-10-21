"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil, Plug, Receipt, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { formatMonthWithYear } from "@/shared/utils/date";
import { ApplianceResponse } from "@/features/energy/types/types";
import {
  HouseholdApplianceDialog,
  MonthlyEnergyDialog,
  MonthlyEnergyRecord,
  ROLE_LABELS,
  useAdminHousehold,
} from "@/features/admin";

const peso = (value: number) =>
  `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function SectionCard({
  title,
  description,
  children,
}: Readonly<{ title: string; description: string; children: React.ReactNode }>) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border shadow-xs bg-card">
        {children}
      </div>
    </section>
  );
}

function EmptyRow({ icon: Icon, text }: Readonly<{ icon: typeof Plug; text: string }>) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted-foreground">
      <Icon className="h-8 w-8 text-muted-foreground/50" />
      {text}
    </div>
  );
}

function RowButton({
  label,
  onClick,
  danger,
  children,
}: Readonly<{ label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }>) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "h-8 w-8 p-0 rounded-lg text-muted-foreground cursor-pointer",
        danger ? "hover:text-destructive" : "hover:text-foreground",
      )}
    >
      {children}
    </Button>
  );
}

export default function AdminHouseholdPage() {
  const { userId } = useParams<{ userId: string }>();
  const {
    household,
    isLoading,
    error,
    updateAppliance,
    isUpdatingAppliance,
    updateApplianceError,
    resetUpdateAppliance,
    removeAppliance,
    updateMonth,
    isUpdatingMonth,
    updateMonthError,
    resetUpdateMonth,
    deleteMonth,
  } = useAdminHousehold(userId);

  const [editingAppliance, setEditingAppliance] = useState<ApplianceResponse | null>(null);
  const [removeTarget, setRemoveTarget] = useState<ApplianceResponse | null>(null);
  const [editingMonth, setEditingMonth] = useState<MonthlyEnergyRecord | null>(null);
  const [deleteMonthTarget, setDeleteMonthTarget] = useState<MonthlyEnergyRecord | null>(null);

  if (error) {
    return <ErrorScreen title="Error loading this household" />;
  }

  if (isLoading || !household) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const { user } = household;
  // Removed appliances are hidden app-wide, so this lists the household's current ones
  const appliances = household.appliances;
  const months = [...household.monthly_energy].sort((a, b) => b.month.localeCompare(a.month));

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-3 border-b border-border/40 pb-6">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          User Accounts
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">
            {user.first_name} {user.last_name}
          </h1>
          <p className="text-sm text-muted-foreground break-all">
            {user.email} · {ROLE_LABELS[user.role]} ·{" "}
            {user.is_active ? "Active" : "Suspended"}
            {user.barangay_city ? ` · ${user.barangay_city}` : ""}
          </p>
          <p className="text-sm text-muted-foreground">
            Uses a rate of{" "}
            <span className="font-semibold text-foreground tabular-nums">
              {peso(household.electricity_rate_php_kwh)}/kWh
            </span>
          </p>
        </div>
      </div>

      <SectionCard
        title="Appliances"
        description="Corrections apply to this household only. Removing works like the household's own delete."
      >
        {appliances.length === 0 ? (
          <EmptyRow icon={Plug} text="This household hasn't added any appliances." />
        ) : (
          <ul className="divide-y divide-border/60">
            {appliances.map((appliance) => (
              <li
                key={appliance.id}
                className="flex flex-col sm:flex-row sm:items-center gap-2 px-5 py-3.5"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{appliance.name}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {appliance.category} · {appliance.wattage_watts} W ·{" "}
                    {appliance.daily_usage_hours} hrs/day · {appliance.monthly_kwh.toFixed(1)} kWh/mo
                  </p>
                </div>
                <div className="flex items-center gap-1 self-end sm:self-center">
                  <RowButton
                    label={`Correct ${appliance.name}`}
                    onClick={() => setEditingAppliance(appliance)}
                  >
                    <Pencil className="h-4 w-4" />
                  </RowButton>
                  <RowButton
                    label={`Remove ${appliance.name}`}
                    onClick={() => setRemoveTarget(appliance)}
                    danger
                  >
                    <Trash2 className="h-4 w-4" />
                  </RowButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Bill history"
        description="Monthly kWh and bill amounts the household recorded. The household and month of a record can't be changed."
      >
        {months.length === 0 ? (
          <EmptyRow icon={Receipt} text="No bills recorded yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground/70 bg-muted/30">
                  <th className="px-5 py-3 font-semibold">Month</th>
                  <th className="px-5 py-3 text-right font-semibold">kWh</th>
                  <th className="px-5 py-3 text-right font-semibold">Bill</th>
                  <th className="px-5 py-3 text-right font-semibold">Rate</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {months.map((record) => (
                  <tr key={record.month} className="hover:bg-muted/40">
                    <td className="px-5 py-3 font-semibold whitespace-nowrap">
                      {formatMonthWithYear(record.month)}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{record.kwh.toFixed(1)}</td>
                    <td className="px-5 py-3 text-right tabular-nums whitespace-nowrap">
                      {peso(record.cost_php)}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                      {record.rate_php_kwh ? `${peso(record.rate_php_kwh)}/kWh` : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <RowButton
                          label={`Correct ${record.month} bill`}
                          onClick={() => setEditingMonth(record)}
                        >
                          <Pencil className="h-4 w-4" />
                        </RowButton>
                        <RowButton
                          label={`Delete ${record.month} bill`}
                          onClick={() => setDeleteMonthTarget(record)}
                          danger
                        >
                          <Trash2 className="h-4 w-4" />
                        </RowButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <HouseholdApplianceDialog
        appliance={editingAppliance}
        onOpenChange={(open) => {
          if (!open) {
            setEditingAppliance(null);
            resetUpdateAppliance();
          }
        }}
        isSubmitting={isUpdatingAppliance}
        submitError={updateApplianceError}
        onSubmit={(applianceId, data) =>
          updateAppliance(
            { applianceId, data },
            { onSuccess: () => setEditingAppliance(null) },
          )
        }
      />

      <MonthlyEnergyDialog
        record={editingMonth}
        fallbackRate={household.electricity_rate_php_kwh}
        onOpenChange={(open) => {
          if (!open) {
            setEditingMonth(null);
            resetUpdateMonth();
          }
        }}
        isSubmitting={isUpdatingMonth}
        submitError={updateMonthError}
        onSubmit={(month, data) =>
          updateMonth({ month, data }, { onSuccess: () => setEditingMonth(null) })
        }
      />

      <ConfirmationDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove appliance"
        description={`"${removeTarget?.name ?? ""}" will be removed from this household's appliances and estimates, the same as if they deleted it. Its saving tips will be marked out of date.`}
        onConfirm={() => {
          if (removeTarget) removeAppliance(removeTarget.id);
          setRemoveTarget(null);
        }}
        confirmText="Remove"
      />

      <ConfirmationDialog
        open={deleteMonthTarget !== null}
        onOpenChange={(open) => !open && setDeleteMonthTarget(null)}
        title="Delete bill record"
        description={`The ${deleteMonthTarget ? formatMonthWithYear(deleteMonthTarget.month) : ""} record will be removed from this household's bill history and trend charts. This can't be undone.`}
        onConfirm={() => {
          if (deleteMonthTarget) deleteMonth(deleteMonthTarget.month);
          setDeleteMonthTarget(null);
        }}
        confirmText="Delete"
      />
    </div>
  );
}
