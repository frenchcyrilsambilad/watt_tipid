import { Skeleton } from "@/components/ui/skeleton";

/** Generic page placeholder shown while a page's code or data loads */
export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="max-w-7xl mx-auto space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-4 w-80 max-w-full rounded-md" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
