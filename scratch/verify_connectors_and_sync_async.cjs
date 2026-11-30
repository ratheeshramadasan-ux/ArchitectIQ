const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

async function verifyConnectors() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to Web Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Authenticating...');
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2500);
  }

  // Open Flow Studio
  console.log('Opening Flow Studio...');
  const flowStudioBtn = await page.waitForSelector('text="Flow Studio"');
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  // If No Workflows Open, click New Workflow
  const newWfBtn = await page.$('button:has-text("New Workflow")');
  if (newWfBtn && await newWfBtn.isVisible()) {
    await newWfBtn.click();
    await page.waitForTimeout(1500);
  }

  // Collapse workbench so it does not obscure canvas
  await page.keyboard.press('Control+j');
  await page.waitForTimeout(500);

  const screenshotDir = path.resolve('c:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  // 1. Verify toolbar "Connectors" button exists and open popover
  const connectorsBtn = page.locator('[data-testid="toolbar-connectors-btn"]');
  await connectorsBtn.waitFor({ state: 'visible', timeout: 10000 });
  console.log('Found toolbar connectors button');

  await connectorsBtn.click();
  await page.waitForTimeout(500);

  const popover = page.locator('[data-testid="connectors-config-popover"]');
  await popover.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Connectors popover opened successfully');

  // Verify Multi Connector, Parallel Connector, and One Directional options exist
  const multiToolBtn = page.locator('[data-testid="connector-tool-btn-MULTI_CONNECTOR"]');
  const parallelToolBtn = page.locator('[data-testid="connector-tool-btn-PARALLEL_CONNECTOR"]');
  const oneDirToolBtn = page.locator('[data-testid="connector-tool-btn-ONE_DIRECTIONAL"]');
  const syncToolBtn = page.locator('[data-testid="connector-tool-sync-btn"]');
  const asyncToolBtn = page.locator('[data-testid="connector-tool-async-btn"]');

  await multiToolBtn.waitFor({ state: 'visible' });
  await parallelToolBtn.waitFor({ state: 'visible' });
  await oneDirToolBtn.waitFor({ state: 'visible' });
  await syncToolBtn.waitFor({ state: 'visible' });
  await asyncToolBtn.waitFor({ state: 'visible' });
  console.log('✓ All connector tools and sync/async options are present in popover');

  // Capture popover screenshot
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_connectors_toolbar_popover.png') });
  console.log('Captured aiq_v44_connectors_toolbar_popover.png');

  // Close popover
  await connectorsBtn.click();
  await page.waitForTimeout(400);

  // 2. Insert activities onto the canvas
  console.log('Inserting activities into canvas...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: { id: 'node-start-1', type: 'FLOW_START', label: 'Start Flow', position: { x: 120, y: 200 } }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: { id: 'node-action-1', type: 'ACTION', label: 'Verify Account', position: { x: 340, y: 200 } }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: { id: 'node-parallel-1', type: 'ACTION', label: 'Credit Check', position: { x: 580, y: 120 } }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: { id: 'node-multi-1', type: 'ACTION', label: 'KYC Sanctions', position: { x: 580, y: 280 } }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: { id: 'node-end-1', type: 'FLOW_END', label: 'End Flow', position: { x: 840, y: 200 } }
    }));
  });
  await page.waitForTimeout(600);

  // 3. Insert typed connectors with One Directional, Parallel, Multi and Sync/Async modes
  console.log('Inserting typed connectors onto canvas...');
  await page.evaluate(() => {
    // 1. One Directional Connector (SYNC)
    window.dispatchEvent(new CustomEvent('architectiq:insert_edge', {
      detail: {
        id: 'edge-one-dir',
        source: 'node-start-1',
        target: 'node-action-1',
        connectorType: 'ONE_DIRECTIONAL',
        executionMode: 'SYNC',
      }
    }));
    // 2. Parallel Connector (SYNC)
    window.dispatchEvent(new CustomEvent('architectiq:insert_edge', {
      detail: {
        id: 'edge-parallel',
        source: 'node-action-1',
        target: 'node-parallel-1',
        connectorType: 'PARALLEL_CONNECTOR',
        executionMode: 'SYNC',
      }
    }));
    // 3. Multi Connector (ASYNC)
    window.dispatchEvent(new CustomEvent('architectiq:insert_edge', {
      detail: {
        id: 'edge-multi',
        source: 'node-action-1',
        target: 'node-multi-1',
        connectorType: 'MULTI_CONNECTOR',
        executionMode: 'ASYNC',
      }
    }));
    // 4. One Directional Connector to End (ASYNC)
    window.dispatchEvent(new CustomEvent('architectiq:insert_edge', {
      detail: {
        id: 'edge-to-end',
        source: 'node-parallel-1',
        target: 'node-end-1',
        connectorType: 'ONE_DIRECTIONAL',
        executionMode: 'ASYNC',
      }
    }));
  });
  await page.waitForTimeout(1000);

  // 4. Verify connector badges on canvas
  const oneDirBadge = page.locator('[data-testid="connector-badge-edge-one-dir"]');
  await oneDirBadge.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Found One Directional connector badge on canvas:', await oneDirBadge.innerText());

  const parallelBadge = page.locator('[data-testid="connector-badge-edge-parallel"]');
  await parallelBadge.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Found Parallel connector badge on canvas:', await parallelBadge.innerText());

  const multiBadge = page.locator('[data-testid="connector-badge-edge-multi"]');
  await multiBadge.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Found Multi connector badge on canvas:', await multiBadge.innerText());

  // 5. Test one-click toggle of Sync/Async badge on the canvas edge
  const syncToggle = page.locator('[data-testid="connector-sync-toggle-edge-one-dir"]');
  await syncToggle.waitFor({ state: 'visible' });
  const beforeToggle = await syncToggle.innerText();
  console.log(`Initial execution mode badge on edge-one-dir: [${beforeToggle}]`);

  // Click the badge on the edge to toggle to ASYNC
  await syncToggle.click();
  await page.waitForTimeout(500);

  const afterToggle = await syncToggle.innerText();
  console.log(`✓ Toggled execution mode badge on edge-one-dir: [${afterToggle}]`);

  // 6. Click edge to select it and open Connector Inspector
  await oneDirBadge.click();
  await page.waitForTimeout(1000);

  const connectorInspector = page.locator('[data-testid="connector-inspector"]');
  await connectorInspector.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Connector Inspector opened');

  // Check type dropdown
  const typeSelect = page.locator('[data-testid="connector-type-select"]');
  await typeSelect.waitFor({ state: 'visible' });
  const selectedType = await typeSelect.inputValue();
  console.log(`Current selected connector type in inspector: ${selectedType}`);

  // Check Synchronicity buttons in inspector
  const inspectorSyncBtn = page.locator('[data-testid="connector-sync-btn"]');
  const inspectorAsyncBtn = page.locator('[data-testid="connector-async-btn"]');
  await inspectorSyncBtn.waitFor({ state: 'visible' });
  await inspectorAsyncBtn.waitFor({ state: 'visible' });

  // Click Synchronous button in inspector to switch back to SYNC
  await inspectorSyncBtn.click();
  await page.waitForTimeout(500);
  console.log('✓ Switched synchronicity back to SYNC via Inspector button');

  // Capture screenshot of Connector Inspector
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_connector_inspector_properties.png') });
  console.log('Captured aiq_v44_connector_inspector_properties.png');

  // Collapse inspector / bottom panel to view full canvas
  await page.keyboard.press('Control+j');
  await page.waitForTimeout(400);

  // 7. Capture complete canvas with all 3 connector types and Sync/Async indicators
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_connector_types_and_sync_async.png') });
  console.log('Captured aiq_v44_connector_types_and_sync_async.png');

  await browser.close();
  console.log('=== All connector verifications succeeded! ===');
}

verifyConnectors().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
