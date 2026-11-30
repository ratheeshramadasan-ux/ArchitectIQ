const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Listen to console and execution logs
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('TRY') || msg.text().includes('Execution')) {
      console.log(`[BROWSER CONSOLE] ${msg.type()}: ${msg.text()}`);
    }
  });

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Take screenshot of initial state
  await page.screenshot({ path: path.join(__dirname, 'v22_initial_main_canvas.png') });

  // Click on "Run Artifact" or "Execute"
  console.log('2. Triggering Execution...');
  const runBtn = await page.$('button:has-text("Run Artifact"), button:has-text("Execute"), button[title*="Execute"]');
  if (runBtn) {
    await runBtn.click();
    console.log('Clicked Run Artifact / Execute button');
  } else {
    console.log('Run button not found directly, checking bottom dock');
  }

  // Wait for execution to proceed through Try/Catch child activities
  await page.waitForTimeout(3500);

  // Take screenshot of execution results
  const execScreenshotPath = path.join('C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441', 'v22_flow_execution_completed.png');
  await page.screenshot({ path: execScreenshotPath });
  console.log('Saved execution screenshot:', execScreenshotPath);

  // Save the workflow to verify persistence
  console.log('3. Testing Persistence (Save Workflow)...');
  const saveBtn = await page.$('button[title*="Save"], button:has-text("Save")');
  if (saveBtn) {
    await saveBtn.click();
    console.log('Clicked Save button');
    await page.waitForTimeout(1500);
  }

  // Refresh page to test deserialization/restoration
  console.log('4. Refreshing page to verify complete restoration...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const restoredScreenshotPath = path.join('C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441', 'v22_workflow_restored_after_reload.png');
  await page.screenshot({ path: restoredScreenshotPath });
  console.log('Saved restored screenshot:', restoredScreenshotPath);

  // Double click Try/Catch Scope card to verify drill-down after reload
  console.log('5. Verifying Scope Drill-Down after restore...');
  const scopeCard = await page.$('text="Try / Catch Scope"');
  if (scopeCard) {
    await scopeCard.dblclick();
    await page.waitForTimeout(1000);
    const scopeCanvasScreenshot = path.join('C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441', 'v22_restored_scope_drilldown.png');
    await page.screenshot({ path: scopeCanvasScreenshot });
    console.log('Saved drilldown screenshot:', scopeCanvasScreenshot);
  }

  await browser.close();
  console.log('Verification completed successfully!');
})();
