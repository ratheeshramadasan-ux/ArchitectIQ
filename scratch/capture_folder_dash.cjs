const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(3000);
    }

    const wfBtn = await page.waitForSelector('text="Workspaces & Folders"');
    await wfBtn.click();
    await page.waitForTimeout(2000);

    // Select Payments & Fund Transfers
    const paymentsNode = await page.waitForSelector('text="Payments & Fund Transfers"');
    await paymentsNode.click();
    await page.waitForTimeout(2000);

    // Click master Dashboard tab
    const dashTab = await page.waitForSelector('[data-testid="master-tab-dashboard"]');
    await dashTab.click();
    await page.waitForTimeout(2500);

    const pFolderDash = path.join(SCREENSHOT_DIR, 'aiq_v44_01_remediated_folder_dashboard.png');
    await page.screenshot({ path: pFolderDash, fullPage: false });
    console.log(`  -> Saved remediated folder dashboard: ${pFolderDash}`);
  } catch (err) {
    console.error('Failed to capture folder dashboard:', err);
  } finally {
    await browser.close();
  }
}

run();
