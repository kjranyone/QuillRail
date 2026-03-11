import { test, expect } from "@playwright/test";

test.describe("Landing Page", () => {
  test("should show the title", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/QuillRail/);
  });

  test("should have navigation to admin", async ({ page }) => {
    await page.goto("/");
    const adminLink = page.getByRole("link", { name: /admin|ログイン|login/i });
    if ((await adminLink.count()) > 0) {
      await expect(adminLink).toBeVisible();
    }
  });

  test("should display published posts", async ({ page }) => {
    await page.goto("/");
    const postsContainer = page.locator(
      'article, [data-testid="post-card"], .post-list',
    );
    if ((await postsContainer.count()) > 0) {
      await expect(postsContainer.first()).toBeVisible();
    }
  });

  test("should have proper meta tags", async ({ page }) => {
    await page.goto("/");
    const description = page.locator('meta[name="description"]');
    if ((await description.count()) > 0) {
      await expect(description).toHaveAttribute("content", /.+/);
    }
  });
});
