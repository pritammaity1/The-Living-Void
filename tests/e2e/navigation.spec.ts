import { expect, test } from "@playwright/test";

test.describe("Scene Navigation", () => {
  test("navigates across scene progress links and restarts cleanly", async ({
    page,
  }) => {
    await page.goto("/");

    const convergenceLink = page.getByRole("link", {
      name: /Go to scene 5: Convergence/i,
    });
    await convergenceLink.click();

    await expect(page.locator("#scene-convergence")).toBeInViewport();

    const restartBtn = page.getByRole("button", {
      name: /RE-ENTER THE EXPERIENCE/i,
    });
    await restartBtn.scrollIntoViewIfNeeded();
    await restartBtn.click();

    await expect
      .poll(async () => page.evaluate(() => window.scrollY))
      .toBeLessThan(150);
  });
});
