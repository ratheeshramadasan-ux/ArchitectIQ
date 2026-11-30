const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

async function inspect() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(2000);
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }
  const el = await page.$('text="Flow Studio"');
  console.log('Found element with text Flow Studio?', !!el);
  if (el) {
    const tagName = await el.evaluate(e => e.tagName);
    const parentTag = await el.evaluate(e => e.parentElement.tagName);
    console.log('Tag:', tagName, 'Parent tag:', parentTag);
  }
  await browser.close();
}
inspect().catch(console.error);
