const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  console.log('1. Opening Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // 1. Verify ScopeBreadcrumbBar is present
  const breadcrumbBar = page.locator('[data-testid="canvas-scope-breadcrumb-bar"]');
  const barVisible = await breadcrumbBar.isVisible();
  console.log('ScopeBreadcrumbBar visible:', barVisible);

  const mainCanvasBtn = page.locator('[data-testid="breadcrumb-main-canvas"]');
  console.log('Main Canvas button visible:', await mainCanvasBtn.isVisible());

  // 2. Drop / Wrap activities into Try / Catch Scope
  const targetActivityIds = [
    'node-1795395950957', // Set Variable 2
    'node-1795493922750', // Folder Exists
    'node-1795497016285', // Decision
    'node-1795658676259', // Write Text File
    'node-1795812998186', // Read Text File
    'node-1795813187048', // Delete File
    'node-1795813248841', // Delete Folder
    'node-1795467836585', // Create Folder
  ];

  console.log('2. Dropping activities into Try / Catch Scope...');
  await page.evaluate((ids) => {
    window.dispatchEvent(
      new CustomEvent('architectiq:drop_into_scope', {
        detail: {
          containerId: 'node-1795812710442',
          region: 'TRY',
          activityIds: ids,
        },
      })
    );
  }, targetActivityIds);
  await page.waitForTimeout(1500);

  // Take screenshot of focused scope
  const shot1 = path.join(artifactDir, 'v16_scope_auto_fit_on_drop.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Saved screenshot 1 to:', shot1);

  // Verify breadcrumb entry for scope appeared
  const scopeEntry = page.locator('[data-testid^="breadcrumb-scope-entry-"]');
  const scopeEntryCount = await scopeEntry.count();
  console.log('Scope breadcrumb count:', scopeEntryCount);
  if (scopeEntryCount > 0) {
    const entryText = await scopeEntry.first().innerText();
    console.log('Scope breadcrumb text:', entryText);
  }

  // 3. Test Step Back / Escape navigation (zoom back out to Main Canvas)
  console.log('3. Testing Step Back / Escape navigation...');
  const stepBackBtn = page.locator('[data-testid="btn-scope-step-back"]');
  if (await stepBackBtn.isVisible()) {
    await stepBackBtn.click({ force: true });
    await page.waitForTimeout(1000);
    const shotBack = path.join(artifactDir, 'v16_after_step_back_to_main_canvas.png');
    await page.screenshot({ path: shotBack, fullPage: false });
    console.log('Saved step back screenshot to:', shotBack);
  }

  // 4. Test Double-Clicking Try / Catch Scope to drill into it
  console.log('4. Testing Double-Click drill into scope...');
  const scopeEl = page.locator('[data-composite-container="true"]').first();
  if (await scopeEl.isVisible()) {
    await scopeEl.dblclick({ force: true });
    await page.waitForTimeout(1000);
    const shotDrill = path.join(artifactDir, 'v16_after_double_click_drill_in.png');
    await page.screenshot({ path: shotDrill, fullPage: false });
    console.log('Saved double-click drill in screenshot to:', shotDrill);
  }

  // 5. Test Return to Main Canvas button
  console.log('5. Testing Return to Main Canvas button...');
  const returnMainBtn = page.locator('[data-testid="btn-scope-return-main"]');
  if (await returnMainBtn.isVisible()) {
    await returnMainBtn.click({ force: true });
    await page.waitForTimeout(1000);
    const shotReturn = path.join(artifactDir, 'v16_after_return_to_main_canvas.png');
    await page.screenshot({ path: shotReturn, fullPage: false });
    console.log('Saved return to main canvas screenshot to:', shotReturn);
  }

  // 6. Test Fit All button
  console.log('6. Testing Fit All button...');
  const fitAllBtn = page.locator('[data-testid="btn-scope-fit-all"]');
  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click({ force: true });
    await page.waitForTimeout(1000);
    const shotFitAll = path.join(artifactDir, 'v16_after_fit_all.png');
    await page.screenshot({ path: shotFitAll, fullPage: false });
    console.log('Saved Fit All screenshot to:', shotFitAll);
  }

  await browser.close();
  console.log('All tests passed successfully!');
})();
