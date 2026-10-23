import Link from "next/link";
import { AppLogo } from "@/shared/ui/AppLogo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border bg-card p-6 sm:p-8 text-center shadow-xs">
        <AppLogo size={44} />
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-primary">Page not found</p>
          <h1 className="text-2xl font-extrabold tracking-tight">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The link may be old or typed wrong. Use the buttons below to get
            back on track.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            Go to my dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 rounded-xl border text-sm font-semibold hover:bg-muted transition-colors"
          >
            Home page
          </Link>
        </div>
      </div>
    </main>
  );
}
