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

  // Writes to the database, so it only runs where the admin is on (the CI database), never on a preview.
  test("shows stored real-user vitals by route", async ({ browser, request }) => {
    const sent = await request.post("/api/vitals", {
      headers: { "user-agent": "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36" },
      data: { id: `e2e-${crypto.randomUUID()}`, name: "LCP", value: 1800, path: "/deals", device: "mobile" },
    });
    expect(sent.status()).toBe(204);

    const context = await browser.newContext({ httpCredentials: { username: "admin", password: password! } });
    const page = await context.newPage();
    await page.goto("/admin");
    const row = page.getByTestId("vitals-results").locator('tr[data-route="/deals"]');
    await expect(row).toBeVisible();
    await expect(row.getByText("1.80 s")).toBeVisible();
    await context.close();
  });
});
