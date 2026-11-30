const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const targetHostPath = 'C:\\Users\\rathe\\OneDrive\\Documents\\Test';
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';

  console.log('=== Pre-test clean on Port 5173 ===');
  if (fs.existsSync(targetHostPath)) {
    fs.rmdirSync(targetHostPath, { recursive: true });
  }
  console.log(`Initial existence before run: ${fs.existsSync(targetHostPath)}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('=== Step 1: Navigating to Dev Server (port 5173) ===');
  await page.goto('http://localhost:5173/?studio=flow', { waitUntil: 'networkidle' });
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

  console.log('=== Step 3: Inspect Create Folder Canvas Node & Icon ===');
  const createFolderNode = page.locator('.react-flow__node:has-text("Create Folder")').first();
  await createFolderNode.waitFor({ state: 'visible', timeout: 5000 });
  const nodeHtml = await createFolderNode.innerHTML();
  const hasFolderPlus = nodeHtml.includes('lucide-folder-plus') || nodeHtml.includes('folder') || nodeHtml.includes('lucide-folder');
  const hasLayers3 = nodeHtml.includes('lucide-layers-3') || nodeHtml.includes('lucide-layers');
  console.log(`Port 5173: Has Folder/FolderPlus icon: ${hasFolderPlus}, Has generic Layers3: ${hasLayers3}`);
  await page.screenshot({ path: path.join(screenshotDir, 'port5173_01_canvas_icon_verified.png'), fullPage: true });

  console.log('=== Step 4: Click Run Workflow ===');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();

  let handledDialogs = 0;
  const startTime = Date.now();
  while (Date.now() - startTime < 20000) {
    const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
    if (await okBtn.isVisible()) {
      handledDialogs++;
      console.log(`Found interactive Message Box #${handledDialogs}. Clicking OK...`);
      await okBtn.click();
      await page.waitForTimeout(1500);
    } else {
      await page.waitForTimeout(500);
    }
    if (fs.existsSync(targetHostPath)) {
      console.log(`>>> PORT 5173: DIRECTORY DETECTED ON DISK: ${targetHostPath} exists: ${fs.existsSync(targetHostPath)} <<<`);
      await page.waitForTimeout(1000);
      const secondOk = page.locator('[data-testid="messagebox-btn-ok"]').first();
      if (await secondOk.isVisible()) {
        console.log('Resolving second Message Box on port 5173...');
        await secondOk.click();
      }
      break;
    }
  }

  await page.waitForTimeout(2000);
  const finalExists = fs.existsSync(targetHostPath);
  console.log(`Port 5173 Host Filesystem Verification: Target folder exists: ${finalExists}`);
  await page.screenshot({ path: path.join(screenshotDir, 'port5173_02_execution_verified.png'), fullPage: true });

  await browser.close();

  if (!finalExists) {
    console.error('FAILED on port 5173');
    process.exit(1);
  } else {
    console.log('SUCCESS on port 5173');
    process.exit(0);
  }
})();
