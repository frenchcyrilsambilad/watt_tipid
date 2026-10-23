"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";

export default function ProtectedError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      title="This page ran into a problem"
      description="Your data is safe. Try again, or go back to your dashboard."
      onRetry={reset}
      homeHref="/dashboard"
    />
  );
}
