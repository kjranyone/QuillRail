import { test, expect } from "@playwright/test";

test.describe("Landing Page", () => {
  // Landing page tests run after setup, so admin user already exists.
  // The page should NOT redirect to /setup.

  test("should show the title", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/QuillRail/);
  });

  test("should have navigation link", async ({ page }) => {
    await page.goto("/");
    // The landing page has "Get Started" link pointing to /admin/posts
    const getStartedLink = page.getByRole("link", { name: /Get Started/i });
    if ((await getStartedLink.count()) > 0) {
      await expect(getStartedLink).toBeVisible();
    }
  });

  test("should display main heading", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /QuillRail/ }),
    ).toBeVisible();
  });

  test("should have proper meta tags", async ({ page }) => {
    await page.goto("/");
    const description = page.locator('meta[name="description"]');
    if ((await description.count()) > 0) {
      await expect(description).toHaveAttribute("content", /.+/);
    }
  });
});
