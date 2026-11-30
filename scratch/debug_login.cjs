const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');

async function test() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/');
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 3000 }).catch(() => null);
  if (emailInput) {
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }
  await page.screenshot({ path: 'scratch/after_login.png' });
  const buttons = await page.$$eval('button', els => els.map(e => ({ text: e.textContent.trim(), class: e.className, title: e.title })));
  console.log('Buttons:', JSON.stringify(buttons, null, 2));
  const text = await page.textContent('body');
  console.log('Body snippet:', text.slice(0, 500));
  await browser.close();
}

test();
