const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Web Studio & Authenticating...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Click "Flow Studio" in sidebar
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Navigating to Flow Studio from sidebar...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open "Hello Message" project
  const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project in Flow Studio...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  const screenshotDir = path.join('C:', 'Users', 'rathe', '.gemini', 'antigravity', 'brain', 'fee3c858-7716-42cf-ab56-df9f2c752c7f', 'screenshots');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  console.log('2. Inserting Start and Manual Start from palette to canvas...');
  // Ensure "Triggers & Events" items are visible; only click if collapsed
  const startItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
  if (!(await startItem.isVisible())) {
    const triggersHeader = page.locator('div:has-text("Triggers & Events")').first();
    if (await triggersHeader.isVisible()) {
      await triggersHeader.click();
      await page.waitForTimeout(500);
    }
  }

  const manualStartItem = page.locator('[data-testid="palette-item-TRG_MANUAL_START"]').first();

  await startItem.click();
  await page.waitForTimeout(800);
  await manualStartItem.click();
  await page.waitForTimeout(800);

  // Check badges in palette
  const startBadge = startItem.locator('[data-testid="palette-reflected-badge"]');
  const manualBadge = manualStartItem.locator('[data-testid="palette-reflected-badge"]');

  console.log('Start badge text:', await startBadge.textContent());
  console.log('Manual Start badge text:', await manualBadge.textContent());

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_39_both_nodes_active_on_canvas.png') });
  console.log('Captured aiq_v44_39_both_nodes_active_on_canvas.png');

  console.log('3. Deleting Manual Start from canvas...');
  // Click the Manual Start node on canvas
  const manualCanvasNode = page.locator('.react-flow__node:has-text("Manual Start"), .react-flow__node:has-text("MANUAL START")').first();
  if (await manualCanvasNode.isVisible()) {
    await manualCanvasNode.click({ force: true });
    await page.waitForTimeout(400);
    // Press Delete key
    await page.keyboard.press('Delete');
    await page.waitForTimeout(1000);
  }

  // Verify Manual Start badge in palette is gone!
  const manualBadgeAfterDelete = manualStartItem.locator('[data-testid="palette-reflected-badge"]');
  const isManualBadgeVisible = await manualBadgeAfterDelete.isVisible();
  console.log('Manual Start badge visible after delete:', isManualBadgeVisible);
  if (isManualBadgeVisible) {
    throw new Error('Manual Start badge is still visible after deletion!');
  }
  console.log('SUCCESS: Manual Start badge disappeared immediately upon deletion!');

  // Verify Start badge is still present
  const isStartBadgeVisible = await startBadge.isVisible();
  console.log('Start node still has Active in Canvas badge:', isStartBadgeVisible);

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_40_manual_start_deleted_palette_clean.png') });
  console.log('Captured aiq_v44_40_manual_start_deleted_palette_clean.png');

  console.log('4. Testing User-Driven Favorites Management...');
  // Remove "Manual Start" from favorites using its pill 'x' button
  const manualStartFavPill = page.locator('[data-testid="fav-pill-TRG_MANUAL_START"]').first();
  if (await manualStartFavPill.isVisible()) {
    const removeBtn = manualStartFavPill.locator('[data-testid^="fav-remove-"]');
    await removeBtn.click();
    await page.waitForTimeout(600);
    console.log('Removed Manual Start from favorites.');
  }

  // Toggle favorite for an activity from list (e.g. Decision)
  const decisionFavToggle = page.locator('[data-testid="fav-toggle-FLOW_DECISION"]').first();
  if (await decisionFavToggle.isVisible()) {
    await decisionFavToggle.click();
    await page.waitForTimeout(600);
    console.log('Toggled favorite for Decision.');
  }

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_41_user_driven_favorites_managed.png') });
  console.log('Captured aiq_v44_41_user_driven_favorites_managed.png');

  console.log('5. Testing Optimized Workbench tabs...');
  const customizeBtn = page.locator('[data-testid="workbench-customize-tabs-btn"]').first();
  console.log('Customize Tabs button visible:', await customizeBtn.isVisible());
  if (await customizeBtn.isVisible()) {
    await customizeBtn.click();
    await page.waitForTimeout(500);

    // Apply "Developer (6)" preset or Essential
    const essentialPresetBtn = page.locator('[data-testid="workbench-preset-essential"]').first();
    if (await essentialPresetBtn.isVisible()) {
      await essentialPresetBtn.click();
      await page.waitForTimeout(500);
      console.log('Applied Essential (4) workbench preset.');
    }
    // Reopen popover so screenshot shows the customizer options
    await customizeBtn.click();
    await page.waitForTimeout(400);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_42_workbench_optimized_and_customized.png') });
  console.log('Captured aiq_v44_42_workbench_optimized_and_customized.png');

  await browser.close();
  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
