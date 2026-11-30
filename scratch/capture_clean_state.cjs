const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), button:has-text("Universal Designer")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  // Close any open tabs so we are in folder inventory view
  const closeTabBtns = page.locator('div[style*="border-top"] button[title="Close tab"]');
  const count = await closeTabBtns.count();
  for (let i = count - 1; i >= 0; i--) {
    try { await closeTabBtns.nth(i).click(); await page.waitForTimeout(300); } catch {}
  }
  const folderTab = page.locator('[data-testid="tab-folder-projects"]');
  if (await folderTab.isVisible()) {
    await folderTab.click();
    await page.waitForTimeout(800);
  }

  const screenshotPath = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots/aiq_v44_71_trade_reconciliation_purged_data_integrity_restored.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Saved screenshot:', screenshotPath);
  await browser.close();
})();
