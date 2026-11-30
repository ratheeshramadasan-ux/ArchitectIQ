const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }
  
  // Click Test button
  const testBtn = page.locator('button[title*="Test Activity / Flow Draft"], button:has-text("Test")').first();
  console.log('Clicking Test button...');
  await testBtn.click();
  await page.waitForTimeout(2000);

  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  console.log('Dock exists in DOM:', await dock.count());
  if (await dock.count() > 0) {
    console.log('Dock isVisible:', await dock.isVisible());
    console.log('Dock innerText:', (await dock.innerText()).replace(/\n+/g, ' '));
  } else {
    console.log('No dock found. Checking all elements with workbench:');
    const el = await page.locator('*[class*="workbench"], *[data-testid*="workbench"]').allInnerTexts();
    console.log('Matches:', el);
  }
  await browser.close();
})();
