const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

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
  await artLocator.click();
  await page.waitForTimeout(2500);

  // Click Set Variable node
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click({ force: true });
  await page.waitForTimeout(1500);

  // Click Expression Builder f(x)
  const exprBtn = page.locator('[data-testid="bind-expr-btn-expression"]');
  console.log('Expression button visible:', await exprBtn.isVisible());
  if (await exprBtn.isVisible()) {
    await exprBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(screenshotDir, 'port8080_04_expression_builder_resolved.png'), fullPage: true });

    const textarea = page.locator('textarea').first();
    await textarea.fill('${undeclared_var_xyz} + 100');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(screenshotDir, 'port8080_05_expression_builder_unresolved.png'), fullPage: true });
    console.log('Captured port8080_04 and port8080_05 successfully!');
  }

  await browser.close();
})();
