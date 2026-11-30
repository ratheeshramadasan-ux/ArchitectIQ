const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const screenshotsDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Create two nodes and connect them if no edges exist
  let edges = page.locator('.react-flow__edge');
  if (await edges.count() === 0) {
    console.log('Adding nodes and connecting them...');
    // Drop Start node
    const startItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
    if (await startItem.isVisible()) await startItem.click();
    await page.waitForTimeout(500);

    // Drop Message Box node
    const msgItem = page.locator('[data-testid="palette-item-MESSAGE_BOX"]').first();
    if (await msgItem.isVisible()) await msgItem.click();
    await page.waitForTimeout(500);

    // Dispatch connection event
    await page.evaluate(() => {
      const nodes = window.__FLOW_STUDIO_NODES || [];
      window.dispatchEvent(new CustomEvent('architectiq:create_edge', {
        detail: {
          id: 'e-test-1',
          source: 'node-start',
          target: 'node-msg',
          sourceHandle: 'handle-right',
          targetHandle: 'handle-left',
        }
      }));
    });
    await page.waitForTimeout(1000);
  }

  // Capture clean resting state
  const restingScreenshotPath = path.join(screenshotsDir, 'aiq_v44_64_connector_resting_clean_no_overlay.png');
  await page.screenshot({ path: restingScreenshotPath });
  console.log('Resting screenshot saved:', restingScreenshotPath);

  // Check that the permanent overlay toolbar is NOT shown in resting state
  const permanentBadge = page.locator('[data-testid^="connector-badge-"]:not([data-testid*="resting"])');
  console.log('Permanent badge count in resting state:', await permanentBadge.count());

  await browser.close();
}

run().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
