import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

const ADMIN_NAME = 'E2E Admin';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@localhost';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin';
const SETUP_PASSWORD = 'e2eTest1!';

setup('authenticate', async ({ page }) => {
  // 1. Check if setup is needed
  const setupRes = await page.request.get('/api/setup');
  const setupData = await setupRes.json() as { needsSetup: boolean };

  if (setupData.needsSetup) {
    // 2. Perform initial setup: create admin user via API
    const createRes = await page.request.post('/api/setup', {
      data: {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: SETUP_PASSWORD,
        siteName: 'QuillRail E2E',
      },
    });
    expect(createRes.ok()).toBeTruthy();
  }

  // 3. Log in via the login form
  await page.goto('/login');

  // AUTH_PROVIDER=admin-password uses ADMIN_EMAIL / ADMIN_PASSWORD env vars
  // for authorization, not the hashed DB password.
  await page.getByLabel('メールアドレス').fill(ADMIN_EMAIL);
  await page.getByLabel('パスワード').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'ログイン' }).click();

  // Wait for redirect to admin after successful login
  await page.waitForURL('**/admin/**', { timeout: 15000 });

  // 4. Save authentication state
  await page.context().storageState({ path: authFile });
});
