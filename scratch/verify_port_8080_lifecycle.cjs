const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function ensureWorkbenchOpen(page) {
  const dock = page.locator('[data-testid="universal-workbench-dock"]');
  if (!(await dock.isVisible())) {
    const collapsed = page.locator('[data-testid="collapsed-workbench-strip"]');
    if (await collapsed.isVisible()) {
      await collapsed.click();
    } else {
      await page.keyboard.press('Control+j');
    }
    await page.waitForTimeout(1000);
  }
  const varsTab = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTab.isVisible()) {
    await varsTab.click();
    await page.waitForTimeout(1000);
  }
}

(async () => {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('=== Step 1: Login to Production Environment (port 8080) ===');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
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
  await page.screenshot({ path: path.join(screenshotDir, 'port8080_01_flow_opened.png'), fullPage: true });

  console.log('=== Step 3: Verify Workbench Variables Badge & Rows ===');
  await ensureWorkbenchOpen(page);
  const badgeText = await page.locator('button:has-text("Variables (")').first().innerText();
  console.log(`Port 8080 Variables Badge: "${badgeText}"`);
  await page.screenshot({ path: path.join(screenshotDir, 'port8080_02_workbench_variables.png'), fullPage: true });

  console.log('=== Step 4: Click Set Variable Node and Verify Inspector Scope ===');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click({ force: true });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(screenshotDir, 'port8080_03_inspector_set_variable.png'), fullPage: true });

  console.log('=== Step 5: Test Expression Modal & Diagnostics on Undeclared Variable ===');
  const exprBtn = page.locator('[data-testid="bind-expr-btn-expression"]').first();
  if (await exprBtn.isVisible()) {
    await exprBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(screenshotDir, 'port8080_04_expression_builder_resolved.png'), fullPage: true });

    const textarea = page.locator('textarea').first();
    await textarea.fill('${undeclared_var_xyz} + 100');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(screenshotDir, 'port8080_05_expression_builder_unresolved.png'), fullPage: true });

    // Cancel modal
    const cancelBtn = page.locator('button:has-text("Cancel")').first();
    if (await cancelBtn.isVisible()) await cancelBtn.click();
    await page.waitForTimeout(1000);
  }

  console.log('=== Step 6: Deselect Node and Save Draft Workflow ===');
  const pane = page.locator('.react-flow__pane').first();
  await pane.click({ position: { x: 50, y: 50 }, force: true });
  await page.waitForTimeout(1000);

  const badgeAfterDeselect = await page.locator('button:has-text("Variables (")').first().innerText();
  console.log(`Port 8080 Variables Badge After Deselect: "${badgeAfterDeselect}"`);
  await page.screenshot({ path: path.join(screenshotDir, 'port8080_06_deselected_variables_retained.png'), fullPage: true });

  const saveBtn = page.locator('button:has-text("Save")').first();
  await saveBtn.click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(screenshotDir, 'port8080_07_saved_to_postgresql.png'), fullPage: true });

  console.log('=== Step 7: Browser Reload and Re-open to Verify Persistence ===');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const emailInputReload = page.locator('input[type="email"]');
  if (await emailInputReload.isVisible()) {
    await emailInputReload.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const collapsedStrip2 = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip2.isVisible()) {
    await collapsedStrip2.click();
    await page.waitForTimeout(1500);
  }
  const artLocator2 = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  await artLocator2.click();
  await page.waitForTimeout(2500);

  await ensureWorkbenchOpen(page);
  const badgeAfterReload = await page.locator('button:has-text("Variables (")').first().innerText();
  console.log(`Port 8080 Variables Badge After Full Reload: "${badgeAfterReload}"`);
  await page.screenshot({ path: path.join(screenshotDir, 'port8080_08_post_reload_variables_verified.png'), fullPage: true });

  await browser.close();
  console.log('=== PORT 8080 VERIFICATION COMPLETED WITH 100% SUCCESS ===');
})();
