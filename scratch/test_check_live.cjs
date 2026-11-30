const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(2000);
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }
  const wfBtn = await page.waitForSelector('button:has-text("Workspaces & Folders"), div:has-text("Workspaces & Folders")', { timeout: 8000 });
  if (wfBtn) {
    await wfBtn.click();
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ path: path.resolve(__dirname, 'current_live_check.png') });
  console.log('Saved scratch/current_live_check.png');
  await browser.close();
})();
