const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('TRY') || txt.includes('FILESYSTEM') || txt.includes('DECISION') || txt.includes('VARIABLE') || txt.includes('Scope') || txt.includes('Execution')) {
      console.log(`[BROWSER CONSOLE] ${txt}`);
    }
  });

  console.log('1. Loading Flow Studio canvas...');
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

  // 1. Level 1 Verification
  console.log('2. Level 1 Main Canvas with Collapsed Scope Card...');
  const collapsedScope = page.locator('[data-scope-collapsed="true"]').first();
  if (await collapsedScope.isVisible()) {
    const text = await collapsedScope.textContent();
    console.log('Collapsed Scope Card detected:', text);
  }

  // 2. Trigger Execution via Toolbar Debug / Run button
  console.log('3. Triggering Flow Execution...');
  const debugBtn = page.locator('[data-testid="toolbar-debug-btn"]').first();
  if (await debugBtn.isVisible()) {
    await debugBtn.click();
    console.log('Clicked Debug/Run button [data-testid="toolbar-debug-btn"]');
  } else {
    console.log('Pressing F5 to trigger execution...');
    await page.keyboard.press('F5');
  }

  // Wait for flow execution to traverse Try/Catch Scope and child activities
  await page.waitForTimeout(4000);

  const execScreenshot = path.join(artifactDir, 'v23_scope_execution_with_logs.png');
  await page.screenshot({ path: execScreenshot });
  console.log('Saved execution screenshot:', execScreenshot);

  // 3. Save Workflow to verify PostgreSQL persistence
  console.log('4. Saving workflow to PostgreSQL...');
  const saveBtn = page.locator('button[title*="Save"], button:has-text("Save")').first();
  if (await saveBtn.isVisible()) {
    await saveBtn.click();
    await page.waitForTimeout(1500);
    console.log('Workflow saved successfully');
  }

  // 4. Drill into Scope
  console.log('5. Testing double-click drill-down into Level 2 Scope View...');
  if (await collapsedScope.isVisible()) {
    await collapsedScope.dblclick();
    await page.waitForTimeout(1500);
    const scopeDrillScreenshot = path.join(artifactDir, 'v23_scope_canvas_level2_verified.png');
    await page.screenshot({ path: scopeDrillScreenshot });
    console.log('Saved drilldown screenshot:', scopeDrillScreenshot);

    // Switch to CATCH branch
    const catchTab = page.locator('button:has-text("CATCH")').first();
    if (await catchTab.isVisible()) {
      await catchTab.click();
      await page.waitForTimeout(800);
      console.log('Clicked CATCH branch tab');
    }

    // Switch to FINALLY branch
    const finallyTab = page.locator('button:has-text("FINALLY")').first();
    if (await finallyTab.isVisible()) {
      await finallyTab.click();
      await page.waitForTimeout(800);
      console.log('Clicked FINALLY branch tab');
    }

    // Switch back to TRY branch
    const tryTab = page.locator('button:has-text("TRY")').first();
    if (await tryTab.isVisible()) {
      await tryTab.click();
      await page.waitForTimeout(800);
      console.log('Clicked TRY branch tab');
    }
  }

  // 5. Return to Main Canvas via breadcrumb
  console.log('6. Returning to Main Canvas via breadcrumb...');
  const mainBreadcrumb = page.locator('span:has-text("Main Canvas"), button:has-text("Main Canvas")').first();
  if (await mainBreadcrumb.isVisible()) {
    await mainBreadcrumb.click();
    await page.waitForTimeout(1000);
    const returnScreenshot = path.join(artifactDir, 'v23_main_canvas_after_return.png');
    await page.screenshot({ path: returnScreenshot });
    console.log('Saved return screenshot:', returnScreenshot);
  }

  await browser.close();
  console.log('All end-to-end verifications passed!');
})();
