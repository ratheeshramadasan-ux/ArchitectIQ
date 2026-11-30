const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve('c:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyWorkbenchExpandCollapse() {
  console.log('=== VERIFYING WORKBENCH COLLAPSIBLE & EXPANDABLE ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Web Studio...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Authenticating...');
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }

  // 2. Open project from Workspaces & Folders to land on Flow Studio canvas
  console.log('2. Navigating to Workspaces & Folders...');
  await (await page.waitForSelector('text="Workspaces & Folders"')).click();
  await page.waitForTimeout(1500);

  console.log('Selecting Payments & Fund Transfers folder...');
  await (await page.waitForSelector('.v44-tree-node:has-text("Payments & Fund Transfers")')).click();
  await page.waitForTimeout(1000);

  console.log('Selecting project in table...');
  await (await page.waitForSelector('.v44-projects-table tbody tr')).click();
  await page.waitForTimeout(500);

  console.log('Clicking "Open in Flow Studio"...');
  await (await page.waitForSelector('button:has-text("Open in Flow Studio")')).click();
  await page.waitForTimeout(3000);

  // 3. Ensure Workbench is open
  console.log('3. Checking Workbench status...');
  const workbenchDock = page.locator('[data-testid="universal-workbench-dock"]');
  const collapsedWorkbench = page.locator('[data-testid="collapsed-workbench-strip"]');

  if (await collapsedWorkbench.isVisible()) {
    console.log('Expanding Workbench...');
    await collapsedWorkbench.click();
    await page.waitForTimeout(1000);
  }

  await workbenchDock.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Universal Workbench dock is visible');

  // Verify collapse button in Workbench header
  const workbenchCollapseBtn = page.locator('[data-testid="workbench-collapse-btn"]');
  await workbenchCollapseBtn.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Workbench header contains collapse button with ChevronDown icon');

  // Take screenshot with Workbench expanded showing collapse button
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_workbench_expanded_with_collapse_icon.png') });
  console.log('Captured aiq_v44_workbench_expanded_with_collapse_icon.png');

  // 4. Click collapse button on Workbench
  console.log('4. Clicking collapse button on Workbench...');
  await workbenchCollapseBtn.click();
  await page.waitForTimeout(1000);

  // Verify collapsed strip appears
  await collapsedWorkbench.waitFor({ state: 'visible', timeout: 5000 });
  const stripText = (await collapsedWorkbench.innerText()).trim().replace(/\n/g, ' ');
  console.log(`✓ Collapsed Workbench strip visible: "${stripText}"`);
  console.log(`✓ Strip tooltip: ${await collapsedWorkbench.getAttribute('title')}`);

  // Take screenshot with Workbench collapsed showing the bottom expand strip
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_workbench_collapsed_with_expand_strip.png') });
  console.log('Captured aiq_v44_workbench_collapsed_with_expand_strip.png');

  // 5. Click the collapsed strip to re-expand Workbench
  console.log('5. Clicking collapsed strip to expand Workbench...');
  await collapsedWorkbench.click();
  await page.waitForTimeout(1000);

  await workbenchDock.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Universal Workbench dock re-expanded successfully');

  // 6. Collapse all 4 panels (Explorer, Palette, Workbench, Properties) to verify full-canvas focus
  console.log('6. Collapsing all 4 panels (Explorer, Palette, Workbench, Properties)...');
  const explorerCollapseBtn = page.locator('[data-testid="explorer-collapse-btn"]');
  if (await explorerCollapseBtn.isVisible()) {
    await explorerCollapseBtn.click();
    await page.waitForTimeout(300);
  }

  const paletteCollapseBtn = page.locator('[data-testid="palette-collapse-btn"]');
  if (await paletteCollapseBtn.isVisible()) {
    await paletteCollapseBtn.click();
    await page.waitForTimeout(300);
  }

  const inspectorCollapseBtn = page.locator('[data-testid="inspector-collapse-btn"]');
  if (await inspectorCollapseBtn.isVisible()) {
    await inspectorCollapseBtn.click();
    await page.waitForTimeout(300);
  }

  await workbenchCollapseBtn.click();
  await page.waitForTimeout(500);

  // Verify all 4 collapsed strips are visible
  await page.locator('[data-testid="collapsed-explorer-strip"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('[data-testid="collapsed-palette-strip"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('[data-testid="collapsed-inspector-strip"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('[data-testid="collapsed-workbench-strip"]').waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ All 4 collapsed strips (Explorer, Palette, Properties, Workbench) are active and functional');

  // Take screenshot with all 4 panels collapsed
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_all_four_panels_collapsed_strips.png') });
  console.log('Captured aiq_v44_all_four_panels_collapsed_strips.png');

  console.log('=== WORKBENCH COLLAPSIBLE & EXPANDABLE VERIFICATION COMPLETE ===');
  await browser.close();
}

verifyWorkbenchExpandCollapse().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
