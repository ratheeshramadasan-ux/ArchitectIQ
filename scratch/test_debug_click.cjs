const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  page.on('console', msg => console.log(`[PAGE LOG] ${msg.type()}: ${msg.text()}`));
  page.on('pageerror', err => console.log(`[PAGE ERROR]: ${err.message}`));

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

  // Click on "Hello Message-Flow" artifact
  console.log('Clicking on explorer item...');
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  await artLocator.click();
  await page.waitForTimeout(3000);

  // Check what notification or status message is displayed
  const statusMsg = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('*'))
      .filter(el => el.textContent && el.textContent.includes('Opened'))
      .map(el => el.textContent.trim().slice(0, 50));
  });
  console.log('Opened messages:', statusMsg);

  // Check tabs now
  const tabs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).length;
  });
  console.log('Canvas node count after click:', tabs);

  // Check variables in workbench
  await page.keyboard.press('Control+j');
  await page.waitForTimeout(1000);

  const varsTab = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTab.isVisible()) {
    await varsTab.click();
    await page.waitForTimeout(1000);
  }

  const varBadge = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NOT FOUND');
  console.log('Variable badge:', varBadge);

  await browser.close();
})();
