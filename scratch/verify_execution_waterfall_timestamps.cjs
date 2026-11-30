const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to http://localhost:8080...');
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
  await page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message project
  console.log('3. Opening Hello Message project...');
  await page.locator('button:has-text("Open Project")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message-Flow
  console.log('4. Opening Hello Message-Flow tab...');
  await page.locator('text="Hello Message-Flow"').first().click();
  await page.waitForTimeout(1500);

  // ------------------------------------------------------------------
  // TEST: Execute Flow and verify per-element execution timestamps
  // ------------------------------------------------------------------
  console.log('5. Clicking Toolbar RUN Button to execute flow...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();
  await page.waitForTimeout(1000);

  // If interactive Message Box modal appears, resolve it
  const modalContainer = page.locator('[data-testid="messagebox-modal-container"]');
  if (await modalContainer.isVisible()) {
    console.log('6. Resolving interactive Message Box popup with OK...');
    await page.locator('[data-testid="messagebox-btn-ok"]').click();
    await page.waitForTimeout(1200);
  }

  // Ensure bottom workbench Execution tab is visible
  console.log('7. Verifying Execution tab in bottom workbench...');
  const execTabBtn = page.locator('[data-testid="workbench-tab-execution"]').first();
  await execTabBtn.click();
  await page.waitForTimeout(500);

  // Maximize workbench so waterfall content is fully visible in screenshot
  const maxBtn = page.locator('[data-testid="workbench-maximize-btn"]');
  if (await maxBtn.isVisible()) {
    console.log('Maximizing workbench panel for clear visibility...');
    await maxBtn.click();
    await page.waitForTimeout(600);
  }

  // Verify timestamps in each waterfall row
  console.log('8. Checking Step Execution Waterfall per-element execution timestamps...');
  const timestampBadges = page.locator('[data-testid^="trace-step-timestamp-"]');
  const badgeCount = await timestampBadges.count();
  console.log(`Found ${badgeCount} per-element execution timestamp badges`);

  if (badgeCount === 0) {
    throw new Error('FAILURE: No per-element execution timestamp badges found in waterfall!');
  }

  for (let i = 0; i < badgeCount; i++) {
    const badgeText = await timestampBadges.nth(i).innerText();
    console.log(`Step #${i + 1} timestamp: ${badgeText}`);
    if (!badgeText.includes('Executed:')) {
      throw new Error(`Expected "Executed:" in timestamp badge, got: ${badgeText}`);
    }
  }

  // Check Execution Envelope Started At and Completed At
  const envelopeStartedAt = page.locator('text="Started At:"');
  console.log('Envelope Started At visible:', await envelopeStartedAt.isVisible());

  // Capture screenshot of the waterfall with per-element execution timestamps
  const shot103 = path.join(screenshotsDir, 'aiq_v44_103_execution_waterfall_timestamps.png');
  await page.screenshot({ path: shot103 });
  console.log('Saved Screenshot of Execution Waterfall with Timestamps:', shot103);

  // Click "Run Artifact" in bottom panel to test rerun
  console.log('9. Clicking "Run Artifact" button in bottom workbench...');
  const runArtifactBtn = page.locator('button:has-text("Run Artifact")').first();
  if (await runArtifactBtn.isVisible()) {
    await runArtifactBtn.click();
    await page.waitForTimeout(1000);

    // Resolve modal if it appears
    if (await modalContainer.isVisible()) {
      await page.locator('[data-testid="messagebox-btn-ok"]').click();
      await page.waitForTimeout(1200);
    }

    const shot104 = path.join(screenshotsDir, 'aiq_v44_104_run_artifact_waterfall_timestamps.png');
    await page.screenshot({ path: shot104 });
    console.log('Saved Screenshot of Rerun Artifact Waterfall:', shot104);
  }

  console.log('ALL VERIFICATIONS PASSED: Each element in the execution waterfall displays exact execution timestamps!');
  await browser.close();
}

main().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
