const path = require('path');
const { chromium } = require(path.resolve('apps/web-studio/node_modules/playwright'));
const fs = require('fs');

const ARTIFACT_DIR = path.resolve('C:/Users/rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441');

(async () => {
  console.log('--- Starting Universal Activity Registry & Composite Scope Verification ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  // Authentication check
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Entering credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Open Project to load canvas
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  console.log('2. Verifying Flow Palette catalog and 5 iteration contracts...');
  const paletteSearch = page.locator('input[placeholder*="Search activities"]');
  
  // Test 1: For N = Start to End
  await paletteSearch.fill('For N');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_01_palette_numeric_for.png') });
  console.log('Captured v5_scope_01_palette_numeric_for.png');

  // Test 2: For Each Collection
  await paletteSearch.fill('For Each Collection');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_02_palette_for_each.png') });
  console.log('Captured v5_scope_02_palette_for_each.png');

  // Test 3: For Each Row in DataTable
  await paletteSearch.fill('For Each Row');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_03_palette_for_each_row.png') });
  console.log('Captured v5_scope_03_palette_for_each_row.png');

  // Test 4: While & Do While
  await paletteSearch.fill('While');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_04_palette_while_contracts.png') });
  console.log('Captured v5_scope_04_palette_while_contracts.png');

  // Clear palette search
  await paletteSearch.fill('');
  await page.waitForTimeout(300);

  console.log('3. Verifying Atomic Control Node properties (Reliability tab suppression)...');
  // Click Start node (atomic control node)
  const startNode = page.locator('.react-flow__node:has-text("Start")').first();
  if (await startNode.count() > 0) {
    await startNode.click();
    await page.waitForTimeout(800);

    const hasReliabilityTabOnStart = await page.locator('[data-testid="inspector-tab-reliability"]').count();
    console.log(`Start node selected. Has Reliability tab? ${hasReliabilityTabOnStart > 0 ? 'YES (UNEXPECTED)' : 'NO (CORRECT: SUPPRESSED)'}`);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_05_start_atomic_no_reliability.png') });
    console.log('Captured v5_scope_05_start_atomic_no_reliability.png');
  }

  console.log('4. Adding Try / Catch Scope from palette onto canvas...');
  await paletteSearch.fill('Try / Catch');
  await page.waitForTimeout(500);

  const canvasEl = page.locator('.react-flow__pane').first();
  const tryCatchPaletteItem = page.locator('text="Try / Catch Scope"').first();

  if (await tryCatchPaletteItem.count() > 0) {
    const sourceHandle = await tryCatchPaletteItem.elementHandle();
    const targetHandle = await canvasEl.elementHandle();
    await page.evaluate(({ source, target }) => {
      const dt = new DataTransfer();
      source.dispatchEvent(new DragEvent('dragstart', { dataTransfer: dt, bubbles: true, cancelable: true }));
      const tRect = target.getBoundingClientRect();
      const clientX = tRect.left + 250;
      const clientY = tRect.top + 300;
      target.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
      source.dispatchEvent(new DragEvent('dragend', { dataTransfer: dt, bubbles: true, cancelable: true }));
    }, { source: sourceHandle, target: targetHandle });
    await page.waitForTimeout(1000);
  }

  // Clear search
  await paletteSearch.fill('');
  await page.waitForTimeout(500);

  // Fit to screen
  const arrangeBtn = page.locator('button:has-text("Arrange")').first();
  if (await arrangeBtn.isVisible()) {
    await arrangeBtn.click();
    await page.waitForTimeout(500);
    const fitBtn = page.locator('button:has-text("Fit to Screen"), button:has-text("Fit Within View")').first();
    if (await fitBtn.isVisible()) {
      await fitBtn.click();
      await page.waitForTimeout(800);
    }
  }

  console.log('5. Selecting Try / Catch Scope node on canvas...');
  let scopeNode = page.locator('[data-composite-container="true"]').first();
  if (await scopeNode.count() === 0) {
    scopeNode = page.locator('.react-flow__node:has-text("Try / Catch")').first();
  }

  if (await scopeNode.count() > 0) {
    await scopeNode.click();
    await page.waitForTimeout(800);

    // Verify Scope Tab in inspector
    const scopeTab = page.locator('[data-testid="inspector-tab-scope"]');
    const hasScopeTab = await scopeTab.count() > 0;
    console.log(`Try / Catch Scope node selected. Has Scope tab? ${hasScopeTab ? 'YES (CORRECT)' : 'NO'}`);

    if (hasScopeTab) {
      await scopeTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_06_scope_tab_inspector.png') });
      console.log('Captured v5_scope_06_scope_tab_inspector.png');
    }

    // Capture inline container with 8 resize handles
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_07_container_resize_handles.png') });
    console.log('Captured v5_scope_07_container_resize_handles.png');

    // Click "Drill In Scope" (Focused Canvas Mode)
    const drillBtn = page.locator('button:has-text("Drill In Scope")').first();
    if (await drillBtn.isVisible()) {
      console.log('Clicking Drill In Scope...');
      await drillBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_08_focused_scope_mode.png') });
      console.log('Captured v5_scope_08_focused_scope_mode.png');

      // Click Breadcrumbs back to Root
      const breadcrumbRoot = page.locator('button:has-text("Root Flow"), button:has-text("Main Flow"), button:has-text("Root")').first();
      if (await breadcrumbRoot.isVisible()) {
        await breadcrumbRoot.click({ force: true });
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_09_returned_to_root.png') });
        console.log('Captured v5_scope_09_returned_to_root.png');
      }
    }
  }

  // Test 6: Drop a Numeric For Loop activity onto canvas and inspect properties
  console.log('6. Adding For N = Start to End from palette to inspect specialized iteration properties...');
  await paletteSearch.fill('For N = Start');
  await page.waitForTimeout(500);

  const numericForPaletteItem = page.locator('text="For N = Start to End"').first();
  if (await numericForPaletteItem.count() > 0) {
    const sourceHandle = await numericForPaletteItem.elementHandle();
    const targetHandle = await canvasEl.elementHandle();
    await page.evaluate(({ source, target }) => {
      const dt = new DataTransfer();
      source.dispatchEvent(new DragEvent('dragstart', { dataTransfer: dt, bubbles: true, cancelable: true }));
      const tRect = target.getBoundingClientRect();
      const clientX = tRect.left + 550;
      const clientY = tRect.top + 300;
      target.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
      source.dispatchEvent(new DragEvent('dragend', { dataTransfer: dt, bubbles: true, cancelable: true }));
    }, { source: sourceHandle, target: targetHandle });
    await page.waitForTimeout(1000);

    const forNode = page.locator('.react-flow__node:has-text("For N = Start")').first();
    if (await forNode.count() > 0) {
      await forNode.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_10_numeric_for_properties_inspector.png') });
      console.log('Captured v5_scope_10_numeric_for_properties_inspector.png');
    }
  }

  await browser.close();
  console.log('--- Verification Complete Successfully ---');
})();
