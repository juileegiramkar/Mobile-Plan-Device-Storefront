import { expect, test } from "@playwright/test";

// CI starts the server with ADMIN_PASSWORD set; locally these run only if you do too.
const password = process.env.ADMIN_PASSWORD;

test.describe("admin", () => {
  test.skip(!password, "ADMIN_PASSWORD is not set");

  test("asks for credentials", async ({ request }) => {
    const response = await request.get("/admin");
    expect(response.status()).toBe(401);
    expect(response.headers()["www-authenticate"]).toContain("Basic");
  });

  test("shows experiment results, flags and promotions", async ({ browser }) => {
    const context = await browser.newContext({ httpCredentials: { username: "admin", password: password! } });
    const page = await context.newPage();
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Store admin" })).toBeVisible();
    await expect(page.getByTestId("experiment-results")).toBeVisible();
    await expect(page.locator('form[data-flag="promo-byop"]')).toBeVisible();
    await expect(page.getByRole("heading", { name: "Promotions" })).toBeVisible();
    await context.close();
  });
});
