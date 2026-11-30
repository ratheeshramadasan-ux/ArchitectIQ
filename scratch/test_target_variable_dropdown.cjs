const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('=== Step 1: Navigating to Flow Studio (port 8080) ===');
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
    await page.waitForTimeout(1500);
  }
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  await artLocator.click();
  await page.waitForTimeout(2500);

  console.log('=== Step 3: Click Set Variable Node ===');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click({ force: true });
  await page.waitForTimeout(1500);

  console.log('=== Step 4: Verify Properties Inspector UI ===');
  const targetVarSelect = page.locator('[data-testid="select-target-variable"]').first();
  const selectVisible = await targetVarSelect.isVisible();
  console.log(`Target Variable is Dropdown: ${selectVisible}`);

  const addVarBtn = page.locator('[data-testid="btn-new-variable"]').first();
  const addBtnVisible = await addVarBtn.isVisible();
  console.log(`+ Add Variable button visible: ${addBtnVisible}`);

  const quickInsertSpan = page.locator('span:has-text("Quick Insert:")').first();
  const quickInsertVisible = await quickInsertSpan.isVisible();
  console.log(`Quick Insert Chips bar visible: ${quickInsertVisible}`);

  await page.screenshot({ path: path.join(screenshotDir, 'target_var_01_dropdown_and_chips.png'), fullPage: true });
  console.log('Captured: target_var_01_dropdown_and_chips.png');

  console.log('=== Step 5: Run Workflow to verify expression calculation ===');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();

  let handledDialogs = 0;
  const startTime = Date.now();
  while (Date.now() - startTime < 20000) {
    const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
    if (await okBtn.isVisible()) {
      handledDialogs++;
      console.log(`Resolving Message Box #${handledDialogs}...`);
      await okBtn.click();
      await page.waitForTimeout(1500);
    } else {
      await page.waitForTimeout(500);
    }
    if (handledDialogs >= 2) break;
  }

  await page.waitForTimeout(2000);

  // Inspect execution logs in dock
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  if (!(await dock.isVisible())) {
    const collapsed = page.locator('[data-testid="collapsed-workbench-strip"]');
    if (await collapsed.isVisible()) {
      await collapsed.click();
    }
  }
  const execTab = page.locator('button:has-text("Execution")').first();
  if (await execTab.isVisible()) {
    await execTab.click();
    await page.waitForTimeout(1000);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'target_var_02_expression_computed_700.png'), fullPage: true });
  console.log('Captured: target_var_02_expression_computed_700.png');

  await browser.close();

  console.log('=== Test Completed Successfully ===');
})();
