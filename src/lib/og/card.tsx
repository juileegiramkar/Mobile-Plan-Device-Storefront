import type { ReactNode } from "react";

/** 1200×630 is the size LinkedIn, Slack, iMessage and X all crop well. */
export const OG_SIZE = { width: 1200, height: 630 };

const BRAND = "#4b33e0";
const BRAND_DARK = "#1f1470";

/**
 * Shared frame for link-preview images, rendered by next/og (Satori), which
 * supports a subset of CSS through inline styles only.
 */
export function OgCard({ eyebrow, title, footer, aside }: { eyebrow: string; title: string; footer: ReactNode; aside?: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 64,
        color: "white",
        background: `linear-gradient(135deg, ${BRAND} 0%, ${BRAND_DARK} 100%)`,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 700 }}>
          {/* The site logo (src/components/layout/logo.tsx), inverted for the dark background. */}
          <svg viewBox="0 0 32 32" width={48} height={48}>
            <rect width="32" height="32" rx="9" fill="#ffffff" />
            <path d="M16 6l2.6 6.4L25 15l-6.4 2.6L16 24l-2.6-6.4L7 15l6.4-2.6z" fill={BRAND} />
            <circle cx="24" cy="8" r="2.5" fill="#ff6b4a" />
          </svg>
          Aster Mobile
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 28, color: "#cbc3ff" }}>{eyebrow}</div>
          <div style={{ fontSize: title.length > 28 ? 64 : 76, fontWeight: 700, lineHeight: 1.05, maxWidth: aside ? 700 : 760 }}>
            {title}
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 26 }}>{footer}</div>
      </div>
      {aside}
    </div>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: "rgba(255,255,255,0.16)" }}>
      {children}
    </div>
  );
}

/** A simple phone outline in the device's first color, so no image file is needed. */
export function PhoneOutline({ color }: { color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", paddingLeft: 48 }}>
      <div
        style={{
          width: 250,
          height: 500,
          borderRadius: 44,
          background: color,
          border: "10px solid rgba(255,255,255,0.85)",
          boxShadow: "0 30px 60px rgba(0,0,0,0.35)",
          display: "flex",
          justifyContent: "center",
          paddingTop: 18,
        }}
      >
        <div style={{ width: 70, height: 14, borderRadius: 7, background: "rgba(0,0,0,0.35)" }} />
      </div>
    </div>
  );
}
