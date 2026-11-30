const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de';
  const screenshotDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  // Double click project node to open it for editing
  console.log('Double clicking project node to open project for editing...');
  await page.locator('[data-testid="project-node-4f1b6403-6934-4518-a378-1fa4fd6500ed"]').first().dblclick();
  await page.waitForTimeout(3000);

  // Check if canvas nodes are visible
  const nodeCount = await page.locator('.react-flow__node').count();
  console.log(`Canvas nodes count: ${nodeCount}`);

  // Check Variables button in workbench
  const varBtnText = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NOT FOUND');
  console.log(`Variables button text: "${varBtnText}"`);

  // Switch to Variables tab
  const varsTabBtn = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTabBtn.isVisible()) {
    await varsTabBtn.click();
    await page.waitForTimeout(1000);
  }

  const varRows = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('tr, [data-testid*="variable-row"]'))
      .map(r => r.innerText?.trim())
      .filter(t => t && (t.includes('strMessageOutput') || t.includes('val') || t.includes('var')));
  });
  console.log('Variables rows:', varRows);

  await page.screenshot({ path: path.join(screenshotDir, 'debug_after_dblclick.png'), fullPage: true });

  await browser.close();
})();
