import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup('authenticate', async ({ page }) => {
  // In development/test environment, we create an empty auth state.
  // Real OAuth authentication (GitHub) cannot be automated in E2E tests,
  // so we save a default (unauthenticated) storage state.
  // Admin pages that require auth will redirect or show appropriate UI.

  await page.goto('/');
  await page.context().storageState({ path: authFile });
});
