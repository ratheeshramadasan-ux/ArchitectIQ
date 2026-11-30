const { chromium } = require('playwright');

async function testLogin() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as ratheesh.ramadasan@gmail.com...');
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.locator('input[type="password"]').fill('Sid6554*');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  console.log('URL after login:', page.url());
  await page.screenshot({ path: 'screenshots/ratheesh_landing.png' });

  const bodyText = await page.locator('body').innerText();
  console.log('Body text sample:\n', bodyText.slice(0, 500));

  await browser.close();
}

testLogin();
