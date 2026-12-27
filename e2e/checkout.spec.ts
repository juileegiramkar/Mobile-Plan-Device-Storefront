import { expect, test } from "@playwright/test";
import { fillCheckout, summaryAmount } from "./helpers";

test.describe("checkout", () => {
  test("buys a phone on a plan, from the listing to the order confirmation", async ({ page }) => {
    await page.goto("/phones?brand=google");
    await page.getByRole("link", { name: "Pixel 5", exact: true }).click();
    await expect(page).toHaveURL(/\/phones\/google-pixel-5$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Pixel 5");

    await page.getByRole("radio", { name: /Unlimited Plus/ }).check();
    await page.getByRole("button", { name: "Add to cart" }).click();

    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByTestId("cart-line")).toHaveCount(1);
    await expect(page.getByTestId("cart-count")).toHaveText("1");
    // 5G phone over $400 on Unlimited Plus: the holiday bundle and free activation apply.
    await expect(page.locator('[data-promo="holiday-5g-bundle"]')).toBeVisible();
    await expect(page.locator('[data-promo="online-activation"]')).toBeVisible();
    await expect(summaryAmount(page, "Due today")).toHaveText("$0");
    const monthly = (await summaryAmount(page, "Monthly").innerText()).trim();

    await page.getByRole("link", { name: "Continue to checkout" }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await fillCheckout(page);
    await page.getByLabel(/I understand this is a demo order/).check();
    await page.getByRole("button", { name: "Place order" }).click();

    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
    const confirmation = page.getByTestId("order-confirmation");
    await expect(confirmation).toContainText("Order confirmed");
    await expect(confirmation).toContainText("Pixel 5");
    await expect(confirmation).toContainText("Unlimited Plus");
    await expect(confirmation).toContainText(monthly);
    await expect(page.getByTestId("cart-count")).toHaveCount(0);
  });

  test("changing a line's plan reprices the cart on the server", async ({ page }) => {
    await page.goto("/phones/google-pixel-5");
    await page.getByRole("radio", { name: /Unlimited Plus/ }).check();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.locator('[data-promo="holiday-5g-bundle"]')).toBeVisible();
    const before = await summaryAmount(page, "Monthly").innerText();

    await page.getByTestId("cart-line").getByLabel("Plan").selectOption({ label: "Unlimited Starter ($55/mo)" });

    // The bundle needs Unlimited Plus or Premium, so it drops off.
    await expect(page.locator('[data-promo="holiday-5g-bundle"]')).toHaveCount(0);
    await expect(summaryAmount(page, "Monthly")).not.toHaveText(before);
    // The select keeps showing what was picked, and a phone can go without a plan.
    const planSelect = page.getByTestId("cart-line").getByLabel("Plan");
    await expect(planSelect.locator("option:checked")).toHaveText("Unlimited Starter ($55/mo)");
    await planSelect.selectOption({ label: "No plan (phone only)" });
    await expect(summaryAmount(page, "Monthly")).toHaveText(/^\$26\.25/);
  });

  test("choices stay when a phone does not fit in the cart", async ({ page }) => {
    const add = page.getByRole("button", { name: "Add to cart" });
    for (let line = 1; line <= 5; line++) {
      await page.goto("/phones/google-pixel-5");
      await add.click();
      await expect(page.getByTestId("cart-line")).toHaveCount(line);
    }
    await page.goto("/phones/google-pixel-5");
    await page.getByRole("radio", { name: /Pay in full/ }).check();
    await page.getByRole("radio", { name: /Unlimited Premium/ }).check();
    await add.click();

    await expect(page.getByText(/can hold up to/)).toBeVisible();
    await expect(page.getByRole("radio", { name: /Pay in full/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /Unlimited Premium/ })).toBeChecked();
  });

  test("bring your own phone gets the BYOP credit and costs nothing today", async ({ page }) => {
    await page.goto("/plans?variant=cards");
    const plan = page.locator("li", { has: page.getByRole("heading", { name: "Unlimited Plus" }) });
    await plan.getByRole("button", { name: "Bring your own phone" }).click();

    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByTestId("cart-line")).toContainText("Bring your own phone");
    await expect(page.locator('[data-promo="byop-credit"]')).toBeVisible();
    await expect(summaryAmount(page, "Due today")).toHaveText("$0");
  });

  test("shows field errors and keeps what was typed", async ({ page }) => {
    await page.goto("/plans?variant=cards");
    const plan = page.locator("li", { has: page.getByRole("heading", { name: "Essentials" }) });
    await plan.getByRole("button", { name: "Bring your own phone" }).click();
    await page.getByRole("link", { name: "Continue to checkout" }).click();

    await fillCheckout(page, { zip: "123" });
    await page.getByRole("button", { name: "Place order" }).click();

    // Focus moves to a summary of the problems, and each one links to its field.
    const problems = page.getByRole("group", { name: "There is a problem" });
    await expect(problems).toBeFocused();
    await expect(problems.getByRole("listitem")).toHaveText(["Enter a 5-digit ZIP code.", "Please accept the demo terms."]);
    const zip = page.getByLabel("ZIP code", { exact: true });
    await expect(zip).toHaveAccessibleDescription(/Enter a 5-digit ZIP code\./);
    await problems.getByRole("link", { name: "Enter a 5-digit ZIP code." }).click();
    await expect(zip).toBeFocused();
    await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("Test Customer");
    await expect(page.getByLabel("State", { exact: true })).toHaveValue("IL");
    await expect(page).toHaveURL(/\/checkout$/);
  });

  test("an empty cart cannot check out", async ({ page }) => {
    await page.goto("/checkout");
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Place order" })).toHaveCount(0);
  });
});
