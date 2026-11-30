const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:5173/?studio=flow', { waitUntil: 'networkidle' });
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
    await page.waitForTimeout(1500);
  }
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible()) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  // Click Set Variable
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click({ force: true });
  await page.waitForTimeout(1000);

  const funcBtn = page.locator('[data-testid="btn-insert-function"]').first();
  console.log('Function button visible:', await funcBtn.isVisible());
  if (await funcBtn.isVisible()) {
    await funcBtn.click();
    await page.waitForTimeout(1000);
    console.log('Expression modal visible:', await page.locator('[role="dialog"]').isVisible());
    const modalText = await page.locator('[role="dialog"]').innerText();
    console.log('Modal text snippet:\n', modalText.slice(0, 300));
  }

  await browser.close();
})();
