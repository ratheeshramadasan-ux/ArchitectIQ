const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  await artLocator.click();
  await page.waitForTimeout(2500);

  // Save
  const saveBtn = page.locator('button:has-text("Save")').first();
  await saveBtn.click();
  await page.waitForTimeout(2000);

  console.log('Before reload url:', page.url());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  console.log('After reload url:', page.url());

  await page.screenshot({ path: 'scratch/after_reload_debug.png', fullPage: true });

  const buttons = await page.locator('button').allInnerTexts();
  console.log('Buttons:', buttons.filter(b => b.trim()).slice(0, 30));

  const items = await page.locator('[data-testid]').evaluateAll(els => els.map(el => el.getAttribute('data-testid')));
  console.log('Data testids:', items);

  await browser.close();
})();
