import { test, expect } from '@playwright/test';

const BREAKPOINTS = [
  { name: 'mobile', width: 360, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1024, height: 1366 },
  { name: 'desktop', width: 1440, height: 900 },
];

test.describe('ZARA CRM End-to-End & Responsive Verification', () => {
  test('logs in, navigates core modules, switches dark mode, and checks zero horizontal overflow across all 4 breakpoints', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign in to Zara CRM')).toBeVisible();

    await page.fill('input[type="email"]', 'owner@apexcloud.io');
    await page.fill('input[type="password"]', 'ZaraDemo!2026');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.getByText('Executive Command Dashboard')).toBeVisible();

    // Check dark mode toggle works
    const themeBtn = page.getByLabel('Toggle color mode');
    await themeBtn.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await themeBtn.click();

    // Check Command Center Ctrl+K opens
    await page.keyboard.press('Control+k');
    await expect(page.getByText('Zara Command Center & Global Search')).toBeVisible();
    await page.getByLabel('Close modal').click();

    // Check key pages load cleanly at every responsive breakpoint without horizontal overflow
    const routesToCheck = ['/dashboard', '/leads', '/customers', '/sales', '/finance', '/intelligence/friction-radar', '/ai'];
    for (const bp of BREAKPOINTS) {
      await page.setViewportSize({ width: bp.width, height: bp.height });
      for (const route of routesToCheck) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 2;
        });
        expect(hasOverflow, `Horizontal overflow detected on ${route} at ${bp.width}x${bp.height}`).toBe(false);
      }
    }
  });
});

