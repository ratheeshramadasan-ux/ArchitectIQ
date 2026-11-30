const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('Navigating to Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const collapsedStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip.isVisible()) {
    await collapsedStrip.click();
    await page.waitForTimeout(1000);
  }
  await page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first().click();
  await page.waitForTimeout(2000);

  // Click Set Variable node
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click();
  await page.waitForTimeout(1500);

  // Ensure inspector is visible
  const inspectorStrip = page.locator('[data-testid="collapsed-inspector-strip"]');
  if (await inspectorStrip.isVisible()) {
    await inspectorStrip.click();
    await page.waitForTimeout(1000);
  }

  // Check target variable select and add button
  const select = page.locator('[data-testid="select-target-variable"]').first();
  const addBtn = page.locator('[data-testid="btn-new-variable"]').first();
  console.log('Select visible:', await select.isVisible());
  console.log('Add Button visible:', await addBtn.isVisible());
  console.log('Add Button text:', (await addBtn.innerText()).replace(/\s+/g, ' ').trim());

  await page.screenshot({ path: path.join(screenshotDir, 'var_05_inspector_alignment_fixed.png'), fullPage: true });
  console.log('Captured: var_05_inspector_alignment_fixed.png');

  // Also take a focused screenshot of just the inspector dock
  const inspectorDock = page.locator('[data-testid="universal-properties-inspector-dock"]').first();
  if (await inspectorDock.isVisible()) {
    await inspectorDock.screenshot({ path: path.join(screenshotDir, 'var_06_inspector_dock_focused.png') });
    console.log('Captured: var_06_inspector_dock_focused.png');
  }

  await browser.close();
})();
