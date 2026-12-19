export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7">
        <rect width="32" height="32" rx="9" fill="#4b33e0" />
        <path
          d="M16 6l2.6 6.4L25 15l-6.4 2.6L16 24l-2.6-6.4L7 15l6.4-2.6z"
          fill="#ffffff"
        />
        <circle cx="24" cy="8" r="2.5" fill="#ff6b4a" />
      </svg>
      <span>
        Aster<span className="text-brand-600"> Mobile</span>
      </span>
    </span>
  );
}
