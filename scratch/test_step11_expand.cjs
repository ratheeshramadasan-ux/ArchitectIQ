const { chromium } = require('playwright');

async function ensureWorkbenchOpen(page) {
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  if (!(await dock.isVisible())) {
    const collapsed = page.locator('[data-testid="collapsed-workbench-strip"]');
    if (await collapsed.isVisible()) {
      await collapsed.click();
    } else {
      await page.keyboard.press('Control+j');
    }
    await page.waitForTimeout(1000);
  }
  const varsTab = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTab.isVisible()) {
    await varsTab.click();
    await page.waitForTimeout(1000);
  }
}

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

  // Open Hello Message-Flow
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

  await ensureWorkbenchOpen(page);
  console.log('Variables badge step 1:', await page.locator('button:has-text("Variables (")').first().innerText());

  // Save
  const saveBtn = page.locator('button:has-text("Save")').first();
  await saveBtn.click();
  await page.waitForTimeout(2000);

  // Reload
  console.log('Reloading...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);

  const collapsedStrip2 = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip2.isVisible()) {
    await collapsedStrip2.click();
    await page.waitForTimeout(1500);
  }
  const artLocator2 = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator2.isVisible()) {
    await artLocator2.click();
    await page.waitForTimeout(2500);
  }

  await ensureWorkbenchOpen(page);
  const badgeAfterReload = await page.locator('button:has-text("Variables (")').first().innerText();
  console.log('Variables badge after reload:', badgeAfterReload);

  await browser.close();
})();
