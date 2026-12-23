import { expect, test } from "@playwright/test";

type SentReport = { id: string; name: string; value: number; path: string; device: string };

const report = { id: "e2e-check", name: "LCP", value: 1200, path: "/deals", device: "desktop" };

test.describe("real-user vitals", () => {
  test("the endpoint rejects malformed and cross-site reports", async ({ request }) => {
    expect((await request.post("/api/vitals", { data: { ...report, name: "FID" } })).status()).toBe(400);
    expect((await request.post("/api/vitals", { data: { ...report, value: -5 } })).status()).toBe(400);
    expect(
      (await request.post("/api/vitals", { data: "{not json", headers: { "content-type": "application/json" } })).status(),
    ).toBe(400);
    const crossSite = await request.post("/api/vitals", { data: report, headers: { "sec-fetch-site": "cross-site" } });
    expect(crossSite.status()).toBe(403);
  });

  test("automated browsers send nothing", async ({ page }) => {
    const beacons: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith("/api/vitals")) beacons.push(request.url());
    });
    await page.goto("/deals");
    await page.locator("h1").first().click();
    await page.goto("/phones");
    expect(beacons).toEqual([]);
  });

  test("a real browser reports its page load", async ({ page, isMobile }) => {
    // Look like a real visitor, and capture the beacons instead of storing them.
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
      const sent: unknown[] = [];
      Object.assign(window, { __vitals: sent });
      const original = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = (url, data) => {
        if (!String(url).endsWith("/api/vitals")) return original(url, data);
        void (data as Blob).text().then((text) => sent.push(JSON.parse(text)));
        return true;
      };
    });
    const sent = () => page.evaluate(() => (window as unknown as { __vitals: SentReport[] }).__vitals);
    const names = async () => (await sent()).map((r) => r.name).sort();

    await page.goto("/deals");
    await expect.poll(names).toEqual(expect.arrayContaining(["FCP", "TTFB"]));

    // The first input finalises LCP; hiding the page flushes CLS.
    await page.locator("h1").first().click();
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(names).toEqual(expect.arrayContaining(["CLS", "FCP", "LCP", "TTFB"]));

    for (const r of await sent()) {
      expect(r.path).toBe("/deals");
      expect(r.device).toBe(isMobile ? "mobile" : "desktop");
      expect(r.value).toBeGreaterThanOrEqual(0);
      expect(r.id).toMatch(/^v\d+-/);
    }
  });
});
