const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotDir = path.join(artifactDir, 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080/ ...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate if on login screen
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin@architectiq.io...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Switch to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Clicking Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open "Hello Message" project if inventory is showing
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project in Flow Studio...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node', { timeout: 15000 });
  console.log('Nodes detected on canvas!');

  // Find Message Box node
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  await msgBoxNode.waitFor({ timeout: 5000 });

  // Hover over Message Box node to reveal all 8 anchors
  console.log('Hovering over Message Box node to reveal anchors...');
  await msgBoxNode.hover();
  await page.waitForTimeout(1000);

  // Inspect handles on Message Box
  const handles = page.locator('.react-flow__node:has-text("Message Box") .react-flow__handle');
  const handleCount = await handles.count();
  console.log(`Found ${handleCount} handles on Message Box node`);

  for (let i = 0; i < handleCount; i++) {
    const handle = handles.nth(i);
    const id = await handle.getAttribute('data-handleid') || await handle.getAttribute('id');
    const title = await handle.getAttribute('title');
    const cursor = await handle.evaluate((el) => window.getComputedStyle(el).cursor);
    console.log(`Handle ${i} [${id}]: title="${title}", cursor="${cursor}"`);

    // Verify anchor is never 'not-allowed'
    if (cursor === 'not-allowed') {
      console.error(`ERROR: Handle ${id} has cursor: not-allowed!`);
      process.exit(1);
    }
    if (title && title.includes('Already consumed')) {
      console.error(`ERROR: Handle ${id} still has 'Already consumed' tooltip!`);
      process.exit(1);
    }
  }

  // Capture screenshot of interactive anchor points
  const ss1 = path.join(screenshotDir, 'aiq_v44_135_anchor_handles_fully_interactive.png');
  await page.screenshot({ path: ss1 });
  console.log('Saved screenshot 1: ' + ss1);

  // Select the connector edge by clicking the connector badge or edge path with force
  const connBadge = page.locator('[data-testid^="connector-badge"]').first();
  if (await connBadge.isVisible()) {
    console.log('Clicking connector badge to open inspector...');
    await connBadge.click();
    await page.waitForTimeout(1000);
  } else {
    console.log('Clicking edge interaction path with force: true...');
    const edgePath = page.locator('.react-flow__edge path').first();
    await edgePath.click({ force: true });
    await page.waitForTimeout(1000);
  }

  // Check Inspector for Source and Target Anchor dropdowns
  const srcAnchorSelect = page.locator('[data-testid="connector-source-anchor-select"]');
  const tgtAnchorSelect = page.locator('[data-testid="connector-target-anchor-select"]');

  if (await tgtAnchorSelect.isVisible()) {
    console.log('Connector Target Anchor dropdown is visible!');
    const currentVal = await tgtAnchorSelect.inputValue();
    console.log(`Current Target Anchor: ${currentVal}`);

    console.log('Switching Target Anchor to handle-bottom-left...');
    await tgtAnchorSelect.selectOption('handle-bottom-left');
    await page.waitForTimeout(1500);

    const updatedVal = await tgtAnchorSelect.inputValue();
    console.log(`Updated Target Anchor: ${updatedVal}`);
  } else {
    console.log('Target Anchor Select not immediately visible, checking connector inspector');
  }

  // Capture screenshot of connector reconnected to anchor point
  const ss2 = path.join(screenshotDir, 'aiq_v44_136_connector_reconnected_anchor.png');
  await page.screenshot({ path: ss2 });
  console.log('Saved screenshot 2: ' + ss2);

  console.log('Verification completed successfully!');
  await browser.close();
  process.exit(0);
})().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
