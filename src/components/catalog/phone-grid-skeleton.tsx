export function PhoneGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul
      aria-label="Loading phones"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="rounded-2xl border border-line p-4">
          <div className="aspect-[4/5] animate-pulse rounded-xl bg-surface" />
          <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-surface" />
          <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-surface" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-surface" />
        </li>
      ))}
    </ul>
  );
}
