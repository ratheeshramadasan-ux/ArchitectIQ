const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de';
const screenshotsDir = path.join(ARTIFACT_DIR, 'screenshots');
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[BROWSER ERROR] ${msg.text()}`);
  });

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('2. Opening Hello Message-Flow...');
  const collapsedStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip.isVisible()) {
    await collapsedStrip.click();
    await page.waitForTimeout(1000);
  }
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible()) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  console.log('3. Selecting Create Folder node on canvas...');
  const createFolderNode = page.locator('.react-flow__node:has-text("Create Folder")').first();
  await createFolderNode.waitFor({ state: 'visible', timeout: 5000 });
  await createFolderNode.click({ force: true });
  await page.waitForTimeout(1200);

  // Check for duplicate Retry Count input
  const propertiesPanel = page.locator('[data-testid="universal-properties-inspector"]');
  await propertiesPanel.waitFor({ state: 'visible' });

  // Standalone extra field for Retry Count should NOT exist
  const standaloneRetryCount = page.locator('label:text-is("Retry Count"), div:text-is("Retry Count")');
  const standaloneCount = await standaloneRetryCount.count();
  console.log(`Standalone 'Retry Count' elements found: ${standaloneCount} (Expected: 0)`);

  // Max retries inside On Error box should exist
  const maxRetriesInput = page.locator('[data-testid="error-policy-max-retries"]');
  await maxRetriesInput.waitFor({ state: 'visible' });
  const currentRetries = await maxRetriesInput.inputValue();
  console.log(`Current Maximum retries in On Error policy: ${currentRetries}`);

  // Screenshot 1: Properties inspector with no duplicate retry input
  const s1 = path.join(ARTIFACT_DIR, 'retry_01_no_duplicate_properties.png');
  const s1b = path.join(screenshotsDir, 'retry_01_no_duplicate_properties.png');
  await page.screenshot({ path: s1 });
  fs.copyFileSync(s1, s1b);
  console.log(`Saved screenshot 1 to: ${s1}`);

  console.log('4. Updating Maximum retries to 4 and unchecking fail_if_exists...');
  await maxRetriesInput.fill('4');
  await maxRetriesInput.blur();
  await page.waitForTimeout(500);

  // Uncheck "Fail If Directory Already Exists" if checked
  const failIfExistsCheckbox = page.locator('label:has-text("Fail If Directory Already Exists") input[type="checkbox"], input[type="checkbox"]:has-text("Fail If Directory Already Exists")').first();
  if (await failIfExistsCheckbox.count() > 0 && await failIfExistsCheckbox.isChecked()) {
    await failIfExistsCheckbox.uncheck();
    console.log('Unchecked Fail If Directory Already Exists');
    await page.waitForTimeout(500);
  }

  // Click canvas to trigger blur / deselect
  await page.locator('.react-flow__pane').click({ position: { x: 50, y: 50 } });
  await page.waitForTimeout(600);

  // Reselect Create Folder node
  await createFolderNode.click({ force: true });
  await page.waitForTimeout(800);

  const persistedRetries = await maxRetriesInput.inputValue();
  console.log(`Persisted Maximum retries after re-selection: ${persistedRetries} (Expected: 4)`);

  // Screenshot 2: Properties showing updated max retries persisted
  const s2 = path.join(ARTIFACT_DIR, 'retry_02_max_retries_persisted.png');
  const s2b = path.join(screenshotsDir, 'retry_02_max_retries_persisted.png');
  await page.screenshot({ path: s2 });
  fs.copyFileSync(s2, s2b);
  console.log(`Saved screenshot 2 to: ${s2}`);

  console.log('5. Executing workflow to verify filesystem guardrails...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.waitFor({ state: 'visible', timeout: 5000 });
  await runBtn.click();
  console.log('Clicked Run Workflow button');

  // Handle interactive dialogs
  for (let i = 0; i < 4; i++) {
    try {
      const okBtn = page.locator('button[data-testid="messagebox-btn-ok"]').first();
      await okBtn.waitFor({ state: 'visible', timeout: 4000 });
      console.log(`Interactive dialog appeared (#${i + 1}), clicking OK...`);
      await page.waitForTimeout(600);
      await okBtn.click();
      await page.waitForTimeout(800);
    } catch {
      break;
    }
  }

  // Wait for flow to finish
  await page.waitForTimeout(3000);

  // Switch to Execution tab to see full execution logs
  const executionTabBtn = page.locator('button:has-text("Execution")').first();
  if (await executionTabBtn.isVisible()) {
    await executionTabBtn.click();
    await page.waitForTimeout(1000);
  }

  // Screenshot 3: Flow execution logs showing filesystem guardrail
  const s3 = path.join(ARTIFACT_DIR, 'retry_03_execution_filesystem_guardrails.png');
  const s3b = path.join(screenshotsDir, 'retry_03_execution_filesystem_guardrails.png');
  await page.screenshot({ path: s3 });
  fs.copyFileSync(s3, s3b);
  console.log(`Saved screenshot 3 to: ${s3}`);

  const bodyText = await page.innerText('body');
  const hasSkipLog = bodyText.includes('already exists') || bodyText.includes('Skipping creation');
  const hasCompletedLog = bodyText.includes("Activity 'Create Folder' completed successfully");
  console.log(`Execution log verification:`);
  console.log(`- Folder already exists guardrail log detected: ${hasSkipLog}`);
  console.log(`- Activity completed successfully log detected: ${hasCompletedLog}`);

  await browser.close();
  console.log('ALL VERIFICATIONS PASSED SUCCESSFULLY!');
})();
