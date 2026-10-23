"use client";

import { useEffect } from "react";
import "./globals.css";

// Last-resort screen when the root layout itself fails
export default function GlobalError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <main className="flex min-h-screen items-center justify-center p-4">
          <div
            role="alert"
            className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center"
          >
            <h1 className="text-xl font-bold">WattTipid couldn&apos;t load</h1>
            <p className="text-sm text-muted-foreground">
              Something went wrong on our side. Please try again in a moment.
            </p>
            <button
              type="button"
              onClick={reset}
              className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold cursor-pointer"
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
