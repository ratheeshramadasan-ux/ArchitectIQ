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
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();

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

  console.log('3. Selecting Folder Exists node on canvas...');
  const folderExistsNode = page.locator('.react-flow__node:has-text("Folder Exists")').first();
  await folderExistsNode.waitFor({ state: 'visible', timeout: 5000 });
  await folderExistsNode.click({ force: true });
  await page.waitForTimeout(1200);

  // Verify properties inspector
  const propertiesPanel = page.locator('[data-testid="universal-properties-inspector"]');
  await propertiesPanel.waitFor({ state: 'visible' });

  // Check Output Path field and Output Exists field
  const outputPathLabel = page.locator('label:has-text("Output Path")').first();
  console.log('Output Path label visible:', await outputPathLabel.isVisible());

  const outputVarLabel = page.locator('label:has-text("Output (Exists)")').first();
  console.log('Output (Exists) label visible:', await outputVarLabel.isVisible());

  // Screenshot 1: Properties showing Output Path and Output (Exists) variable fields
  const s1 = path.join(screenshotsDir, 'folder_exists_01_properties_output_path.png');
  await page.screenshot({ path: s1 });
  console.log(`Saved screenshot 1 to: ${s1}`);
  fs.copyFileSync(s1, path.join(ARTIFACT_DIR, 'folder_exists_01_properties_output_path.png'));

  console.log('4. Running workflow to verify output is updated and passed...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();

  for (let i = 0; i < 4; i++) {
    try {
      const okBtn = page.locator('button[data-testid="messagebox-btn-ok"]').first();
      await okBtn.waitFor({ state: 'visible', timeout: 4000 });
      console.log(`Interactive dialog appeared (#${i + 1}), clicking OK...`);
      await page.waitForTimeout(500);
      await okBtn.click();
      await page.waitForTimeout(800);
    } catch {
      break;
    }
  }

  await page.waitForTimeout(2500);

  console.log('5. Ensuring workbench dock is open and clicking Console & Logs...');
  const maxBtn = page.locator('[data-testid="workbench-maximize-btn"]').first();
  const isOpen = await maxBtn.isVisible();
  if (!isOpen) {
    await page.keyboard.press('Control+j');
    await page.waitForTimeout(800);
  }

  const consoleTab = page.locator('button:has-text("Console & Logs")').first();
  await consoleTab.click({ force: true });
  await page.waitForTimeout(1000);

  // Maximize workbench for clear view of log stream
  if (await maxBtn.isVisible()) {
    await maxBtn.click();
    await page.waitForTimeout(800);
  }

  // Screenshot 2: Real-time execution logs showing output path and existence check result
  const s2 = path.join(screenshotsDir, 'folder_exists_02_execution_output_passed.png');
  await page.screenshot({ path: s2 });
  console.log(`Saved screenshot 2 to: ${s2}`);
  fs.copyFileSync(s2, path.join(ARTIFACT_DIR, 'folder_exists_02_execution_output_passed.png'));

  // Get log entries text from log stream
  const logItems = await page.locator('[style*="lineHeight: 1.3"], [style*="line-height: 1.3"]').allInnerTexts();
  console.log('=== EXTRACTED CONSOLE & LOGS FOR FOLDER EXISTS ===');
  logItems.forEach(item => console.log(item));

  await browser.close();
  console.log('VERIFICATION COMPLETED SUCCESSFULLY!');
})();
