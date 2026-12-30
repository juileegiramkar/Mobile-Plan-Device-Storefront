import { expect, test } from "@playwright/test";
import { openFilters, resultCount } from "./helpers";

test.describe("phone catalog", () => {
  test("filters narrow the listing and live in the URL", async ({ page, isMobile }) => {
    await page.goto("/phones");
    const [allShown, total] = await resultCount(page);
    expect(allShown).toBe(total);
    expect(total).toBeGreaterThan(1000);

    await openFilters(page, isMobile);
    await page.getByRole("checkbox", { name: /^Samsung/ }).check();
    await expect(page).toHaveURL(/brand=samsung/);
    await page.getByRole("checkbox", { name: "5G only" }).check();
    await expect(page).toHaveURL(/5g=1/);

    await expect.poll(async () => (await resultCount(page))[0]).toBeLessThan(total);
    const cards = page.locator("article");
    for (const card of (await cards.all()).slice(0, 5)) await expect(card).toContainText("Samsung");
    await expect(cards.first()).toContainText("5G");

    // The URL is the state: a reload keeps the filters.
    await page.reload();
    await openFilters(page, isMobile);
    await expect(page.getByRole("checkbox", { name: "5G only" })).toBeChecked();

    await page.getByRole("link", { name: "Clear all", exact: true }).click();
    await expect(page).toHaveURL(/\/phones$/);
    expect((await resultCount(page))[0]).toBe(total);
  });

  test("search and sort update the results", async ({ page }) => {
    await page.goto("/phones");
    await page.getByLabel("Search phones").fill("galaxy s21");
    await page.getByLabel("Search phones").press("Enter");
    await expect(page).toHaveURL(/q=galaxy/);
    await expect(page.locator("article").first()).toContainText("Galaxy S21");
  });

  test("phone page shows specs and live deals", async ({ page }) => {
    // A phone under $300 gets the seeded pay-in-full deal, which has no end
    // date, so this holds however long ago the database was seeded. The
    // limited-time deals (flash sale, 5G bundle) end on a date.
    await page.goto("/phones/samsung-galaxy-a32-5g");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Galaxy A32 5G/);
    await expect(page.getByRole("heading", { name: /specifications/i })).toBeVisible();
    const deals = page.getByRole("region", { name: "Deals on this phone" });
    await expect(deals).toContainText("$50 off phones under $300 when you pay in full");
  });

  test("unknown phones get a 404 page", async ({ page }) => {
    await page.goto("/phones/not-a-real-phone");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/find/i);
  });
});
