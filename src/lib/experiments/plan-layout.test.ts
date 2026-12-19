import { describe, expect, it } from "vitest";
import { assignPlanLayout, experimentMode } from "./plan-layout";

const visitors = Array.from({ length: 2000 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);

describe("assignPlanLayout", () => {
  it("is sticky for a visitor", () => {
    for (const id of visitors.slice(0, 50)) {
      expect(assignPlanLayout(id, "on")).toBe(assignPlanLayout(id, "on"));
    }
  });

  it("splits traffic roughly 50/50", () => {
    const table = visitors.filter((id) => assignPlanLayout(id, "on") === "table").length;
    expect(table / visitors.length).toBeGreaterThan(0.45);
    expect(table / visitors.length).toBeLessThan(0.55);
  });

  it("shows everyone the control when off, or one layout when shipped", () => {
    expect(visitors.slice(0, 20).every((id) => assignPlanLayout(id, "off") === "cards")).toBe(true);
    expect(visitors.slice(0, 20).every((id) => assignPlanLayout(id, "table") === "table")).toBe(true);
  });
});

describe("experimentMode", () => {
  it("reads the env setting", () => {
    expect(experimentMode(undefined)).toBe("on");
    expect(experimentMode("on")).toBe("on");
    expect(experimentMode("table")).toBe("table");
    expect(experimentMode("off")).toBe("off");
    expect(experimentMode("nonsense")).toBe("off");
  });
});
