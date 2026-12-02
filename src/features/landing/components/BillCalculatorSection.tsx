"use client";

import { FC, ReactElement, useId, useState } from "react";
import {
  AirVent,
  CookingPot,
  Fan,
  Monitor,
  Refrigerator,
  Shirt,
  Sparkles,
  Tv,
  WashingMachine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_ELECTRICITY_RATE } from "@/features/saving_tips/constants/constants";
import { SectionHeader } from "./SectionHeader";

/** Typical household wattages used only for this quick landing-page estimate */
const PRESETS = [
  { id: "aircon", label: "Aircon (1 HP)", watts: 900, hours: 8, icon: AirVent },
  { id: "ref", label: "Refrigerator", watts: 150, hours: 10, icon: Refrigerator },
  { id: "fan", label: "Electric fan", watts: 55, hours: 10, icon: Fan },
  { id: "tv", label: "LED TV", watts: 80, hours: 5, icon: Tv },
  { id: "pc", label: "Desktop PC", watts: 250, hours: 6, icon: Monitor },
  { id: "rice", label: "Rice cooker", watts: 500, hours: 1, icon: CookingPot },
  { id: "washer", label: "Washing machine", watts: 400, hours: 1, icon: WashingMachine },
  { id: "iron", label: "Flat iron", watts: 1000, hours: 1, icon: Shirt },
] as const;

const RATE = Number(DEFAULT_ELECTRICITY_RATE);
const DAYS = 30;

const peso = (value: number) =>
  `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface CalculatorSectionProps {
  onRegisterClick: () => void;
}

/** A playable estimate so visitors see what WattTipid does before signing up */
export const BillCalculatorSection: FC<CalculatorSectionProps> = ({
  onRegisterClick,
}): ReactElement => {
  const [presetId, setPresetId] = useState<(typeof PRESETS)[number]["id"]>("aircon");
  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[0];
  const [hours, setHours] = useState<number>(preset.hours);
  const [quantity, setQuantity] = useState(1);
  const hoursId = useId();
  const quantityId = useId();

  const choose = (id: (typeof PRESETS)[number]["id"]) => {
    const next = PRESETS.find((item) => item.id === id) ?? PRESETS[0];
    setPresetId(next.id);
    setHours(next.hours);
  };

  const kwh = (preset.watts * hours * quantity * DAYS) / 1000;
  const cost = kwh * RATE;
  const oneHourLess = hours > 1 ? (preset.watts * quantity * DAYS * RATE) / 1000 : 0;

  return (
    <section id="calculator" className="py-24 bg-primary/5 border-y border-muted scroll-mt-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          badge="Try it now"
          title="How much does your appliance really cost?"
          subtitle={`Pick an appliance and move the slider. This quick estimate uses the VECO residential rate of ₱${DEFAULT_ELECTRICITY_RATE} per kWh.`}
          align="center"
        />

        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] items-stretch">
          <div className="rounded-3xl border bg-card p-6 md:p-8 shadow-sm space-y-8">
            <fieldset>
              <legend className="text-sm font-semibold mb-3">Appliance</legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PRESETS.map((item) => {
                  const Icon = item.icon;
                  const selected = item.id === presetId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => choose(item.id)}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-medium transition-all cursor-pointer",
                        selected
                          ? "border-primary bg-primary/10 text-primary shadow-md shadow-primary/10 scale-[1.03]"
                          : "border-muted hover:border-primary/50 hover:bg-primary/5 text-foreground/80",
                      )}
                    >
                      <Icon className="h-6 w-6" aria-hidden />
                      <span className="text-center leading-tight">{item.label}</span>
                      <span className="text-xxxs text-muted-foreground">{item.watts} W</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor={hoursId} className="text-sm font-semibold">Hours used per day</label>
                <span className="text-2xl font-extrabold tabular-nums text-primary">{hours} h</span>
              </div>
              <input
                id={hoursId}
                type="range"
                min={1}
                max={24}
                step={1}
                value={hours}
                onChange={(event) => setHours(Number(event.target.value))}
                className="w-full accent-primary h-2 cursor-pointer"
              />
              <div className="flex justify-between text-xxxs text-muted-foreground">
                <span>1 h</span>
                <span>12 h</span>
                <span>24 h</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label htmlFor={quantityId} className="text-sm font-semibold">How many units?</label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 w-9 rounded-xl"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="One fewer unit"
                >
                  −
                </Button>
                <output id={quantityId} className="w-8 text-center text-lg font-bold tabular-nums">{quantity}</output>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 w-9 rounded-xl"
                  onClick={() => setQuantity((value) => Math.min(5, value + 1))}
                  aria-label="One more unit"
                >
                  +
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-primary text-primary-foreground p-6 md:p-8 shadow-xl shadow-primary/20 flex flex-col justify-between gap-6 relative overflow-hidden">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" aria-hidden />
            <div className="absolute -left-10 -bottom-20 h-48 w-48 rounded-full bg-white/5" aria-hidden />
            <div className="relative space-y-1" aria-live="polite">
              <p className="text-sm font-medium opacity-80">Estimated monthly cost</p>
              <p className="text-5xl md:text-6xl font-extrabold tracking-tight tabular-nums">{peso(cost)}</p>
              <p className="text-sm opacity-80 tabular-nums">
                {kwh.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh in {DAYS} days ·{" "}
                {peso(cost * 12)} a year
              </p>
            </div>

            {oneHourLess > 0 && (
              <div className="relative rounded-2xl bg-white/15 p-4 flex gap-3 items-start">
                <Sparkles className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                <p className="text-sm leading-relaxed">
                  Using it <strong>one hour less</strong> each day saves about{" "}
                  <strong className="tabular-nums">{peso(oneHourLess)}</strong> a month, or{" "}
                  <strong className="tabular-nums">{peso(oneHourLess * 12)}</strong> a year.
                </p>
              </div>
            )}

            <div className="relative space-y-3">
              <p className="text-sm opacity-90">
                WattTipid does this for every appliance at home, reads your bill, and suggests changes that fit
                your routine.
              </p>
              <Button
                type="button"
                onClick={onRegisterClick}
                variant="outline"
                className="w-full sm:w-auto rounded-2xl px-6 py-6 font-semibold border-none bg-background text-primary hover:bg-background/90 hover:text-primary"
              >
                Track my whole household free
              </Button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Wattages are typical values. Actual use depends on the model, its settings and the weather, and your
          bill includes other charges.
        </p>
      </div>
    </section>
  );
};
