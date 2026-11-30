const { chromium } = require('playwright');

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
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Testing port 8080 variable details...');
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
    await page.waitForTimeout(1500);
  }
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible()) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  await ensureWorkbenchOpen(page);

  const varBadge = await page.locator('button:has-text("Variables (")').first().innerText();
  console.log('PORT 8080 Variables badge:', varBadge);

  const cells = await page.locator('[data-testid="universal-workbench-dock"] table td, [data-testid="universal-workbench-dock"] table th').allInnerTexts();
  console.log('PORT 8080 Table cells snippet:\n', cells.slice(0, 40).join(' | '));

  // Click Set Variable node
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    await setVarNode.click({ force: true });
    await page.waitForTimeout(1000);
    const dock = page.locator('[data-testid="universal-properties-inspector-dock"]');
    if (await dock.isVisible()) {
      console.log('PORT 8080 Inspector text:\n', (await dock.innerText()).slice(0, 400));
    }
  }

  // Click background canvas to test deselection
  const pane = page.locator('.react-flow__pane').first();
  await pane.click({ position: { x: 50, y: 50 }, force: true });
  await page.waitForTimeout(1000);
  console.log('Variables badge after deselection:', await page.locator('button:has-text("Variables (")').first().innerText());

  await browser.close();
})();
