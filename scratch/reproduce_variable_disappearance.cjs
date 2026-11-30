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

  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Switch to Flow Studio
  console.log('Switching to Flow Studio...');
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  // Open "Hello Message" project
  console.log('Opening Hello Message project...');
  const openProjBtn = page.locator('[data-testid*="open-project-btn"]').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(3000);
  } else {
    const artifactItem = page.locator('text=Hello Message-Flow').first();
    await artifactItem.click();
    await page.waitForTimeout(3000);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'repro_01_project_opened.png'), fullPage: true });

  // Check what tabs are opened
  const tabNames = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid*="tab-"], [role="tab"]'))
      .map(t => t.textContent?.trim())
      .filter(Boolean);
  });
  console.log('Opened tabs:', tabNames);

  // If on project overview, open "Hello Message-Flow"
  const flowFileBtn = page.locator('text=Hello Message-Flow').first();
  if (await flowFileBtn.isVisible()) {
    console.log('Clicking Hello Message-Flow to open flow canvas...');
    await flowFileBtn.click();
    await page.waitForTimeout(3000);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'repro_02_canvas_loaded.png'), fullPage: true });

  // Check bottom workbench Variables button
  const varBtn = page.locator('button:has-text("Variables (")').first();
  const varCountText = await varBtn.innerText().catch(() => 'NOT FOUND');
  console.log(`Variables Count on Canvas Load: ${varCountText}`);

  // Click Variables & Arguments tab to view the list
  const varsTabBtn = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTabBtn.isVisible()) {
    await varsTabBtn.click();
    await page.waitForTimeout(1000);
  }

  // Dump visible variables in workbench
  const visibleVariables = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tr, div[data-testid*="variable-row"]'));
    return rows.map(r => r.innerText.trim()).filter(t => t.includes('strMessageOutput') || t.includes('val') || t.includes('var'));
  });
  console.log('Visible variables in Workbench:', JSON.stringify(visibleVariables, null, 2));

  // Inspect React component state or evaluate variables
  const inspectedState = await page.evaluate(() => {
    return {
      variableBadgeText: document.querySelector('button:has-text("Variables (")')?.textContent || '',
      allTextInWorkbench: document.querySelector('[data-testid*="execution-workbench"]')?.innerText?.slice(0, 500) || '',
    };
  });
  console.log('Workbench Text Summary:', JSON.stringify(inspectedState, null, 2));

  await browser.close();
  console.log('Done reproduction test.');
})();
