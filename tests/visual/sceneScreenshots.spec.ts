import { expect, test } from "@playwright/test";

const SCENE_ANCHORS = [
  "scene-awakening",
  "scene-discovery",
  "scene-core",
  "scene-disturbance",
  "scene-convergence",
  "scene-stillness",
] as const;

test.describe("Six-Scene Visual Verification", () => {
  test("captures all six scenes after fonts settle at 1366x768", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    for (const id of SCENE_ANCHORS) {
      const section = page.locator(`#${id}`);
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);

      const screenshot = await page.screenshot({ fullPage: false });
      await testInfo.attach(id, {
        body: screenshot,
        contentType: "image/png",
      });
      await expect(section).toBeVisible();
    }
  });
});
