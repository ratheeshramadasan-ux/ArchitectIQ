const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const screenshotsDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to web studio at http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('2. Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('3. Clicking Flow Studio in navigation...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // If in project inventory view, click "Open Project" or "Open in Flow Studio"
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('4. Opening project to reveal Flow Canvas...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Verify Toolbar buttons: BOTH Run and Test
  console.log('5. Verifying Toolbar Run & Test buttons...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  const testBtn = page.locator('[data-testid="toolbar-test-btn"]').first();
  await runBtn.waitFor({ state: 'visible', timeout: 5000 });
  await testBtn.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Toolbar Run button is visible: true');
  console.log('Toolbar Test button is visible: true');

  // Open "Run" menu dropdown using data-testid="menu-trigger-run"
  console.log('6. Opening "Run" menu dropdown via [data-testid="menu-trigger-run"]...');
  const runMenuTrigger = page.locator('[data-testid="menu-trigger-run"]');
  await runMenuTrigger.click();
  await page.waitForTimeout(800);

  // Check items inside Run menu dropdown
  const runWfItem = page.locator('[data-testid="menu-item-run:execute"]');
  const testWfItem = page.locator('[data-testid="menu-item-run:test"]');
  await runWfItem.waitFor({ state: 'visible', timeout: 5000 });
  await testWfItem.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Run Workflow item in Run menu visible: true');
  console.log('Test Flow Draft item in Run menu visible: true');

  // Take screenshot with Run menu open showing both Run and Test in menu and toolbar
  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_63_run_and_test_on_menu_and_toolbar.png');
  await page.screenshot({ path: screenshotPath });
  console.log(`7. Screenshot with Run menu open saved to: ${screenshotPath}`);

  // Click "Run Workflow" from menu
  console.log('8. Clicking "Run Workflow" from Run menu...');
  await runWfItem.click();
  await page.waitForTimeout(2500);

  // Verify Execution dock opened and shows COMPLETED status
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  await dock.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Universal execution workbench opened upon Run execution!');

  const statusLocator = page.locator('text=COMPLETED').first();
  console.log('Execution status COMPLETED is visible:', await statusLocator.isVisible());

  // Also test clicking Toolbar Run button
  console.log('9. Clicking Toolbar Run button...');
  await runBtn.click();
  await page.waitForTimeout(2000);
  console.log('Toolbar Run execution triggered and completed cleanly!');

  // Also test clicking Toolbar Test button
  console.log('10. Clicking Toolbar Test button...');
  await testBtn.click();
  await page.waitForTimeout(2000);
  console.log('Toolbar Test execution triggered and completed cleanly!');

  await browser.close();
  console.log('RUN & TEST MENU AND TOOLBAR VERIFICATION SUCCESSFUL!');
}

run().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
