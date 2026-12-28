import { expect, type Page } from "@playwright/test";

/** Fake details for the demo checkout. The tests run without a Stripe key, so no card is asked for. */
export const TEST_CUSTOMER = {
  fullName: "Test Customer",
  email: "test@example.com",
  line1: "100 Example St",
  city: "Springfield",
  state: "IL",
  zip: "62701",
};

/** On phones the filter panel sits behind a "Filters" toggle. */
export async function openFilters(page: Page, isMobile: boolean) {
  if (isMobile) await page.locator('label[for="show-filters"]').click();
}

export async function fillCheckout(page: Page, overrides: Partial<typeof TEST_CUSTOMER> = {}) {
  const customer = { ...TEST_CUSTOMER, ...overrides };
  await page.getByLabel("Full name", { exact: true }).fill(customer.fullName);
  await page.getByLabel("Email", { exact: true }).fill(customer.email);
  await page.getByLabel("Street address", { exact: true }).fill(customer.line1);
  await page.getByLabel("City", { exact: true }).fill(customer.city);
  await page.getByLabel("State", { exact: true }).selectOption(customer.state);
  await page.getByLabel("ZIP code", { exact: true }).fill(customer.zip);
}

/** An amount in the order summary, found by its label. */
export function summaryAmount(page: Page, label: "Due today" | "Monthly") {
  const summary = page.getByRole("region", { name: "Order summary" });
  return summary.locator("dl > div", { hasText: label }).getByRole("definition");
}

/** "1,255 of 1,255 phones" -> [1255, 1255] */
export async function resultCount(page: Page): Promise<[number, number]> {
  const text = page.getByText(/^[\d,]+ of [\d,]+ phones$/);
  await expect(text).toBeVisible();
  const [shown, total] = (await text.innerText()).match(/[\d,]+/g)!.map((n) => Number(n.replaceAll(",", "")));
  return [shown, total];
}
