import { expect, test } from "@playwright/test";

test.describe("Full Six-Scene Experience", () => {
  test("renders all six narrative scenes and keeps at most one persistent canvas", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .locator(".loading-screen")
      .waitFor({ state: "hidden", timeout: 15000 })
      .catch(() => {});

    await expect(
      page.locator("#scene-awakening-heading"),
    ).toBeVisible();

    const expectedHeadings = [
      "THE FIELD IS LISTENING.",
      "A SYSTEM WITHOUT",
      "DISTURB THE BALANCE.",
      "FORM EMERGES FROM CHAOS.",
      "YOU WERE NEVER",
    ];

    for (const heading of expectedHeadings) {
      await expect(page.getByText(heading)).toBeAttached();
    }

    const persistentCanvasCount = await page
      .locator(".persistent-canvas canvas")
      .count();
    expect(persistentCanvasCount).toBeLessThanOrEqual(1);
  });
});
