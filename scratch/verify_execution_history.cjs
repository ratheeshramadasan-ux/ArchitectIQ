const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function verifyHistory() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  console.log('1. Navigating to http://localhost:8080 ...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    console.log('Logging in...');
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Go to Flow Studio
  console.log('2. Navigating to Flow Studio...');
  const flowStudioBtn = page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  // Open Hello Message project if in project inventory view
  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    console.log('3. Opening Hello Message project...');
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  // Open Hello Message-Flow
  const flowTab = page.locator('text="Hello Message-Flow"').first();
  if (await flowTab.isVisible()) {
    console.log('4. Opening Hello Message-Flow tab...');
    await flowTab.click();
    await page.waitForTimeout(1500);
  }

  // Ensure bottom workbench is open
  const collapsedStrip = page.locator('[data-testid="collapsed-workbench-strip"]');
  if (await collapsedStrip.count() > 0 && await collapsedStrip.isVisible()) {
    console.log('5. Expanding bottom workbench...');
    await collapsedStrip.click();
    await page.waitForTimeout(600);
  }

  // Click the History tab
  console.log('6. Clicking History tab...');
  const historyTab = page.locator('[data-testid="workbench-tab-history"]');
  await historyTab.waitFor({ state: 'visible', timeout: 5000 });
  const tabText = await historyTab.innerText();
  console.log('History Tab label:', tabText);
  await historyTab.click();
  await page.waitForTimeout(600);

  // Maximize workbench to show full rich table
  const maxBtn = page.locator('[data-testid="workbench-maximize-btn"]');
  if (await maxBtn.count() > 0 && await maxBtn.isVisible()) {
    console.log('Maximizing workbench height...');
    await maxBtn.click();
    await page.waitForTimeout(600);
  }

  // Collapse palette with shortcut for wide workbench view
  await page.keyboard.press('Control+p');
  await page.waitForTimeout(500);

  // Verify KPI strip
  const totalRunsEl = page.locator('[data-testid="kpi-total-runs"]');
  console.log('Total Runs KPI:', await totalRunsEl.innerText());

  const successRateEl = page.locator('[data-testid="kpi-success-rate"]');
  console.log('Success Rate KPI:', await successRateEl.innerText());

  const lastExecutedByEl = page.locator('[data-testid="kpi-last-executed-by"]');
  console.log('Last Executed By KPI:', await lastExecutedByEl.innerText());

  // Capture Screenshot 1: Complete History Table View
  const screenshot1 = path.join(screenshotDir, 'aiq_v44_107_execution_history_table.png');
  await page.screenshot({ path: screenshot1 });
  console.log('Saved Screenshot 1 to:', screenshot1);

  // Click on the first row to expand accordion details
  const firstRow = page.locator('[data-testid^="history-row-"]').first();
  console.log('Expanding first row details...');
  await firstRow.click();
  await page.waitForTimeout(600);

  // Type in search box to test filter
  console.log('Testing search filter with "d2b0"...');
  const searchInput = page.locator('[data-testid="history-search-input"]');
  await searchInput.fill('d2b0');
  await page.waitForTimeout(600);

  // Capture Screenshot 2: Expanded Details + Filtered View
  const screenshot2 = path.join(screenshotDir, 'aiq_v44_108_execution_history_expanded_and_filtered.png');
  await page.screenshot({ path: screenshot2 });
  console.log('Saved Screenshot 2 to:', screenshot2);

  // Clear search filter
  await searchInput.fill('');
  await page.waitForTimeout(500);

  // Click "Inspect" button to load run into Execution tab
  const inspectBtn = page.locator('[data-testid^="history-inspect-btn-"]').first();
  console.log('Clicking Inspect button to jump to Execution tab...');
  await inspectBtn.click();
  await page.waitForTimeout(1000);

  // Capture Screenshot 3: Inspected Run in Execution Tab
  const screenshot3 = path.join(screenshotDir, 'aiq_v44_109_inspect_run_from_history.png');
  await page.screenshot({ path: screenshot3 });
  console.log('Saved Screenshot 3 to:', screenshot3);

  console.log('Verification completed successfully!');
  await browser.close();
}

verifyHistory().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
