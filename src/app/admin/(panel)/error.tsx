"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";

export default function AdminError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      title="This admin page ran into a problem"
      description="No changes were lost. Try again, or go back to the overview."
      onRetry={reset}
      homeHref="/admin"
      homeLabel="Go to overview"
    />
  );
}
