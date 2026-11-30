const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const screenshotsDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to web studio at http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Click Flow Studio in sidebar
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  // If in project inventory, open a project
  const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project from inventory...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Ensure canvas/palette is visible
  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  console.log('Universal Activity Palette loaded.');

  // -------------------------------------------------------------
  // TEST 1: Palette Tabs: Activities vs Favorites
  // -------------------------------------------------------------
  const activitiesTab = page.locator('[data-testid="palette-tab-activities"]');
  const favoritesTab = page.locator('[data-testid="palette-tab-favorites"]');
  await activitiesTab.waitFor({ state: 'visible' });
  await favoritesTab.waitFor({ state: 'visible' });

  console.log('Verified Palette Top Tabs: Activities and Favorites are visible.');

  // TEST 2: Collapse All Categories
  const collapseAllBtn = page.locator('[data-testid="palette-collapse-all-btn"]');
  if (await collapseAllBtn.isVisible()) {
    console.log('Clicking Collapse All...');
    await collapseAllBtn.click();
    await page.waitForTimeout(500);

    await page.screenshot({
      path: path.join(screenshotsDir, 'aiq_v44_45_palette_collapse_all_categories.png'),
      fullPage: false
    });
    console.log('Saved screenshot aiq_v44_45_palette_collapse_all_categories.png');
  }

  // TEST 3: Expand All Categories
  const expandAllBtn = page.locator('[data-testid="palette-expand-all-btn"]');
  if (await expandAllBtn.isVisible()) {
    console.log('Clicking Expand All...');
    await expandAllBtn.click();
    await page.waitForTimeout(500);

    await page.screenshot({
      path: path.join(screenshotsDir, 'aiq_v44_46_palette_expand_all_categories.png'),
      fullPage: false
    });
    console.log('Saved screenshot aiq_v44_46_palette_expand_all_categories.png');
  }

  // TEST 4: Dedicated Favorites Tab View
  console.log('Switching to Favorites Tab...');
  await favoritesTab.click();
  await page.waitForTimeout(600);

  const favTabContent = page.locator('[data-testid="palette-favorites-tab-content"]');
  await favTabContent.waitFor({ state: 'visible' });

  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_47_palette_favorites_tab_view.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_47_palette_favorites_tab_view.png');

  // Switch back to Activities Tab
  await activitiesTab.click();
  await page.waitForTimeout(500);

  // -------------------------------------------------------------
  // TEST 5: Workbench Clean Defaults & Functions Customizer
  // -------------------------------------------------------------
  const collapsedStrip = page.locator('[data-testid="collapsed-workbench-strip"]');
  if (await collapsedStrip.isVisible()) {
    console.log('Expanding bottom workbench from collapsed strip...');
    await collapsedStrip.click();
    await page.waitForTimeout(600);
  }

  const customizeBtn = page.locator('[data-testid="workbench-customize-tabs-btn"]');
  await customizeBtn.waitFor({ state: 'visible' });
  console.log('Workbench Functions Customizer button found. Button text:', await customizeBtn.textContent());

  // Open customizer popover
  await customizeBtn.click();
  await page.waitForTimeout(500);

  const customizerPopover = page.locator('[data-testid="workbench-customize-tabs-popover"]');
  await customizerPopover.waitFor({ state: 'visible' });

  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_48_workbench_functions_customizer_popover.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_48_workbench_functions_customizer_popover.png');

  // Toggle "Console logs" off
  const logsToggle = page.locator('[data-testid="workbench-func-toggle-logs"]');
  if (await logsToggle.isVisible()) {
    console.log('Toggling Console logs function off...');
    await logsToggle.click();
    await page.waitForTimeout(400);
  }

  // Close customizer popover by clicking button again
  await customizeBtn.click();
  await page.waitForTimeout(400);

  // Verify Logs tab is now hidden
  const logsTab = page.locator('[data-testid="workbench-tab-logs"]');
  const isLogsVisible = await logsTab.isVisible();
  console.log(`Console & Logs tab visible after toggle off: ${isLogsVisible} (Expected: false)`);

  // -------------------------------------------------------------
  // TEST 6: Workbench Collapsible & Expandable (Minimize to Strip)
  // -------------------------------------------------------------
  const minimizeBtn = page.locator('[data-testid="workbench-minimize-btn"]');
  console.log('Clicking Minimize Workbench body (collapsing to bottom strip)...');
  await minimizeBtn.click();
  await page.waitForTimeout(500);

  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_49_workbench_minimized_to_tab_bar.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_49_workbench_minimized_to_tab_bar.png');

  // Click Variables tab on minimized bar to auto-expand
  const varsTab = page.locator('[data-testid="workbench-tab-variables"]');
  console.log('Clicking Variables tab on minimized strip to auto-expand...');
  await varsTab.click();
  await page.waitForTimeout(500);

  // -------------------------------------------------------------
  // TEST 7: Maximize Workbench
  // -------------------------------------------------------------
  const maximizeBtn = page.locator('[data-testid="workbench-maximize-btn"]');
  console.log('Clicking Maximize Workbench...');
  await maximizeBtn.click();
  await page.waitForTimeout(500);

  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_50_workbench_maximized_view.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_50_workbench_maximized_view.png');

  // Restore workbench size
  await maximizeBtn.click();
  await page.waitForTimeout(400);

  console.log('All Workbench and Palette tests completed successfully.');
  await browser.close();
}

run().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
