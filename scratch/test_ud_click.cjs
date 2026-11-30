const { chromium } = require('playwright');

async function testClick() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('Clicking Universal Designer in sidebar...');
  await page.locator('button:has-text("Universal Designer"), a:has-text("Universal Designer")').first().click();
  await page.waitForTimeout(2500);

  console.log('URL after Universal Designer click:', page.url());
  await page.screenshot({ path: 'screenshots/debug_ud_landing.png' });

  const bodyText = await page.locator('body').innerText();
  console.log('Body text sample:\n', bodyText.slice(0, 600));

  await browser.close();
}

testClick();
