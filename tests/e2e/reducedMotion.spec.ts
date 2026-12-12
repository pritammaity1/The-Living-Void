import { expect, test } from "@playwright/test";

test.describe("Reduced Motion Support", () => {
  test("preserves full narrative readability and navigation under prefers-reduced-motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page
      .locator(".loading-screen")
      .waitFor({ state: "hidden", timeout: 15000 })
      .catch(() => {});

    await expect(
      page.locator("#scene-awakening-heading"),
    ).toBeVisible();

    await page.locator("#scene-stillness").scrollIntoViewIfNeeded();
    await expect(page.locator("#scene-stillness")).toBeVisible();
  });
});
