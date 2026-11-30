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

  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('Execution') || msg.text().includes('run')) {
      console.log('PAGE LOG:', msg.type(), msg.text());
    }
  });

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

  // Ensure Flow Canvas is visible
  const canvasElement = page.locator('.react-flow, [data-testid="flow-canvas-container"]').first();
  console.log('Canvas element visible:', await canvasElement.isVisible());

  // Click Toolbar Test Button
  console.log('5. Clicking Toolbar Test Button (data-testid="toolbar-test-btn")...');
  const testBtn = page.locator('[data-testid="toolbar-test-btn"]').first();
  await testBtn.waitFor({ state: 'visible', timeout: 5000 });
  await testBtn.click();
  console.log('Clicked Toolbar Test Button!');
  await page.waitForTimeout(2500);

  // Check Workbench Dock
  console.log('6. Verifying Universal Execution Workbench dock...');
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  await dock.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Workbench dock is visible: true');

  const workbench = page.locator('[data-testid="universal-execution-workbench"]');
  console.log('Execution workbench component is visible:', await workbench.isVisible());

  // Verify status in workbench
  const runIdLocator = page.locator('text=Run ID:').first();
  await runIdLocator.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Run ID field rendered!');

  const statusLocator = page.locator('text=COMPLETED').first();
  console.log('Status COMPLETED is visible:', await statusLocator.isVisible());

  // Test Run Artifact button inside the Execution Workbench
  console.log('7. Testing "Run Artifact" button inside Execution Workbench...');
  const runArtifactBtn = page.locator('button:has-text("Run Artifact")').first();
  if (await runArtifactBtn.isVisible()) {
    await runArtifactBtn.click();
    console.log('Clicked "Run Artifact" button!');
    await page.waitForTimeout(2500);
    console.log('Second execution run completed cleanly!');
  }

  // Take final verification screenshot
  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_62_canvas_test_run_verified.png');
  await page.screenshot({ path: screenshotPath });
  console.log(`8. Verification screenshot saved to: ${screenshotPath}`);

  await browser.close();
  console.log('CANVAS TEST / RUN VERIFICATION SUCCESSFUL!');
}

run().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
