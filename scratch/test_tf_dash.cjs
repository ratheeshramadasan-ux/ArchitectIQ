const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

async function testTradeFinanceDashboard() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(1500);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2000);
    }

    const wfBtn = await page.waitForSelector('text="Workspaces & Folders"');
    await wfBtn.click();
    await page.waitForTimeout(1500);

    // Expand Trade Finance
    const tfChevron = await page.$('text="Trade Finance"');
    if (tfChevron) {
      await tfChevron.click();
      await page.waitForTimeout(1500);
    }

    // Click master Dashboard tab
    const dashTab = await page.waitForSelector('[data-testid="master-tab-dashboard"]');
    await dashTab.click();
    await page.waitForTimeout(2000);

    const kpiTexts = await page.$$eval('.v47-kpi-card', cards => cards.map(c => c.innerText.replace(/\n/g, ' | ')));
    console.log('Trade Finance Dashboard KPIs:');
    console.log(kpiTexts);

    await page.screenshot({ path: 'scratch/trade_finance_dash_test.png', fullPage: false });
    console.log('Saved scratch/trade_finance_dash_test.png');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

testTradeFinanceDashboard();
