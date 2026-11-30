const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('response', resp => {
    if (resp.url().includes('/designer/artifacts')) {
      console.log('HTTP RESP:', resp.status(), resp.url());
    }
  });

  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const collapsedStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  console.log('collapsedStrip visible:', await collapsedStrip.isVisible());
  if (await collapsedStrip.isVisible()) {
    await collapsedStrip.click();
    await page.waitForTimeout(1500);
  }
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  console.log('artLocator visible:', await artLocator.isVisible());
  if (await artLocator.isVisible()) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  // Check tabs
  const tabNames = await page.locator('[data-testid*="designer-tab"]').allInnerTexts();
  console.log('Open tabs:', tabNames);

  // Check bottom dock
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  console.log('dock visible:', await dock.isVisible());
  if (!await dock.isVisible()) {
    const collapsedWorkbench = page.locator('[data-testid="collapsed-workbench-strip"]');
    console.log('collapsedWorkbench visible:', await collapsedWorkbench.isVisible());
    if (await collapsedWorkbench.isVisible()) {
      await collapsedWorkbench.click();
      await page.waitForTimeout(1000);
    }
  }

  const varBadge = await page.locator('button:has-text("Variables (")').first().innerText();
  console.log('PORT 8080 Variables badge:', varBadge);

  await browser.close();
})();
