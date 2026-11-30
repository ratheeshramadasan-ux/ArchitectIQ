const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2500);
  }
  
  await page.screenshot({ path: path.resolve(__dirname, 'current_live_check.png'), fullPage: false });
  console.log('Saved scratch/current_live_check.png');
  console.log('Page URL:', page.url());
  await browser.close();
})();
