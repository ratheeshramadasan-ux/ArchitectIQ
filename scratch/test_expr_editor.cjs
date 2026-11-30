const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:5173/?studio=flow', { waitUntil: 'networkidle' });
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

  // Click Set Variable
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click({ force: true });
  await page.waitForTimeout(1000);

  // Click Evaluate button
  const evalBtn = page.locator('[data-testid="btn-evaluate-expression"]').first();
  if (await evalBtn.isVisible()) {
    console.log('Clicking Evaluate button...');
    await evalBtn.click();
    await page.waitForTimeout(1000);
  }

  const preview = page.locator('[data-testid="eval-preview-expression"]');
  console.log('Preview visible with initial expression:', await preview.isVisible());
  if (await preview.isVisible()) {
    console.log('Initial preview text:\n', await preview.innerText());
  }

  // Fill undeclared variable
  const exprInput = page.locator('[data-testid="field-expression"]');
  console.log('Expression input current value:', await exprInput.inputValue());
  await exprInput.fill('${undeclared_var_xyz} + 100');
  await page.waitForTimeout(1000);

  const unresolved = page.locator('[data-testid="eval-preview-unresolved"]');
  console.log('Unresolved alert visible:', await unresolved.isVisible());
  if (await unresolved.isVisible()) {
    console.log('Unresolved alert text:', await unresolved.innerText());
  }

  // Restore expression ${val1}+500
  await exprInput.fill('${val1}+500');
  await page.waitForTimeout(1000);
  console.log('Resolved preview text:\n', await preview.innerText());

  await browser.close();
})();
