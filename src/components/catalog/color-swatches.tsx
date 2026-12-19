import type { DeviceColor } from "@/db/schema";

export function ColorSwatches({ colors, max = 5 }: { colors: DeviceColor[]; max?: number }) {
  const shown = colors.slice(0, max);
  return (
    <div className="flex items-center gap-1" aria-label={`${colors.length} colors`}>
      {shown.map((c) => (
        <span
          key={c.name}
          title={c.name}
          className="size-3.5 rounded-full border border-black/15"
          style={{ backgroundColor: c.swatch }}
        />
      ))}
      {colors.length > max && <span className="text-xs text-muted">+{colors.length - max}</span>}
    </div>
  );
}
