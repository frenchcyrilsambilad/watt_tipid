"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { HouseholdProfileForm } from "@/features/household/HouseholdProfileForm";
import { householdError, householdService } from "@/features/household/household";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function HouseholdPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const query = useQuery({
    queryKey: ["householdProfile", userId],
    queryFn: householdService.get,
    enabled: !!userId,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-8">
      <header className="space-y-2 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">My Household</h1>
        <p className="text-sm text-muted-foreground">Keep your home information in one place as you build your household energy profile.</p>
      </header>
      {query.isPending ? (
        <div role="status" aria-label="Loading household profile" className="space-y-4"><Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-96 rounded-2xl" /><span className="sr-only">Loading household profile...</span></div>
      ) : query.isError ? (
        <div role="alert" className="space-y-4 rounded-2xl border p-6"><p>{householdError(query.error)}</p><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></div>
      ) : query.data && userId ? (
        <HouseholdProfileForm key={userId} data={query.data} userId={userId} />
      ) : null}
    </div>
  );
}
