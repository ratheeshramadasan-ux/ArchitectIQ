const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== STARTING PLAYWRIGHT VERIFICATION: LIVE ACCESS-SCOPED DASHBOARD & PRODUCT THEME ===');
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
      await page.waitForTimeout(2000);
    }

    const wfBtn = await page.waitForSelector('button:has-text("Workspaces & Folders"), a:has-text("Workspaces & Folders"), div:has-text("Workspaces & Folders")', { timeout: 8000 });
    if (wfBtn) {
      await wfBtn.click();
      await page.waitForTimeout(1500);
    }

    // Step 1: Open Dashboard
    console.log('Step 1: Navigating to Dashboard Master Tab');
    await page.click('[data-testid="master-tab-dashboard"]');
    await page.waitForTimeout(1500);

    // Step 2: Select 'Payments & Fund Transfers' in Folder Explorer
    console.log('Step 2: Selecting "Payments & Fund Transfers" in Folder Explorer');
    const folderEl = await page.waitForSelector('text=Payments & Fund Transfers', { timeout: 8000 });
    await folderEl.click();
    await page.waitForTimeout(2000);

    // Verify Scope banner
    const scopeBanner = await page.textContent('.v47-scope-banner, .v47-filter-left');
    console.log(`  -> Active Scope: ${scopeBanner ? scopeBanner.replace(/\s+/g, ' ').trim() : 'Unknown'}`);

    // Verify KPI card texts and values
    const kpiCards = await page.$$('.v47-kpi-card');
    console.log(`  -> Rendered ${kpiCards.length} KPI cards for scoped folder`);
    for (const card of kpiCards) {
      const title = await card.$eval('.v47-kpi-title', el => el.innerText.trim()).catch(() => '');
      const val = await card.$eval('.v47-kpi-value', el => el.innerText.trim()).catch(() => '');
      const bottom = await card.$eval('.v47-kpi-bottom', el => el.innerText.trim()).catch(() => '');
      console.log(`     [KPI] ${title}: ${val} | Bottom: ${bottom}`);
    }

    // Take screenshot of Payments & Fund Transfers (scoped, 0 dummy data, canonical theme)
    const p1 = path.join(SCREENSHOT_DIR, 'aiq_live_folder_scoped_dashboard.png');
    await page.screenshot({ path: p1, fullPage: false });
    console.log(`  -> Saved screenshot: ${p1}`);

    // Step 3: Switch to Execution Analytics tab
    console.log('Step 3: Testing Execution Analytics Subnav');
    await page.click('button:has-text("Execution Analytics")');
    await page.waitForTimeout(1500);
    const p2 = path.join(SCREENSHOT_DIR, 'aiq_live_folder_execution_analytics.png');
    await page.screenshot({ path: p2, fullPage: false });
    console.log(`  -> Saved screenshot: ${p2}`);

    // Step 4: Switch to Runtime & Capacity
    console.log('Step 4: Testing Runtime & Capacity Subnav');
    await page.click('button:has-text("Runtime & Capacity")');
    await page.waitForTimeout(1500);
    const p3 = path.join(SCREENSHOT_DIR, 'aiq_live_folder_runtime_capacity.png');
    await page.screenshot({ path: p3, fullPage: false });
    console.log(`  -> Saved screenshot: ${p3}`);

    console.log('=== VERIFICATION COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Test failed:', err);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_test_failure.png') });
  } finally {
    await browser.close();
  }
}

run();
