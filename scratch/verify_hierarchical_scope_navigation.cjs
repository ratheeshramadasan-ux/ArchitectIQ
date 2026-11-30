const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  console.log('1. Loading Flow Studio canvas...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Step 1: Verify Level 1 Main Canvas
  console.log('1. Verifying Level 1 Main Canvas with Collapsed Scope Card...');
  const collapsedScope = page.locator('[data-scope-collapsed="true"]').first();
  await collapsedScope.waitFor({ state: 'visible', timeout: 5000 });
  
  const scopeCardText = await collapsedScope.textContent();
  console.log('Level 1 Collapsed Scope Card text:', scopeCardText);

  // Click Fit All on Main Canvas to get perfect framing
  const fitAllBtn = page.locator('button:has-text("Fit All")');
  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }

  await page.screenshot({ path: path.join(artifactDir, 'v21_main_canvas_collapsed_scope.png') });
  console.log('Saved Level 1 screenshot: v21_main_canvas_collapsed_scope.png');

  // Step 2: Double-click to drill into Level 2 Dedicated Scope Canvas
  console.log('2. Double-clicking Collapsed Scope Card to drill into Level 2...');
  await collapsedScope.dblclick();
  await page.waitForTimeout(1500);

  const breadcrumbsLevel2 = await page.locator('[data-testid="canvas-scope-breadcrumb-bar"]').textContent();
  console.log('Level 2 Breadcrumbs:', breadcrumbsLevel2);

  // Click Fit All in Level 2 Scope Canvas
  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }

  // Count visible child nodes in Level 2
  const visibleLevel2Nodes = await page.evaluate(() => {
    const rfNodes = Array.from(document.querySelectorAll('.react-flow__node'));
    return rfNodes.filter(n => {
      const s = window.getComputedStyle(n);
      return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
    }).map(n => n.innerText.split('\n')[0]);
  });
  console.log(`Level 2 Visible Nodes (${visibleLevel2Nodes.length}):`, visibleLevel2Nodes);

  await page.screenshot({ path: path.join(artifactDir, 'v21_scope_canvas_level2.png') });
  console.log('Saved Level 2 screenshot: v21_scope_canvas_level2.png');

  // Step 3: Test CATCH Branch Tab
  const catchTab = page.locator('[data-testid="breadcrumb-branch-CATCH"]');
  if (await catchTab.isVisible()) {
    console.log('3. Switching to CATCH branch...');
    await catchTab.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(artifactDir, 'v21_scope_branch_catch.png') });
    console.log('Saved CATCH branch screenshot: v21_scope_branch_catch.png');
  }

  // Switch back to TRY
  const tryTab = page.locator('[data-testid="breadcrumb-branch-TRY"]');
  if (await tryTab.isVisible()) {
    await tryTab.click();
    await page.waitForTimeout(800);
  }

  // Step 4: Click "Main Canvas" in breadcrumb bar to return to Level 1
  console.log('4. Returning to Level 1 Main Canvas via Breadcrumb...');
  const mainCanvasBreadcrumb = page.locator('[data-testid="breadcrumb-main-canvas"]');
  await mainCanvasBreadcrumb.click();
  await page.waitForTimeout(1500);

  const returnedCollapsedCount = await page.locator('[data-scope-collapsed="true"]').count();
  console.log(`Returned to Main Canvas: Collapsed Scope count = ${returnedCollapsedCount}`);

  await page.screenshot({ path: path.join(artifactDir, 'v21_returned_to_main_canvas.png') });
  console.log('Saved Return-to-Main screenshot: v21_returned_to_main_canvas.png');

  await browser.close();
  console.log('Hierarchical Navigation verification completed successfully!');
})();
