"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SavingTipResponse } from "../types/types";
import {
  calculateTipBreakdown,
  formatCurrency,
  formatHours,
  formatKwh,
} from "../utils/saving_tips.utils";

interface CalculationBreakdownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tip: SavingTipResponse;
}

export function CalculationBreakdownDialog({
  open,
  onOpenChange,
  tip,
}: Readonly<CalculationBreakdownDialogProps>) {
  const {
    wattage,
    quantity,
    currentHours,
    currentMonthlyKwh,
    reductionHours,
    newHours,
    newMonthlyKwh,
    monthlyKwhSaved,
    estimatedSavings,
    impliedRate,
  } = calculateTipBreakdown(tip);

  const steps = [
    {
      title: "What it uses now",
      body: (
        <>
          {quantity > 1
            ? `Your ${quantity} ${tip.appliance_name} units use ${wattage} W each for `
            : `Your ${tip.appliance_name} uses ${wattage} W for `}
          {formatHours(currentHours)} a day, which is about{" "}
          <strong>{formatKwh(currentMonthlyKwh)}</strong> a month.
        </>
      ),
    },
    {
      title: `Use it ${formatHours(reductionHours)} less`,
      body: (
        <>
          At {formatHours(newHours)} a day it would use about{" "}
          <strong>{formatKwh(newMonthlyKwh)}</strong> a month. That&apos;s{" "}
          <strong>{formatKwh(monthlyKwhSaved)} less</strong>.
        </>
      ),
    },
    {
      title: "Turn it into pesos",
      body: (
        <>
          {formatKwh(monthlyKwhSaved)} × ₱{impliedRate} per kWh ={" "}
          <strong className="text-emerald-700 dark:text-emerald-400">
            {formatCurrency(estimatedSavings)} a month
          </strong>
          .
        </>
      ),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl p-5 space-y-4 border border-border bg-card shadow-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            How we got {formatCurrency(estimatedSavings)}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            Three quick steps using your appliance details.
          </DialogDescription>
        </DialogHeader>

        <ol className="space-y-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white text-sm font-bold">
                {index + 1}
              </span>
              <div className="space-y-0.5 pt-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {step.title}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="text-xs text-muted-foreground rounded-xl bg-muted/60 px-3 py-2">
          This is an estimate. Your real bill also depends on your
          provider&apos;s rate each month.
        </p>

        <DialogFooter className="pt-1">
          <DialogClose
            render={
              <Button className="w-full font-medium rounded-xl cursor-pointer">
                Got it
              </Button>
            }
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
