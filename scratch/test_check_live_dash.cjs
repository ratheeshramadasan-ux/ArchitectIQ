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

  // Click the top nav tab Dashboard specifically
  await page.click('.v44-nav-tab:has-text("Dashboard"), [data-testid="master-tab-dashboard"]');
  await page.waitForTimeout(2000);

  // Click on Payments & Fund Transfers folder in the folder explorer
  const pft = await page.waitForSelector('text=Payments & Fund Transfers', { timeout: 5000 });
  if (pft) {
    await pft.click();
    await page.waitForTimeout(2000);
  }

  await page.screenshot({ path: path.resolve(__dirname, 'current_live_dashboard.png') });
  console.log('Saved scratch/current_live_dashboard.png');

  const kpis = await page.$$eval('.v47-kpi-card', cards => cards.map(c => c.innerText.replace(/\n+/g, ' ')));
  console.log('Live KPIs:', kpis);

  const chain = await page.$$eval('.v47-chain-step', steps => steps.map(s => s.innerText.replace(/\n+/g, ' ')));
  console.log('Live Chain:', chain);

  await browser.close();
})();
