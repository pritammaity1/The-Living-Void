import { expect, test } from "@playwright/test";

test.describe("Convergence Mode Selector", () => {
  test("switches active state across Organic, Energy, Fracture, and Spiral", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .locator(".loading-screen")
      .waitFor({ state: "hidden", timeout: 15000 })
      .catch(() => {});

    const convergence = page.locator("#scene-convergence");
    await convergence.scrollIntoViewIfNeeded();

    const modes = ["Energy", "Fracture", "Spiral", "Organic"] as const;
    for (const label of modes) {
      const button = convergence.getByRole("button", {
        name: new RegExp(`^${label}:`, "i"),
      });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(button).toHaveAttribute("data-active", "true");
    }
  });
});
