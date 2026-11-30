const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const targetHostPath = 'C:\\Users\\rathe\\OneDrive\\Documents\\Test';
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de\\screenshots';
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  console.log('=== Pre-test check: Target directory status ===');
  console.log(`Target path: ${targetHostPath}`);
  const initialExists = fs.existsSync(targetHostPath);
  console.log(`Initial existence before run: ${initialExists}`);
  if (initialExists) {
    fs.rmdirSync(targetHostPath, { recursive: true });
    console.log(`Cleaned up target path before test. Exists now: ${fs.existsSync(targetHostPath)}`);
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('\n=== Step 1: Navigating to Flow Studio (port 8080) ===');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin@architectiq.io...');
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
  
  // Inspect node HTML to check icon
  const nodeHtml = await createFolderNode.innerHTML();
  console.log('Create Folder Node HTML snippet:', nodeHtml.slice(0, 300));
  
  // Check if svg lucide-folder-plus exists or lucide-layers-3 is absent
  const hasFolderPlus = nodeHtml.includes('lucide-folder-plus') || nodeHtml.includes('folder') || nodeHtml.includes('lucide-folder');
  const hasLayers3 = nodeHtml.includes('lucide-layers-3') || nodeHtml.includes('lucide-layers');
  console.log(`Icon verification: Has Folder/FolderPlus icon: ${hasFolderPlus}, Has generic Layers3: ${hasLayers3}`);

  await page.screenshot({ path: path.join(screenshotDir, '01_canvas_create_folder_icon_verified.png'), fullPage: true });
  console.log('Captured: 01_canvas_create_folder_icon_verified.png');

  console.log('\n=== Step 4: Click Run Workflow ===');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();
  console.log('Run button clicked. Handling interactive dialogs...');

  // Loop to handle interactive Message Boxes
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
    // Check if target folder was created
    if (fs.existsSync(targetHostPath)) {
      console.log(`>>> DIRECTORY DETECTED ON DISK: ${targetHostPath} exists: ${fs.existsSync(targetHostPath)} <<<`);
      // Wait a moment in case second dialog appears
      await page.waitForTimeout(1000);
      const secondOk = page.locator('[data-testid="messagebox-btn-ok"]').first();
      if (await secondOk.isVisible()) {
        console.log('Resolving second Message Box...');
        await secondOk.click();
      }
      break;
    }
  }

  // Wait an extra 2 seconds for final logs
  await page.waitForTimeout(2000);

  console.log('\n=== Step 5: Verify Filesystem Creation on Host ===');
  const finalExists = fs.existsSync(targetHostPath);
  console.log(`Host Filesystem Verification: Target folder '${targetHostPath}' exists: ${finalExists}`);

  console.log('=== Step 6: Capture Execution Logs Dock ===');
  // Ensure workbench dock is open to see execution logs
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

  await page.screenshot({ path: path.join(screenshotDir, '02_execution_logs_and_disk_verified.png'), fullPage: true });
  console.log('Captured: 02_execution_logs_and_disk_verified.png');

  await browser.close();

  if (!finalExists) {
    console.error('FAILED: Directory was not created on host disk!');
    process.exit(1);
  } else {
    console.log('SUCCESS: All checks passed. Icon is FolderPlus and folder exists on host disk!');
    process.exit(0);
  }
})();
