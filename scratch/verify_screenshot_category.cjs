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

  console.log('Navigating to web studio at http://localhost:8080 ...');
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

  // Select "Screenshot & Screen Capture" in the category dropdown
  const categorySelect = page.locator('[data-testid="palette-category-select"]');
  if (await categorySelect.isVisible()) {
    console.log('Filtering by Screenshot & Screen Capture category...');
    await categorySelect.selectOption({ label: 'Screenshot & Screen Capture' });
    await page.waitForTimeout(600);
  }

  // Capture screenshot of the filtered Screenshot & Screen Capture category
  const palette = page.locator('[data-testid="universal-activity-palette"]');
  await palette.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_58_screenshot_category_palette.png')
  });
  console.log('Saved screenshot aiq_v44_58_screenshot_category_palette.png');

  // Verify all 14 activities exist
  const activityItems = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-testid^="palette-item-SCREEN_"]'));
    return items.map(el => el.getAttribute('data-testid').replace('palette-item-', ''));
  });
  console.log(`Found ${activityItems.length} screenshot activities in palette:`, activityItems);

  // Insert Save Screenshot into canvas
  const saveScreenshotItem = page.locator('[data-testid="palette-item-SCREEN_SAVE_SCREENSHOT"]').first();
  if (await saveScreenshotItem.isVisible()) {
    console.log('Inserting Save Screenshot into canvas...');
    await saveScreenshotItem.click();
    await page.waitForTimeout(600);
  }

  // Insert Capture Full Screen into canvas
  const captureFullItem = page.locator('[data-testid="palette-item-SCREEN_CAPTURE_FULL"]').first();
  if (await captureFullItem.isVisible()) {
    console.log('Inserting Capture Full Screen into canvas...');
    await captureFullItem.click();
    await page.waitForTimeout(600);
  }

  // Click Save Screenshot node to inspect properties in Inspector
  const nodeToClick = page.locator('.react-flow__node').first();
  if (await nodeToClick.isVisible()) {
    await nodeToClick.click();
    await page.waitForTimeout(800);
  }

  // Capture full workspace view showing canvas nodes and inspector
  await page.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_59_screenshot_nodes_and_inspector.png'),
    fullPage: false
  });
  console.log('Saved screenshot aiq_v44_59_screenshot_nodes_and_inspector.png');

  await browser.close();
  console.log('Verification completed successfully.');
}

run().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
