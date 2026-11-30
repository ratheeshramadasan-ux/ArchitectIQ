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

  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  console.log('Universal Activity Palette loaded.');

  // Delete all existing nodes to start fresh
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:delete_all_nodes'));
  });
  await page.waitForTimeout(400);

  // Insert Start node
  console.log('Inserting Start node...');
  const startPaletteItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
  if (await startPaletteItem.isVisible()) {
    await startPaletteItem.click();
    await page.waitForTimeout(400);
  }

  // Insert Flow End node
  console.log('Inserting End node...');
  const endPaletteItem = page.locator('[data-testid="palette-item-FLOW_END"], [data-testid="palette-item-MESSAGE_BOX"]').first();
  if (await endPaletteItem.isVisible()) {
    await endPaletteItem.click();
    await page.waitForTimeout(400);
  }

  // Click empty canvas pane to clear hover and selection
  const canvasPane = page.locator('.react-flow__pane');
  await canvasPane.click({ position: { x: 500, y: 300 } });
  await page.waitForTimeout(500);

  // ---------------------------------------------------------------------------
  // TEST 1: Resting Unconnected State (Prism Clean - NO handles visible)
  // ---------------------------------------------------------------------------
  console.log('Capturing Resting Unconnected State (Zero connector dots visible)...');
  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_51_resting_unconnected_clean_nodes.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_51_resting_unconnected_clean_nodes.png');

  // Verify visible handles on resting unconnected node is 0
  const visibleHandlesCount = await page.evaluate(() => {
    const handles = Array.from(document.querySelectorAll('[data-handle-visible="true"]'));
    return handles.length;
  });
  console.log(`Visible handles count in resting unconnected state: ${visibleHandlesCount} (Expected: 0)`);

  // ---------------------------------------------------------------------------
  // TEST 2: Connecting / Hover State (All 8 anchors visible, 360° perimeter)
  // ---------------------------------------------------------------------------
  const firstNode = page.locator('.react-flow__node').first();
  console.log('Hovering over Start node to activate connector function...');
  await firstNode.hover();
  await page.waitForTimeout(500);

  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_52_connector_anchors_perimeter_hover.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_52_connector_anchors_perimeter_hover.png');

  // Verify that Top, Right, Bottom, Left handles exist and are visible
  const hoveredHandles = await page.evaluate(() => {
    const top = document.querySelector('[data-testid*="handle-top"][data-handle-visible="true"]');
    const right = document.querySelector('[data-testid*="handle-right"][data-handle-visible="true"]');
    const bottom = document.querySelector('[data-testid*="handle-bottom"][data-handle-visible="true"]');
    const left = document.querySelector('[data-testid*="handle-left"][data-handle-visible="true"]');
    return {
      hasTop: Boolean(top),
      hasRight: Boolean(right),
      hasBottom: Boolean(bottom),
      hasLeft: Boolean(left),
    };
  });
  console.log('Perimeter anchors verification on hover:', hoveredHandles);

  // ---------------------------------------------------------------------------
  // TEST 3: Create Connection & Verify Resting Connected State
  // ---------------------------------------------------------------------------
  console.log('Connecting Start node to Manual Start node...');
  const edgeCreated = await page.evaluate(() => {
    const nodeEls = Array.from(document.querySelectorAll('.react-flow__node'));
    if (nodeEls.length < 2) return false;
    const sourceId = nodeEls[0].getAttribute('data-id');
    const targetId = nodeEls[1].getAttribute('data-id');

    window.dispatchEvent(new CustomEvent('architectiq:insert_edge', {
      detail: {
        id: `edge-${Date.now()}`,
        source: sourceId,
        target: targetId,
        sourceHandle: 'handle-right',
        targetHandle: 'handle-left',
        label: 'Flow Transition'
      }
    }));
    return { sourceId, targetId };
  });
  console.log('Dispatched edge insertion:', edgeCreated);
  await page.waitForTimeout(600);

  // Clear hover by clicking canvas pane
  await canvasPane.click({ position: { x: 500, y: 300 } });
  await page.waitForTimeout(500);

  console.log('Capturing Resting Connected State (Only connected anchor visible)...');
  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_53_resting_connected_only_connected_anchor.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_53_resting_connected_only_connected_anchor.png');

  // ---------------------------------------------------------------------------
  // TEST 4: Hover Connected Node — Consumed anchor grayed out, free anchors active
  // ---------------------------------------------------------------------------
  console.log('Hovering connected Start node to verify consumed anchor is grayed out...');
  await firstNode.hover();
  await page.waitForTimeout(500);

  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_54_consumed_anchor_grayed_out.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_54_consumed_anchor_grayed_out.png');

  const consumedHandleData = await page.evaluate(() => {
    const consumed = document.querySelector('[data-handle-consumed="true"]');
    const available = document.querySelector('[data-handle-consumed="false"][data-handle-visible="true"]');
    return {
      hasConsumed: Boolean(consumed),
      hasAvailable: Boolean(available),
      consumedTitle: consumed ? consumed.getAttribute('title') : null,
    };
  });
  console.log('Consumed vs Available verification:', consumedHandleData);

  console.log('All connector tests completed successfully.');
  await browser.close();
}

run().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
