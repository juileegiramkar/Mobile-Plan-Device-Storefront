"use client";

import { useEffect } from "react";

/**
 * Logs that this visitor saw a variant. Runs after hydration so it never
 * delays rendering, and uses sendBeacon so it survives navigation. QA
 * previews (?variant=) are not counted.
 */
export function ExposureBeacon({ experiment, variant }: { experiment: string; variant: string }) {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("variant")) return;
    const body = JSON.stringify({ experiment, variant, event: "exposure" });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/events", blob)) {
      void fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
    }
  }, [experiment, variant]);
  return null;
}
