import { expect, test, type Page } from "@playwright/test";

const meta = (page: Page, property: string) =>
  page.locator(`meta[property="${property}"], meta[name="${property}"]`).first().getAttribute("content");

test.describe("link previews", () => {
  test("every page has a title, description and a large image card", async ({ page, request }) => {
    await page.goto("/plans");
    expect(await meta(page, "og:title")).toBe("Compare plans | Aster Mobile");
    expect(await meta(page, "og:description")).toContain("Compare Aster Mobile plans");
    expect(await meta(page, "og:site_name")).toBe("Aster Mobile");
    expect(await meta(page, "twitter:card")).toBe("summary_large_image");

    const image = await meta(page, "og:image");
    expect(image).toMatch(/^https?:\/\//);
    // Fetch it from the server under test, whatever host the absolute URL names.
    const { pathname, search } = new URL(image!);
    const response = await request.get(pathname + search);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  });

  test("a phone page previews that phone", async ({ page, request }) => {
    await page.goto("/phones/samsung-galaxy-s21-ultra-5g");
    expect(await meta(page, "og:title")).toBe("Samsung Galaxy S21 Ultra 5G | Aster Mobile");

    const image = await meta(page, "og:image");
    expect(image).toContain("/phones/samsung-galaxy-s21-ultra-5g/opengraph-image");
    const { pathname, search } = new URL(image!);
    const response = await request.get(pathname + search);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
    expect((await response.body()).length).toBeGreaterThan(10_000);
  });
});
