const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('Clicking Flow Studio sidebar link...');
  const flowLink = page.locator('text=Flow Studio').first();
  await flowLink.click();
  await page.waitForTimeout(2000);

  console.log('Current URL:', page.url());
  console.log('PAGE TEXT:\n', (await page.locator('body').innerText()).slice(0, 1000));
  await page.screenshot({ path: 'screenshots/debug_flow_page.png' });
  await browser.close();
})();
