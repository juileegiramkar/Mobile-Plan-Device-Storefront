export function DealBadge({ children, tone = "accent" }: { children: React.ReactNode; tone?: "accent" | "brand" }) {
  const styles = tone === "accent" ? "bg-accent-500 text-white" : "bg-brand-600 text-white";
  return (
    <span className={`inline-block max-w-full truncate rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${styles}`}>
      {children}
    </span>
  );
}
