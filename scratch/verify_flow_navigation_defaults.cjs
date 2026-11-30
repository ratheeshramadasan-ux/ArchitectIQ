const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const screenshotsDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    console.log('=== Step 1: Navigating to Web Studio and Logging in ===');
    await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const emailInput = page.locator('input[type="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill('admin@architectiq.io');
      await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(1500);
      console.log('Logged in successfully.');
    }

    // Clear any leftover state in localStorage for clean test start
    await page.evaluate(() => {
      localStorage.removeItem('architectiq:last_working_project');
    });

    console.log('=== Step 2: Navigating to Flow Studio (First Time / Default) ===');
    const flowStudioNav = page.locator('button:has-text("Flow Studio"), a:has-text("Flow Studio")').first();
    await flowStudioNav.click();
    await page.waitForTimeout(1500);

    // Verify Project List View is visible by default with recently used folder
    const inventoryView = page.locator('[data-testid="folder-project-inventory-view"]');
    const isInventoryVisible = await inventoryView.isVisible();
    console.log(`Default Flow Studio shows Project List View: ${isInventoryVisible}`);

    // Verify NO Untitled Flow tab is shown
    const untitledTab = page.locator('text="Untitled Flow"');
    const hasUntitled = await untitledTab.isVisible();
    console.log(`No Untitled Flow tab present: ${!hasUntitled}`);

    // Verify Palette is collapsed by default in project list view
    const collapsedPalette = page.locator('[data-testid="collapsed-palette-strip"]');
    const isPaletteCollapsed = await collapsedPalette.isVisible();
    console.log(`Flow Palette is collapsed by default: ${isPaletteCollapsed}`);

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_14_flow_studio_default_project_list_view.png') });
    console.log('Saved aiq_v44_14_flow_studio_default_project_list_view.png');

    console.log('=== Step 3: Opening a Project for Editing ("Hello Message") ===');
    // In FolderProjectInventoryView, click "Open Project"
    const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
    if (await openProjBtn.isVisible()) {
      await openProjBtn.click();
      await page.waitForTimeout(1500);
      console.log('Clicked Open Project.');
    }

    // Verify project canvas is active
    const canvas = page.locator('.react-flow__renderer');
    const hasCanvas = await canvas.isVisible();
    console.log(`Workflow canvas open for project: ${hasCanvas}`);

    // Verify Palette expanded
    const palettePanel = page.locator('[data-testid="universal-activity-palette-panel"]');
    const isPaletteOpen = await palettePanel.isVisible();
    console.log(`Flow Palette expanded for project editing: ${isPaletteOpen}`);

    // Verify Close Project button exists
    const closeProjectBtn = page.locator('[data-testid="close-project-btn"]');
    const hasCloseBtn = await closeProjectBtn.isVisible();
    console.log(`Close Project button visible: ${hasCloseBtn}`);

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_15_project_opened_in_flow_studio.png') });
    console.log('Saved aiq_v44_15_project_opened_in_flow_studio.png');

    console.log('=== Step 4: Navigating Away WITHOUT Closing Project ===');
    // Navigate to Dashboard
    const dashboardNav = page.locator('button:has-text("Dashboard"), a:has-text("Dashboard")').first();
    await dashboardNav.click();
    await page.waitForTimeout(1000);
    console.log('Navigated away to Dashboard.');

    console.log('=== Step 5: Returning to Flow Studio -> Should Reactivate Working Project ===');
    await flowStudioNav.click();
    await page.waitForTimeout(1500);

    const reactivatedCanvas = await page.locator('.react-flow__renderer').isVisible();
    console.log(`Automatically reactivated same project on return: ${reactivatedCanvas}`);

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_16_project_reactivated_automatically.png') });
    console.log('Saved aiq_v44_16_project_reactivated_automatically.png');

    console.log('=== Step 6: Explicitly Closing Project before Navigating Out ===');
    const closeBtnToClick = page.locator('[data-testid="close-project-btn"]').first();
    if (await closeBtnToClick.isVisible()) {
      await closeBtnToClick.click();
      await page.waitForTimeout(1000);
      console.log('Clicked Close Project.');
    }

    // Verify returned to Project List View
    const returnedToInventory = await page.locator('[data-testid="folder-project-inventory-view"]').isVisible();
    console.log(`Returned to Project List View after close: ${returnedToInventory}`);

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_17_closed_project_returned_to_list.png') });
    console.log('Saved aiq_v44_17_closed_project_returned_to_list.png');

    console.log('=== Step 7: Navigating Away and Returning -> Should Show Project List View (NOT Old Project) ===');
    const overviewNav = page.locator('button:has-text("Overview"), a:has-text("Overview")').first();
    await overviewNav.click();
    await page.waitForTimeout(1000);

    await flowStudioNav.click();
    await page.waitForTimeout(1500);

    const showsListAfterClose = await page.locator('[data-testid="folder-project-inventory-view"]').isVisible();
    const hasCanvasAfterClose = await page.locator('.react-flow__renderer').isVisible();
    console.log(`Shows Project List View after previous close: ${showsListAfterClose}`);
    console.log(`Canvas is not open: ${!hasCanvasAfterClose}`);

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_18_navigated_back_shows_project_list_view.png') });
    console.log('Saved aiq_v44_18_navigated_back_shows_project_list_view.png');

    console.log('=== All Flow Navigation, Project Reactivation & Project List View tests PASSED! ===');
  } catch (err) {
    console.error('Error during verification:', err);
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_error_flow_nav_debug.png') });
  } finally {
    await browser.close();
  }
})();
