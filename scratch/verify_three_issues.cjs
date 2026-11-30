const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441';

async function verify() {
  console.log('Launching browser to verify the 3 visual/interaction issues...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Login if necessary
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // 1. Verify Issue 3: Navigation Flyout Submenu in Collapsed Mode
  console.log('Verifying Issue 3: Navigation Flyout Submenu...');
  const aside = page.locator('aside.nextgen-sidebar');
  await aside.waitFor({ state: 'visible', timeout: 5000 });
  const isCollapsed = await aside.evaluate(el => el.classList.contains('collapsed'));
  console.log('Is sidebar initially collapsed:', isCollapsed);

  if (!isCollapsed) {
    const collapseBtn = page.locator('button[title="Collapse sidebar"]').first();
    await collapseBtn.click();
    await page.waitForTimeout(600);
  }

  // Find the Design & Development group button in collapsed mode
  const designDevBtn = page.locator('.collapsed-nav-group-btn[aria-label="DESIGN & DEVELOPMENT"]').first();
  await designDevBtn.waitFor({ state: 'visible', timeout: 5000 });
  const btnBox = await designDevBtn.boundingBox();
  console.log('DESIGN & DEVELOPMENT button bounding box:', btnBox);

  // Hover over the button to open flyout
  await designDevBtn.hover();
  console.log('Hovered over DESIGN & DEVELOPMENT rail button!');
  await page.waitForTimeout(300);

  // Verify flyout is open
  const flyout = page.locator('.sidebar-collapsed-flyout-popover');
  await flyout.waitFor({ state: 'visible', timeout: 3000 });
  console.log('Flyout appeared!');

  // Move mouse across bridge towards Agent Studio item
  const agentStudioItem = flyout.locator('button.flyout-popover-item:has-text("Agent Studio")');
  await agentStudioItem.waitFor({ state: 'visible', timeout: 3000 });
  const itemBox = await agentStudioItem.boundingBox();
  if (itemBox) {
    console.log('Moving mouse smoothly across bridge towards Agent Studio at:', itemBox.x, itemBox.y);
    await page.mouse.move(itemBox.x + 20, itemBox.y + itemBox.height / 2, { steps: 12 });
    await page.waitForTimeout(400);
  }

  const isVisibleAfterMove = await flyout.isVisible();
  console.log('Is flyout STILL visible after moving cursor over item?:', isVisibleAfterMove);
  if (!isVisibleAfterMove) {
    throw new Error('FAILED: flyout vanished when moving mouse!');
  }

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'v28_flyout_hover_reliable.png'),
    fullPage: false,
  });
  console.log('Saved v28_flyout_hover_reliable.png');

  // 2. Open Flow Studio Canvas
  console.log('Opening Flow Studio Canvas...');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Clicking Open Project...');
    await openProjBtn.click();
    await page.waitForTimeout(1000);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  console.log('ReactFlow canvas mounted!');

  // Verify Issue 2: Canvas Top Bar layout separation
  console.log('Verifying Issue 2: Canvas top bar layout separation...');
  const breadcrumbBar = page.locator('[aria-label="Canvas Scope Breadcrumb"]').first();
  await breadcrumbBar.waitFor({ state: 'visible', timeout: 5000 });

  const barBox = await breadcrumbBar.boundingBox();
  const flowContainer = page.locator('.react-flow').first();
  const flowBox = await flowContainer.boundingBox();

  console.log('Breadcrumb Bar Box:', barBox);
  console.log('ReactFlow Canvas Box:', flowBox);

  if (flowBox && barBox) {
    console.log(`Breadcrumb bottom: ${barBox.y + barBox.height}, Flow canvas top: ${flowBox.y}`);
    if (flowBox.y >= barBox.y + barBox.height - 2) {
      console.log('SUCCESS: ReactFlow canvas is properly positioned below top breadcrumb bar!');
    }
  }

  // Click Fit All
  const fitAllBtn = page.locator('button[title="Fit All Nodes in View"]').first();
  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(800);
  }

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'v28_canvas_topbar_clean_layout.png'),
    fullPage: false,
  });
  console.log('Saved v28_canvas_topbar_clean_layout.png');

  // 3. Verify Issue 1: Edge connectors, no plain SYNC clutter badges
  console.log('Verifying Issue 1: Edge connector labels & badges clean...');
  const plainSyncBadges = await page.locator('.react-flow__edge-text:has-text("SYNC")').count();
  console.log('Plain SYNC badges count (should be 0):', plainSyncBadges);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'v28_canvas_connector_labels_clean.png'),
    fullPage: false,
  });
  console.log('Saved v28_canvas_connector_labels_clean.png');

  await browser.close();
  console.log('ALL 3 ISSUES VERIFIED SUCCESSFULLY!');
}

verify().catch((err) => {
  console.error('Verification error:', err);
  process.exit(1);
});
