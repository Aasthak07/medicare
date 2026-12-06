export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded bg-[#E9E4DA] ${className}`}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded border border-border bg-surface p-5">
      <Skeleton className="h-3.5 w-28" />
      <Skeleton className="mt-3 h-8 w-36" />
      <Skeleton className="mt-3 h-3.5 w-48" />
    </div>
  );
}
