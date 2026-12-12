import { expect, test } from "@playwright/test";

test.describe("WebGL Fallback", () => {
  test("renders ExperienceFallback poster and keeps narrative DOM accessible when WebGL is unavailable", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const originalGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        contextId: string,
        ...args: unknown[]
      ) {
        if (
          contextId === "webgl" ||
          contextId === "webgl2" ||
          contextId === "experimental-webgl"
        ) {
          return null;
        }
        return originalGetContext.apply(this, [contextId, ...args] as never);
      };
    });

    await page.goto("/");

    await expect(page.locator(".experience-fallback")).toBeVisible();
    await expect(page.locator(".experience-fallback__image")).toHaveAttribute(
      "src",
      "/images/fallback/void-poster.webp",
    );
    await expect(page.locator("#scene-convergence")).toBeAttached();
  });
});
