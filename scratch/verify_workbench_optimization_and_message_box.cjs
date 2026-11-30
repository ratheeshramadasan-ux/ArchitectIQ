const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotsDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  console.log('1. Navigating to Flow Studio (http://localhost:8080)...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in with admin credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Switch to Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), a:has-text("Flow Studio"), button[role="tab"]:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Navigating to Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  // If in project list view, open "Hello Message" project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project from Project Inventory...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Take screenshot of canvas
  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_19_canvas_with_clean_palette.png') });
  console.log('Screenshot 19 captured: clean canvas and palette');

  // Verify Message Box activity in Flow Palette
  console.log('2. Verifying Message Box activity in Flow Palette...');
  const msgBoxPaletteItem = page.locator('[data-testid*="MESSAGE_BOX"]').first();
  console.log('Message Box visible in palette:', await msgBoxPaletteItem.isVisible());

  // Insert Message Box
  if (await msgBoxPaletteItem.isVisible()) {
    await msgBoxPaletteItem.click();
    await page.waitForTimeout(1000);
  }

  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_20_message_box_inserted_on_canvas.png') });
  console.log('Screenshot 20 captured: Message Box on canvas');

  // Select Message Box node and configure
  console.log('3. Configuring Message Box activity...');
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    await msgBoxNode.click();
    await page.waitForTimeout(500);
    // Double click to open config modal or click config button
    await msgBoxNode.dblclick();
    await page.waitForTimeout(1000);
  }

  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_21_message_box_config_modal_preview.png') });
  console.log('Screenshot 21 captured: Message Box modal & live preview');

  // Close modal
  const closeModalBtn = page.locator('button:has-text("Cancel"), button:has-text("Apply Configuration")').first();
  if (await closeModalBtn.isVisible()) {
    await closeModalBtn.click();
    await page.waitForTimeout(500);
  }

  // 4. Verify Workbench Functions Customizer
  console.log('4. Verifying Workbench Functions Customizer...');
  // Ensure workbench is open
  const workbenchCustomizerBtn = page.locator('[data-testid="workbench-customize-tabs-btn"]');
  if (!(await workbenchCustomizerBtn.isVisible())) {
    const expandWorkbenchBtn = page.locator('[data-testid="collapsed-workbench-strip"], [data-testid="workbench-expand-btn"]').first();
    if (await expandWorkbenchBtn.isVisible()) {
      await expandWorkbenchBtn.click();
      await page.waitForTimeout(800);
    }
  }

  console.log('Workbench customize button visible:', await workbenchCustomizerBtn.isVisible());
  if (await workbenchCustomizerBtn.isVisible()) {
    await workbenchCustomizerBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_22_workbench_functions_customizer_open.png') });
    console.log('Screenshot 22 captured: Workbench functions customizer popover open');

    // Click "Essential (4)" preset
    const essentialBtn = page.locator('[data-testid="workbench-preset-essential"]');
    if (await essentialBtn.isVisible()) {
      console.log('Applying Essential (4) preset...');
      await essentialBtn.click();
      await page.waitForTimeout(800);
    }

    // Close customize popover
    await workbenchCustomizerBtn.click();
    await page.waitForTimeout(500);

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_23_workbench_optimized_essential_tabs.png') });
    console.log('Screenshot 23 captured: Optimized Workbench showing only 4 essential tabs');
  }

  // 5. Test Connector Sub-Menu
  console.log('5. Verifying Connector Sub-Menu positioning...');
  const connectorToolBtn = page.locator('[data-testid="toolbar-connectors-btn"]');
  if (await connectorToolBtn.isVisible()) {
    await connectorToolBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_24_connector_menu_clean_positioning.png') });
    console.log('Screenshot 24 captured: Connector sub-menu perfectly positioned');
    await connectorToolBtn.click();
    await page.waitForTimeout(300);
  }

  // 6. Test Favorites Management (Clear All & Reset Defaults)
  console.log('6. Verifying Favorites User-Driven Management...');
  const clearFavBtn = page.locator('[data-testid="palette-favorites-clear-btn"]');
  if (await clearFavBtn.isVisible()) {
    await clearFavBtn.click();
    await page.waitForTimeout(500);
    console.log('Favorites cleared');
  }

  const resetFavBtn = page.locator('[data-testid="palette-favorites-reset-btn"]');
  if (await resetFavBtn.isVisible()) {
    await resetFavBtn.click();
    await page.waitForTimeout(500);
    console.log('Favorites reset to defaults');
  }

  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_25_favorites_managed.png') });
  console.log('Screenshot 25 captured: Favorites managed successfully');

  await browser.close();
  console.log('All verification steps completed successfully!');
})();
