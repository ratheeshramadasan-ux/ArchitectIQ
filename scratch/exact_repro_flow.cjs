const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de';
  const screenshotDir = path.join(artifactDir, 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('variable') || text.includes('Variable') || text.includes('tab') || text.includes('synced') || text.includes('Hello Message')) {
      console.log(`[BROWSER CONSOLE] ${msg.type()}: ${text}`);
    }
  });

  console.log('1. Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('2. Opening Flow Studio...');
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  console.log('3. Opening Hello Message project...');
  const openProjBtn = page.locator('[data-testid*="open-project-btn"]').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  console.log('4. Opening Hello Message-Flow file...');
  const openFileBtn = page.locator('[data-testid="open-file-btn-91664fdd-7ea2-4082-9902-279f52ab3be4"], [data-testid^="open-file-btn-"]').first();
  await openFileBtn.waitFor({ timeout: 5000 });
  await openFileBtn.click();
  await page.waitForTimeout(2000);

  // Wait for React Flow nodes
  await page.waitForSelector('.react-flow__node', { timeout: 8000 });
  console.log('Flow canvas loaded with nodes!');

  // Capture Screenshot 1: Canvas Loaded
  await page.screenshot({ path: path.join(screenshotDir, 'step01_canvas_loaded.png'), fullPage: true });

  // Switch Workbench to Variables & Arguments
  console.log('5. Inspecting Variables & Arguments workbench...');
  const varsTabBtn = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTabBtn.isVisible()) {
    await varsTabBtn.click();
    await page.waitForTimeout(1000);
  }

  const varBadge = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NONE');
  console.log(`Variables Badge on initial load: "${varBadge}"`);

  // Get all text rows in the variables workbench table
  const initialVarsTable = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('tr, [data-testid*="var"]'))
      .map(r => r.innerText?.trim())
      .filter(t => t && (t.includes('strMessageOutput') || t.includes('val') || t.includes('var')));
  });
  console.log('Initial Table Variables:', initialVarsTable);

  await page.screenshot({ path: path.join(screenshotDir, 'step02_workbench_variables.png'), fullPage: true });

  // 6. Click on "Set Variable" node
  console.log('6. Clicking on Set Variable node...');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    await setVarNode.click();
    await page.waitForTimeout(1500);

    const varBadgeAfterNodeClick = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NONE');
    console.log(`Variables Badge AFTER node click: "${varBadgeAfterNodeClick}"`);

    // Check expression editor in right inspector
    const exprText = await page.evaluate(() => {
      const exprEl = document.querySelector('[data-testid*="expression"], textarea, input[name*="expression"]');
      const preview = Array.from(document.querySelectorAll('*'))
        .filter(el => el.textContent && (el.textContent.includes('Evaluated Result') || el.textContent.includes('Expression') || el.textContent.includes('valid')))
        .map(el => el.textContent.trim().slice(0, 80));
      return { exprElVal: exprEl ? (exprEl.value || exprEl.innerText) : null, previews: preview.slice(0, 5) };
    });
    console.log('Inspector Expression status:', JSON.stringify(exprText, null, 2));

    await page.screenshot({ path: path.join(screenshotDir, 'step03_node_selected_inspector.png'), fullPage: true });
  }

  // 7. Click canvas pane background to deselect
  console.log('7. Clicking canvas pane to deselect...');
  const pane = page.locator('.react-flow__pane').first();
  if (await pane.isVisible()) {
    await pane.click({ position: { x: 50, y: 50 } });
    await page.waitForTimeout(1500);

    const varBadgeAfterDeselect = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NONE');
    console.log(`Variables Badge AFTER deselection: "${varBadgeAfterDeselect}"`);
    await page.screenshot({ path: path.join(screenshotDir, 'step04_after_deselection.png'), fullPage: true });
  }

  await browser.close();
  console.log('Verification finished successfully.');
})();
