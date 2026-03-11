import { test, expect } from "@playwright/test";

test.describe("Admin Dashboard", () => {
  test.use({ storageState: "playwright/.auth/user.json" });

  test("should show admin posts page", async ({ page }) => {
    await page.goto("/admin/posts");
    await expect(page).toHaveURL(/.*\/admin\/posts/);
    await expect(
      page.getByRole("heading", { name: /投稿|Posts/i }),
    ).toBeVisible();
  });

  test("should display new post button", async ({ page }) => {
    await page.goto("/admin/posts");
    const newPostLink = page.getByRole("link", { name: /新規作成|New|Add/i });
    await expect(newPostLink).toBeVisible();
  });

  test("should navigate to new post page", async ({ page }) => {
    await page.goto("/admin/posts");
    const newPostLink = page.getByRole("link", { name: /新規作成|New|Add/i });
    await newPostLink.click();
    await expect(page).toHaveURL(/.*\/admin\/posts\/new/);
  });

  test("should create a new post", async ({ page }) => {
    await page.goto("/admin/posts/new");

    const uniqueTitle = `Test Post ${Date.now()}`;
    await page.getByPlaceholder(/タイトル|Title/i).fill(uniqueTitle);

    const editor = page.locator(".ProseMirror");
    await editor.click();
    await editor.fill("This is test content for E2E testing.");

    await page
      .getByRole("button", { name: /保存|公開|Publish|Save/i })
      .first()
      .click();

    await expect(page.getByText(/保存しました|成功|Success/i)).toBeVisible({
      timeout: 10000,
    });
  });

  test("should show posts list after creation", async ({ page }) => {
    await page.goto("/admin/posts");
    const tableOrList = page.locator('table, [role="list"]');
    await expect(tableOrList).toBeVisible();
  });
});

test.describe("Admin Settings", () => {
  test.use({ storageState: "playwright/.auth/user.json" });

  test("should show settings page", async ({ page }) => {
    await page.goto("/admin/settings");
    await expect(
      page.getByRole("heading", { name: /設定|Settings/i }),
    ).toBeVisible();
  });
});
