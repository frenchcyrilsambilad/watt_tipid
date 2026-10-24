"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  Flag,
  PartyPopper,
  Receipt,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { cn } from "@/lib/utils";
import { Bill, formatBillMonth, formatPeriod, peso } from "@/features/bills";
import { Challenge } from "../types";
import {
  CHALLENGE_DAYS,
  DEFAULT_GOAL,
  GOAL_OPTIONS,
  formatManilaDate,
  kwhText,
} from "../utils/challenge.utils";

const errorText = (error: unknown) => {
  const message = getAxiosErrorMessage(error);
  return typeof message === "string" ? message : null;
};

/* ---------- Start ---------- */

interface StartCardProps {
  baseline: Bill | null;
  hasBills: boolean;
  isStarting: boolean;
  startError: unknown;
  onStart: (goal: number, requestId: string) => void;
}

export function StartCard({ baseline, hasBills, isStarting, startError, onStart }: Readonly<StartCardProps>) {
  const [goal, setGoal] = useState<number>(DEFAULT_GOAL);
  // One ID per start attempt, so a double click can't start two challenges
  const [requestId] = useState(() => crypto.randomUUID());
  const days = baseline
    ? Math.round(
        (new Date(`${baseline.billing_period_end}T00:00:00`).getTime() -
          new Date(`${baseline.billing_period_start}T00:00:00`).getTime()) /
          86_400_000,
      ) + 1
    : 0;
  const perDay = baseline && days > 0 ? baseline.kwh / days : 0;
  const target = perDay * (1 - goal / 100);

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold">Start a 30-day challenge</h2>
          <p className="text-sm text-muted-foreground">
            Try to use less electricity for 30 days. When your next bill comes,
            we compare it with your last one to see how you did.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          {[
            ["1", "Pick a goal", "How much less electricity you want to use each day."],
            ["2", "Use less for 30 days", "Follow your Savings Tips. We count the days for you."],
            ["3", "Add your next bill", "Save it in My Bills and see your result here."],
          ].map(([n, title, text]) => (
            <li key={n} className="flex gap-3 rounded-xl bg-muted/50 p-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {n}
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ol>

        {!baseline ? (
          <div className="rounded-xl border border-dashed p-4 text-sm space-y-3">
            <p>
              {hasBills
                ? "Your latest bill's billing period hasn't ended yet. You can start once it has."
                : "First save your latest VECO bill. The challenge compares your next bill with it."}
            </p>
            {!hasBills && (
              <Link href="/bills">
                <Button className="rounded-xl gap-2">
                  Add my bill
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="rounded-xl border p-4 text-sm">
              <p className="font-semibold">
                Starting bill: {formatBillMonth(baseline.billing_month)}
              </p>
              <p className="text-muted-foreground">
                {kwhText(baseline.kwh)} over {days} days ={" "}
                <strong className="text-foreground">{perDay.toFixed(1)} kWh a day</strong>.
                The challenge always starts from your most recent bill.
              </p>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold mb-2">Your goal: use less each day</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {GOAL_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={goal === option}
                    onClick={() => setGoal(option)}
                    className={cn(
                      "rounded-xl border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
                      goal === option
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    {option}% less
                  </button>
                ))}
              </div>
              <p className="flex items-center gap-2 text-sm">
                <Target className="size-4 text-primary" />
                Aim for <strong>{target.toFixed(1)} kWh a day</strong> or less
                (now {perDay.toFixed(1)}).
              </p>
            </fieldset>

            {errorText(startError) && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {errorText(startError)}
              </p>
            )}

            <Button
              type="button"
              onClick={() => onStart(goal, requestId)}
              disabled={isStarting}
              className="rounded-xl gap-2"
            >
              <Flag className="size-4" />
              {isStarting ? "Starting…" : "Start my 30-day challenge"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- In progress ---------- */

export function ProgressCard({
  challenge,
  onCancel,
  isCancelling,
}: Readonly<{ challenge: Challenge; onCancel: () => void; isCancelling: boolean }>) {
  const [confirming, setConfirming] = useState(false);
  const day = Math.min(challenge.days_elapsed + 1, CHALLENGE_DAYS);
  const percent = Math.min(100, Math.round((challenge.days_elapsed / CHALLENGE_DAYS) * 100));

  return (
    <Card className="rounded-2xl shadow-sm overflow-hidden py-0 gap-0">
      <div className="bg-linear-to-br from-[#1b5e20] via-[#1e6624] to-[#154d1a] p-6 sm:p-8 text-white">
        <p className="text-sm font-semibold text-emerald-200">Your 30-day challenge</p>
        <p className="text-4xl font-black tracking-tight mt-1">
          Day {day} of {CHALLENGE_DAYS}
        </p>
        <p className="text-sm text-emerald-50/90 mt-1">
          {challenge.days_remaining} {challenge.days_remaining === 1 ? "day" : "days"} to go ·
          ends {formatManilaDate(challenge.ends_at)}
        </p>
        <div
          role="progressbar"
          aria-label="Challenge progress"
          aria-valuemin={0}
          aria-valuemax={CHALLENGE_DAYS}
          aria-valuenow={challenge.days_elapsed}
          className="mt-4 h-3 rounded-full bg-white/15 overflow-hidden"
        >
          <div className="h-full rounded-full bg-[#00e087]" style={{ width: `${Math.max(percent, 2)}%` }} />
        </div>
      </div>
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Fact icon={Target} label="Goal" value={`${challenge.goal_reduction_percent}% less a day`} />
          <Fact icon={TrendingDown} label="Aim for" value={`${challenge.target_daily_kwh.toFixed(1)} kWh a day`} />
          <Fact icon={Receipt} label="Before" value={`${challenge.baseline.kwh_per_day.toFixed(1)} kWh a day`} />
        </div>
        <p className="text-sm text-muted-foreground">
          We don&apos;t read your meter. Your result comes from your next bill,
          so keep using less and save that bill in My Bills when it arrives.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/savings-tips">
            <Button className="rounded-xl gap-2">
              See how to use less
              <ArrowRight className="size-4" />
            </Button>
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirming(true)}
            disabled={isCancelling}
            className="rounded-xl"
          >
            Cancel challenge
          </Button>
        </div>
      </CardContent>
      <CancelDialog open={confirming} onOpenChange={setConfirming} onConfirm={onCancel} />
    </Card>
  );
}

/* ---------- Waiting for the next bill ---------- */

interface AwaitingBillCardProps {
  challenge: Challenge;
  candidates: Bill[];
  isCompleting: boolean;
  completeError: unknown;
  onComplete: (billId: string) => void;
  onCancel: () => void;
}

export function AwaitingBillCard({
  challenge,
  candidates,
  isCompleting,
  completeError,
  onComplete,
  onCancel,
}: Readonly<AwaitingBillCardProps>) {
  const [chosen, setChosen] = useState<string>("");
  const [confirming, setConfirming] = useState(false);
  const selected = chosen || candidates[0]?.id || "";
  const endDate = formatManilaDate(challenge.ends_at);

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="rounded-full bg-primary/10 p-2.5 text-primary">
            <CalendarCheck className="size-6" />
          </span>
          <div>
            <h2 className="text-xl font-bold">Your 30 days are done!</h2>
            <p className="text-sm text-muted-foreground">
              Now add your next VECO bill: the one whose billing period
              includes <strong className="text-foreground">{endDate}</strong>.
            </p>
          </div>
        </div>

        {candidates.length === 0 ? (
          <div className="rounded-xl border border-dashed p-4 text-sm space-y-3">
            <p>
              None of your saved bills covers {endDate} yet. When your next bill
              arrives, scan it or type it in, then come back here.
            </p>
            <Link href="/bills">
              <Button className="rounded-xl gap-2">
                Add my next bill
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold mb-2">Use this bill for your result</legend>
            {candidates.map((bill) => (
              <label
                key={bill.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm",
                  selected === bill.id && "border-primary bg-primary/5",
                )}
              >
                <input
                  type="radio"
                  name="follow-up-bill"
                  value={bill.id}
                  checked={selected === bill.id}
                  onChange={() => setChosen(bill.id)}
                  className="mt-1 accent-primary"
                />
                <span>
                  <span className="block font-semibold">
                    {formatBillMonth(bill.billing_month)} · {peso(bill.amount_due_php)}
                  </span>
                  <span className="text-muted-foreground">
                    {formatPeriod(bill.billing_period_start, bill.billing_period_end)} · {kwhText(bill.kwh)}
                  </span>
                </span>
              </label>
            ))}
            {errorText(completeError) && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {errorText(completeError)}
              </p>
            )}
            <Button
              type="button"
              onClick={() => selected && onComplete(selected)}
              disabled={!selected || isCompleting}
              className="rounded-xl gap-2 mt-2"
            >
              <PartyPopper className="size-4" />
              {isCompleting ? "Working it out…" : "See my result"}
            </Button>
          </fieldset>
        )}

        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="text-sm text-muted-foreground underline-offset-2 hover:underline cursor-pointer"
        >
          Cancel this challenge
        </button>
      </CardContent>
      <CancelDialog open={confirming} onOpenChange={setConfirming} onConfirm={onCancel} />
    </Card>
  );
}

/* ---------- Result ---------- */

export function ResultCard({ challenge }: Readonly<{ challenge: Challenge }>) {
  const r = challenge.result;
  if (!r || !challenge.follow_up) return null;
  const reduced = r.daily_reduction_percent > 0;
  const savedPesos = r.amount_saved_php > 0;

  return (
    <Card
      className={cn(
        "rounded-2xl shadow-sm border",
        r.goal_achieved ? "border-emerald-500/40" : "border-amber-500/40",
      )}
    >
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-muted-foreground">
            Challenge result · {formatBillMonth(challenge.baseline.period_end.slice(0, 7))} →{" "}
            {formatBillMonth(challenge.follow_up.period_end.slice(0, 7))}
          </p>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            {r.goal_achieved ? "Goal reached! 🎉" : "Goal not reached this time"}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            {reduced
              ? `You cut your daily use by ${r.daily_reduction_percent.toFixed(1)}%`
              : `Your daily use went up ${Math.abs(r.daily_reduction_percent).toFixed(1)}%`}{" "}
            (goal: {challenge.goal_reduction_percent}% less).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Fact
            icon={reduced ? TrendingDown : TrendingUp}
            label="Use per day"
            value={`${challenge.baseline.kwh_per_day.toFixed(1)} → ${challenge.follow_up.kwh_per_day.toFixed(1)} kWh`}
          />
          <Fact
            icon={Receipt}
            label={r.kwh_saved >= 0 ? "kWh saved on the bill" : "More kWh on the bill"}
            value={kwhText(r.kwh_saved)}
          />
          <Fact
            icon={Receipt}
            label={savedPesos ? "Saved on the bill" : "More on the bill"}
            value={peso(Math.abs(r.amount_saved_php))}
          />
        </div>

        <div className="rounded-xl bg-muted/50 p-4 text-sm space-y-1.5">
          <p>
            Over a normal 30 days, that&apos;s about{" "}
            <strong>
              {kwhText(r.normalized_30_day_kwh_saved)}{" "}
              {r.normalized_30_day_kwh_saved >= 0 ? "less" : "more"}
            </strong>{" "}
            and{" "}
            <strong>
              {peso(Math.abs(r.normalized_30_day_amount_saved_php))}{" "}
              {r.normalized_30_day_amount_saved_php >= 0 ? "less" : "more"}
            </strong>
            , because the two bills cover {challenge.baseline.days} and{" "}
            {challenge.follow_up.days} days.
          </p>
          <p>
            Using {r.usage_effect_php >= 0 ? "less" : "more"} electricity{" "}
            {r.usage_effect_php >= 0 ? "saved" : "added"} about{" "}
            <strong>{peso(Math.abs(r.usage_effect_php))}</strong>, and the
            price and other charges {r.rate_and_other_charges_effect_php >= 0 ? "saved" : "added"}{" "}
            about <strong>{peso(Math.abs(r.rate_and_other_charges_effect_php))}</strong>.
          </p>
          <p className="text-xs text-muted-foreground">{r.explanation}</p>
        </div>

        <Link href="/report" className="inline-flex text-sm font-semibold text-primary hover:underline">
          Compare these bills in your Savings Report
        </Link>
      </CardContent>
    </Card>
  );
}

/* ---------- Past challenges ---------- */

export function PastChallenges({ challenges }: Readonly<{ challenges: Challenge[] }>) {
  if (challenges.length === 0) return null;
  return (
    <section aria-labelledby="past-challenges" className="space-y-3">
      <h2 id="past-challenges" className="text-lg font-bold">Past challenges</h2>
      <ul className="divide-y rounded-2xl border bg-card">
        {challenges.map((c) => (
          <li key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <CalendarClock className="size-4 text-muted-foreground" />
              {formatManilaDate(c.started_at)} –{" "}
              {formatManilaDate(c.status === "cancelled" && c.finished_at ? c.finished_at : c.ends_at)}
            </span>
            <span
              className={cn(
                "self-start sm:self-auto rounded-full px-2.5 py-0.5 text-xs font-semibold",
                c.status === "cancelled" && "bg-muted text-muted-foreground",
                c.result?.goal_achieved && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                c.status === "completed" && !c.result?.goal_achieved && "bg-amber-500/15 text-amber-700 dark:text-amber-300",
              )}
            >
              {c.status === "cancelled"
                ? "Cancelled"
                : c.result?.goal_achieved
                  ? `Goal reached · ${c.result.daily_reduction_percent.toFixed(1)}% less a day`
                  : `Goal not reached · ${c.result ? `${c.result.daily_reduction_percent.toFixed(1)}%` : ""}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Shared ---------- */

function Fact({ icon: Icon, label, value }: Readonly<{ icon: typeof Target; label: string; value: string }>) {
  return (
    <div className="rounded-xl border p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </p>
      <p className="mt-1 font-bold">{value}</p>
    </div>
  );
}

function CancelDialog({
  open,
  onOpenChange,
  onConfirm,
}: Readonly<{ open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void }>) {
  return (
    <ConfirmationDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Cancel your challenge?"
      description="It will end now without a result. You can start a new one afterwards."
      confirmText="Cancel challenge"
      onConfirm={() => {
        onOpenChange(false);
        onConfirm();
      }}
    />
  );
}
