import { test, expect } from "@playwright/test";

test.describe("Admin Dashboard", () => {
  test.use({ storageState: "playwright/.auth/user.json" });

  test("should show admin posts page", async ({ page }) => {
    await page.goto("/admin/posts");
    await expect(page).toHaveURL(/.*\/admin\/posts/);
    await expect(
      page.getByRole("heading", { name: /記事管理/i }),
    ).toBeVisible();
  });

  test("should display new post button", async ({ page }) => {
    await page.goto("/admin/posts");
    const newPostLink = page.getByRole("link", { name: /新規記事作成/i });
    await expect(newPostLink).toBeVisible();
  });

  test("should navigate to new post page", async ({ page }) => {
    await page.goto("/admin/posts");
    const newPostLink = page.getByRole("link", { name: /新規記事作成/i });
    await newPostLink.click();
    await expect(page).toHaveURL(/.*\/admin\/posts\/new/);
  });

  test("should create a new post", async ({ page }) => {
    await page.goto("/admin/posts/new");

    const uniqueTitle = `Test Post ${Date.now()}`;
    await page.getByLabel(/タイトル/i).fill(uniqueTitle);

    // TipTapEditor
    const editor = page.locator(".ProseMirror");
    await editor.click();
    await editor.pressSequentially("This is test content for E2E testing.");

    await page
      .getByRole("button", { name: /記事を作成/i })
      .click();

    // After successful creation, the page redirects to /admin/posts
    await expect(page).toHaveURL(/.*\/admin\/posts$/, { timeout: 15000 });
  });

  test("should show posts list with table", async ({ page }) => {
    await page.goto("/admin/posts");
    const table = page.locator("table");
    await expect(table).toBeVisible();
  });
});

test.describe("Admin Settings", () => {
  test.use({ storageState: "playwright/.auth/user.json" });

  test("should show settings page", async ({ page }) => {
    await page.goto("/admin/settings");
    await expect(
      page.getByRole("heading", { name: /サイト設定/i }),
    ).toBeVisible();
  });
});
