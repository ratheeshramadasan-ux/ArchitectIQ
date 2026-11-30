const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080/?studio=flow');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const collapsedStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip.isVisible()) {
    await collapsedStrip.click();
    await page.waitForTimeout(1000);
  }
  await page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first().click();
  await page.waitForTimeout(2500);

  // Click Run
  console.log('Clicking Run...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();

  let handled = 0;
  const startTime = Date.now();
  while (Date.now() - startTime < 15000) {
    const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
    if (await okBtn.isVisible()) {
      handled++;
      console.log(`Handled Message Box #${handled}`);
      await okBtn.click();
      await page.waitForTimeout(1000);
    } else {
      await page.waitForTimeout(400);
    }
    if (handled >= 2) break;
  }
  await page.waitForTimeout(2000);

  // Ensure Console & Logs is visible
  const consoleTab = page.locator('button:has-text("Console & Logs"), span:has-text("Console & Logs")').first();
  if (await consoleTab.isVisible()) {
    await consoleTab.click();
    await page.waitForTimeout(1000);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'target_var_03_execution_console_logs_700.png'), fullPage: true });
  console.log('Saved target_var_03_execution_console_logs_700.png');

  await browser.close();
})();
