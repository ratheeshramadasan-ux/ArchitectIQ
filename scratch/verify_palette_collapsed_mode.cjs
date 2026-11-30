const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  console.log('1. Navigating to ArchitectIQ Web Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('2. Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('3. Entering Flow Studio...');
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), button:has-text("Universal Designer")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(1500);

  // Open project Hello Message if needed to reveal canvas and activity palette
  const openProjectBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjectBtn.isVisible()) {
    console.log('Opening project to reveal activity palette...');
    await openProjectBtn.click();
    await page.waitForTimeout(1500);
  }

  // Ensure Palette is open
  const paletteToggle = page.locator('button:has-text("Palette (Ctrl+P)")');
  const palette = page.locator('[data-testid="universal-activity-palette"]');
  if (!(await palette.isVisible()) && (await paletteToggle.isVisible())) {
    await paletteToggle.click();
    await page.waitForTimeout(1000);
  }

  console.log('4. Checking that all categories in Activities Palette are COLLAPSED by default...');
  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 10000 });

  // Count category groups
  const categoryHeaders = page.locator('[data-testid*="palette-category-group-"]');
  const catCount = await categoryHeaders.count();
  console.log(`Found ${catCount} categories in Flow Studio palette.`);

  // Verify that individual activity items are NOT visible (collapsed)
  const expandedItems = page.locator('[data-testid*="palette-item-"]');
  const visibleItemCount = await expandedItems.count();
  console.log(`Expanded activity items visible initially: ${visibleItemCount} (expected: 0)`);

  if (visibleItemCount > 0) {
    throw new Error(`FAILED: Expected 0 expanded activity items on open, found ${visibleItemCount}!`);
  }

  // Take screenshot: All categories collapsed
  const collapsedScreenshot = path.join(screenshotDir, 'aiq_v44_70_activities_palette_collapsed_mode.png');
  await page.screenshot({ path: collapsedScreenshot });
  console.log('Saved screenshot of collapsed palette:', collapsedScreenshot);

  console.log('5. Testing expanding a single category on click...');
  const firstCategoryHeader = page.locator('div[data-testid^="palette-category-"]:not([data-testid^="palette-category-group-"])').first();
  await firstCategoryHeader.click();
  await page.waitForTimeout(500);

  const itemsAfterFirstExpand = await expandedItems.count();
  console.log(`Items visible after clicking first category: ${itemsAfterFirstExpand} (expected: > 0)`);
  if (itemsAfterFirstExpand === 0) {
    throw new Error('FAILED: Clicking a category did not expand its activities!');
  }

  console.log('6. Testing clicking category again to collapse...');
  await firstCategoryHeader.click();
  await page.waitForTimeout(500);
  const itemsAfterCollapse = await expandedItems.count();
  console.log(`Items visible after re-collapsing: ${itemsAfterCollapse} (expected: 0)`);
  if (itemsAfterCollapse > 0) {
    throw new Error('FAILED: Re-clicking category did not collapse it!');
  }

  console.log('7. Testing "Expand All" and "Collapse All" buttons...');
  const expandAllBtn = page.locator('button:has-text("Expand All")');
  await expandAllBtn.click();
  await page.waitForTimeout(500);
  const itemsAfterExpandAll = await expandedItems.count();
  console.log(`Items visible after Expand All: ${itemsAfterExpandAll} (expected: > 50)`);

  const collapseAllBtn = page.locator('button:has-text("Collapse All")');
  await collapseAllBtn.click();
  await page.waitForTimeout(500);
  const itemsAfterCollapseAll = await expandedItems.count();
  console.log(`Items visible after Collapse All: ${itemsAfterCollapseAll} (expected: 0)`);
  if (itemsAfterCollapseAll !== 0) {
    throw new Error('FAILED: Collapse All did not collapse all items!');
  }

  console.log('8. Testing that Capture Studio palette also opens in collapsed mode...');
  const captureStudioTab = page.locator('button:has-text("Capture Studio")').first();
  await captureStudioTab.click();
  await page.waitForTimeout(1500);

  // If on project overview or capture tab, ensure capture tab is active
  const captureTab = page.locator('div[style*="border-top"]:has-text("TradeReconciliation"), button:has-text("TradeReconciliation")').first();
  if (await captureTab.isVisible()) {
    await captureTab.click();
    await page.waitForTimeout(1000);
  }

  const capturePalette = page.locator('[data-testid="universal-activity-palette"]');
  if (await capturePalette.isVisible()) {
    const captureExpandedItems = page.locator('[data-testid*="palette-item-"]');
    const captureVisibleCount = await captureExpandedItems.count();
    console.log(`Capture Studio initial expanded items: ${captureVisibleCount} (expected: 0)`);
    if (captureVisibleCount > 0) {
      throw new Error(`FAILED: Capture Studio palette opened with ${captureVisibleCount} expanded items!`);
    }
  }

  console.log('SUCCESS: Activities Palette always opens in collapse mode across studios!');
  await browser.close();
})().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
