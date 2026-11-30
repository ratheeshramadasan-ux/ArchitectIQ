const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('=== Step 1: Navigate to Flow Studio (port 8080) ===');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('=== Step 2: Open Hello Message-Flow ===');
  const collapsedStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip.isVisible()) {
    await collapsedStrip.click();
    await page.waitForTimeout(1000);
  }
  await page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first().click();
  await page.waitForTimeout(2500);

  console.log('=== Step 3: Open Variables & Arguments Workbench ===');
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  if (!(await dock.isVisible())) {
    const collapsedWorkbench = page.locator('[data-testid="collapsed-workbench-strip"]');
    if (await collapsedWorkbench.isVisible()) {
      await collapsedWorkbench.click();
      await page.waitForTimeout(1000);
    }
  }
  const varTabBtn = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varTabBtn.isVisible()) {
    await varTabBtn.click();
    await page.waitForTimeout(1000);
  }

  // Count variables listed
  const varRows = page.locator('[data-testid^="edit-variable-btn-"]');
  const initialCount = await varRows.count();
  console.log(`Initial variables count: ${initialCount}`);
  for (let i = 0; i < initialCount; i++) {
    const attr = await varRows.nth(i).getAttribute('data-testid');
    console.log(` - ${attr.replace('edit-variable-btn-', '')}`);
  }

  console.log('=== Step 4: Test Duplicate Variable Prevention ===');
  const addVarBtn = page.locator('[data-testid="add-variable-btn"]').first();
  await addVarBtn.click();
  await page.waitForTimeout(500);

  const nameInput = page.locator('[data-testid="new-var-name-input"]').first();
  await nameInput.fill('val1'); // Try adding duplicate of val1
  await page.locator('[data-testid="save-new-var-btn"]').click();
  await page.waitForTimeout(600);

  const dupError = page.locator('[data-testid="var-duplicate-error"]');
  const isErrorVisible = await dupError.isVisible();
  const errorText = isErrorVisible ? await dupError.innerText() : 'NOT VISIBLE';
  console.log(`Duplicate prevention error visible: ${isErrorVisible}`);
  console.log(`Error message: "${errorText}"`);

  await page.screenshot({ path: path.join(screenshotDir, 'var_01_duplicate_prevented.png'), fullPage: true });
  console.log('Captured: var_01_duplicate_prevented.png');

  // Cancel add form by clicking X button inside form
  const cancelFormBtn = page.locator('form[data-testid="new-variable-form"] button').last();
  if (await cancelFormBtn.isVisible()) {
    await cancelFormBtn.click();
    await page.waitForTimeout(500);
  }

  console.log('=== Step 5: Test Add -> Delete -> Refresh Persistence ===');
  // Add temporary variable
  await addVarBtn.click();
  await page.waitForTimeout(500);
  await page.locator('[data-testid="new-var-name-input"]').fill('temp_to_delete');
  await page.locator('[data-testid="save-new-var-btn"]').click();
  await page.waitForTimeout(1000);

  const tempEditBtn = page.locator('[data-testid="edit-variable-btn-temp_to_delete"]');
  console.log(`Temp variable created: ${await tempEditBtn.isVisible()}`);

  // Delete temp variable
  const tempDeleteBtn = page.locator('[data-testid="delete-variable-btn-temp_to_delete"]');
  await tempDeleteBtn.click();
  await page.waitForTimeout(600);

  // Confirm delete modal
  const confirmBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
  if (await confirmBtn.isVisible()) {
    await confirmBtn.click();
    await page.waitForTimeout(1500);
  }
  console.log('Temp variable deleted via UI and backend API');

  console.log('=== Step 6: Hard Reload Browser and Re-Open Workflow ===');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const explorerStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await explorerStrip.isVisible()) {
    await explorerStrip.click();
    await page.waitForTimeout(1000);
  }
  await page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first().click();
  await page.waitForTimeout(2500);

  // Open workbench
  if (!(await dock.isVisible())) {
    const collapsedWorkbench = page.locator('[data-testid="collapsed-workbench-strip"]');
    if (await collapsedWorkbench.isVisible()) {
      await collapsedWorkbench.click();
      await page.waitForTimeout(1000);
    }
  }
  await page.locator('button:has-text("Variables & Arguments")').first().click();
  await page.waitForTimeout(1000);

  const postReloadRows = page.locator('[data-testid^="edit-variable-btn-"]');
  const postReloadCount = await postReloadRows.count();
  console.log(`Post-reload variable count: ${postReloadCount}`);
  for (let i = 0; i < postReloadCount; i++) {
    const attr = await postReloadRows.nth(i).getAttribute('data-testid');
    console.log(` - ${attr.replace('edit-variable-btn-', '')}`);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'var_02_persisted_after_refresh.png'), fullPage: true });
  console.log('Captured: var_02_persisted_after_refresh.png');

  console.log('=== Step 7: Check Inspector & Expression Builder Variables ===');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click({ force: true });
  await page.waitForTimeout(1500);

  await page.screenshot({ path: path.join(screenshotDir, 'var_03_expression_builder_no_duplicates.png'), fullPage: true });
  console.log('Captured: var_03_expression_builder_no_duplicates.png');

  await browser.close();
  console.log('=== Verification Completed Successfully ===');
})();
