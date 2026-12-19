import { expect, test } from "@playwright/test";
import { assignPlanLayout, PLAN_LAYOUTS } from "../src/lib/experiments/plan-layout";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

test.describe("plan layout A/B test", () => {
  test("gives a new visitor an id and a layout that sticks", async ({ page }) => {
    await page.goto("/plans");
    const layout = await page.locator("[data-layout]").getAttribute("data-layout");
    expect(PLAN_LAYOUTS).toContain(layout);

    const vid = (await page.context().cookies()).find((c) => c.name === "vid");
    expect(vid?.value).toMatch(UUID);
    expect(vid?.httpOnly).toBe(true);

    for (let i = 0; i < 2; i++) {
      await page.reload();
      await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", layout!);
    }
  });

  test("the visitor id decides the layout", async ({ context, page, baseURL }) => {
    // Find one visitor id per layout with the same hash the proxy uses.
    const ids = Array.from({ length: 50 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    for (const layout of PLAN_LAYOUTS) {
      const id = ids.find((candidate) => assignPlanLayout(candidate, "on") === layout)!;
      await context.clearCookies();
      await context.addCookies([{ name: "vid", value: id, url: baseURL! }]);
      await page.goto("/plans");
      await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", layout);
    }
  });

  test("QA can preview either layout", async ({ page }) => {
    await page.goto("/plans?variant=table");
    await expect(page.locator('[data-layout="table"]')).toBeVisible();
    await expect(page.getByRole("table", { name: "Plan comparison" })).toBeVisible();
    await page.goto("/plans?variant=cards");
    await expect(page.locator('[data-layout="cards"]')).toBeVisible();
  });

  test("layout pages are only reachable through /plans", async ({ page }) => {
    await page.goto("/plans/v/table");
    await expect(page).toHaveURL(/\/plans$/);
  });
});
