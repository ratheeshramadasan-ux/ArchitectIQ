const { chromium } = require('playwright');
const path = require('path');

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Ensure in Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), button:has-text("Universal Designer")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1200);
  }

  // If on folder inventory, open Hello Message project
  const openProjBtn = page.locator('[data-testid^="project-row-"] button:has-text("Open Project"), button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project...');
    await openProjBtn.click();
    await page.waitForTimeout(1200);
  }

  // Open Hello Message-Flow tab if in project overview
  const flowFileCard = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCard.isVisible()) {
    console.log('Clicking Hello Message-Flow file card...');
    await flowFileCard.click();
    await page.waitForTimeout(1500);
  }

  // Ensure Palette is open
  const paletteOpen = await page.locator('[data-testid="universal-palette"]').isVisible();
  if (!paletteOpen) {
    const paletteBtn = page.locator('button:has-text("Palette"), [title*="Palette"]').first();
    if (await paletteBtn.isVisible()) {
      await paletteBtn.click();
      await page.waitForTimeout(500);
    }
  }

  // Find existing Start node on canvas
  const startNode = page.locator('[data-testid^="node-card-"]').first();
  console.log('Start node visible:', await startNode.isVisible());
  if (await startNode.isVisible()) {
    await startNode.click();
    await page.waitForTimeout(400);
  }

  // Open Flow Control & Orchestration or Dialog category
  const dialogCatHeader = page.locator('div:has-text("Dialogs & User Prompts")').first();
  if (await dialogCatHeader.isVisible()) {
    await dialogCatHeader.click();
    await page.waitForTimeout(400);
  }

  // Click "Message Box" to insert
  const msgBoxItem = page.locator('[data-testid="palette-item-MSG_MESSAGE_BOX"], [data-testid*="palette-item-"]:has-text("Message Box")').first();
  if (await msgBoxItem.isVisible()) {
    console.log('Clicking Message Box activity...');
    await msgBoxItem.click();
    await page.waitForTimeout(1000);
  } else {
    // Alternatively click another activity if available
    console.log('Message box not in view, searching activities...');
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Message Box');
      await page.waitForTimeout(400);
      const searchItem = page.locator('[data-testid*="palette-item-"]').first();
      if (await searchItem.isVisible()) {
        await searchItem.click();
        await page.waitForTimeout(1000);
      }
    }
  }

  // Check how many nodes are on canvas
  const nodeCards = page.locator('[data-testid^="node-card-"]');
  const count = await nodeCards.count();
  console.log(`Canvas now has ${count} node cards.`);

  // Click on the empty pane to unselect anything and test resting state
  const canvasPane = page.locator('.react-flow__pane').first();
  if (await canvasPane.isVisible()) {
    await canvasPane.click({ position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
  }

  // Verify that resting state has NO persistent toolbar overlaying Start/MessageBox
  const badgeOverlay = page.locator('[data-testid^="connector-badge-"]');
  const badgeVisibleAtRest = await badgeOverlay.isVisible();
  console.log('Connector toolbar visible at resting state (should be false):', badgeVisibleAtRest);

  const screenshotDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  const screenshot1 = path.join(screenshotDir, 'aiq_v44_72_auto_aligned_nodes_clean_connector.png');
  await page.screenshot({ path: screenshot1 });
  console.log('Saved screenshot 1 to:', screenshot1);

  // 2. Test Studio Navigation: Click "Capture Studio" at top
  console.log('2. Testing Studio Switch to Capture Studio...');
  const captureStudioTab = page.locator('button:has-text("Capture Studio")').first();
  if (await captureStudioTab.isVisible()) {
    await captureStudioTab.click();
    await page.waitForTimeout(1500);
  }

  const screenshot2 = path.join(screenshotDir, 'aiq_v44_73_capture_studio_project_files_zero_dummy.png');
  await page.screenshot({ path: screenshot2 });
  console.log('Saved screenshot 2 to:', screenshot2);

  await browser.close();
  console.log('Verification finished successfully!');
}

main().catch(err => {
  console.error('Error running script:', err);
  process.exit(1);
});
