"use client";

import { Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppLogo } from "@/shared/ui/AppLogo";

interface MaintenanceScreenProps {
  message: string;
  onSignOut: () => void;
}

/** Shown to households while an admin has maintenance mode on */
export function MaintenanceScreen({ message, onSignOut }: Readonly<MaintenanceScreenProps>) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 bg-muted/30 px-6 py-10 text-center">
      <AppLogo size={48} />
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
        <Wrench className="h-7 w-7" />
      </div>
      <div className="max-w-md space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight">We&apos;ll be right back</h1>
        <p className="text-sm text-muted-foreground whitespace-pre-line">{message}</p>
      </div>
      <div className="flex gap-3">
        <Button onClick={() => window.location.reload()} className="rounded-xl font-semibold">
          Try again
        </Button>
        <Button variant="outline" onClick={onSignOut} className="rounded-xl font-semibold">
          Sign out
        </Button>
      </div>
    </main>
  );
}
