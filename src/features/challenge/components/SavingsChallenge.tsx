"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { useBills } from "@/features/bills";
import { Button } from "@/components/ui/button";
import { usePlanAccess } from "@/features/subscriptions/hooks/usePlanAccess";
import { PlanAccessNotice } from "@/features/subscriptions/components/PlanAccess";
import { useChallenges } from "../hooks/useChallenges";
import { findBaselineBill, findFollowUpBills } from "../utils/challenge.utils";
import {
  AwaitingBillCard,
  PastChallenges,
  ProgressCard,
  ResultCard,
  StartCard,
} from "./ChallengeCards";

export function SavingsChallenge() {
  const {
    challenges,
    openChallenge,
    isLoading,
    error,
    startChallenge,
    isStarting,
    startError,
    completeChallenge,
    isCompleting,
    completeError,
    cancelChallenge,
    isCancelling,
  } = useChallenges();
  const { bills, isLoading: billsLoading, error: billsError } = useBills();
  const access = usePlanAccess();

  const header = (
    <div className="space-y-1 border-b border-border/40 pb-6">
      <h1 className="text-3xl font-extrabold tracking-tight">30-Day Savings Challenge</h1>
      <p className="text-sm text-muted-foreground">
        Set a goal, use less electricity for 30 days, then let your next bill show the result.
      </p>
    </div>
  );

  if (isLoading || billsLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading your challenge">
        {header}
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error || billsError) {
    return <ErrorScreen title="Couldn't load your challenge" homeHref="/dashboard" />;
  }

  const closed = challenges.filter((c) => c.status !== "active");
  const latestClosed = closed[0];

  return (
    <div className="space-y-6">
      {header}

      {openChallenge?.phase === "in_progress" && (
        <ProgressCard
          challenge={openChallenge}
          isCancelling={isCancelling}
          onCancel={() => cancelChallenge(openChallenge.id)}
        />
      )}

      {openChallenge?.phase === "awaiting_bill" && (
        <AwaitingBillCard
          challenge={openChallenge}
          candidates={findFollowUpBills(openChallenge, bills)}
          isCompleting={isCompleting}
          completeError={completeError}
          onComplete={(billId) => completeChallenge({ id: openChallenge.id, billId })}
          onCancel={() => cancelChallenge(openChallenge.id)}
        />
      )}

      {!openChallenge && (
        <>
          {latestClosed?.status === "completed" && <ResultCard challenge={latestClosed} />}
          {access.error ? (
            <Button type="button" variant="outline" onClick={() => access.refetch()}>Retry checking plan access</Button>
          ) : access.isLoading ? (
            <Skeleton className="h-24" role="status" aria-label="Checking plan access" />
          ) : access.allows("challenge") ? <StartCard
            // A fresh form (and request ID) after each challenge ends
            key={latestClosed?.id ?? "first"}
            baseline={findBaselineBill(bills)}
            hasBills={bills.length > 0}
            isStarting={isStarting}
            startError={startError}
            onStart={(goal, requestId) => {
              const baseline = findBaselineBill(bills);
              if (!baseline) return;
              startChallenge({
                baseline_bill_id: baseline.id,
                goal_reduction_percent: goal,
                request_id: requestId,
              });
            }}
          /> : (
            <PlanAccessNotice title="Start a new challenge" description="Set a 30-day goal and compare your next bill with your last one. Past challenges stay readable." feature="challenge" />
          )}
        </>
      )}

      <PastChallenges challenges={closed} />
    </div>
  );
}
