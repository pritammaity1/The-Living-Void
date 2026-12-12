import { expect, test } from "@playwright/test";

test.describe("Accessibility & Keyboard Navigation", () => {
  test("exposes semantic landmarks, accessible controls, and keyboard focus", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("main", { name: /The Living Void interactive experience/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: /Experience scene navigation/i }),
    ).toBeVisible();

    const soundToggle = page.getByRole("button", { name: /Enable sound/i });
    await expect(soundToggle).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: /Skip to experience/i });
    await expect(skipLink).toBeFocused();
  });
});
