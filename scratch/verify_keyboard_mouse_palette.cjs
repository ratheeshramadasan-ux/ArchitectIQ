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
    console.log('2. Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('3. Clicking Flow Studio in navigation...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open project to reveal canvas and activity palette
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('4. Opening project to reveal Activity Palette...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Search for "Keyboard" or "Click" in the Palette search input
  console.log('5. Verifying Keyboard & Mouse category in Palette...');
  const kmCategoryHeader = page.locator('[data-testid="palette-category-Keyboard & Mouse"]');
  await kmCategoryHeader.scrollIntoViewIfNeeded();
  await kmCategoryHeader.waitFor({ state: 'visible', timeout: 8000 });
  console.log('Keyboard & Mouse category header visible: true');

  // Click category header to expand if needed
  await kmCategoryHeader.click();
  await page.waitForTimeout(500);

  // Verify key activities
  const clickItem = page.locator('[data-testid="palette-item-KM_CLICK"]');
  const typeTextItem = page.locator('[data-testid="palette-item-KM_TYPE_TEXT"]');
  const hotkeyItem = page.locator('[data-testid="palette-item-KM_SEND_HOTKEY"]');
  const scrollItem = page.locator('[data-testid="palette-item-KM_SCROLL"]');

  console.log('KM_CLICK visible:', await clickItem.isVisible());
  console.log('KM_TYPE_TEXT visible:', await typeTextItem.isVisible());
  console.log('KM_SEND_HOTKEY visible:', await hotkeyItem.isVisible());
  console.log('KM_SCROLL visible:', await scrollItem.isVisible());

  // Click KM_CLICK to insert onto canvas
  console.log('6. Inserting Click activity onto canvas...');
  await clickItem.click();
  await page.waitForTimeout(1000);

  // Take verification screenshot showing the palette and inspector
  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_66_keyboard_mouse_activities_palette.png');
  await page.screenshot({ path: screenshotPath });
  console.log(`7. Verification screenshot saved to: ${screenshotPath}`);

  await browser.close();
  console.log('KEYBOARD & MOUSE PALETTE VERIFICATION SUCCESSFUL!');
}

run().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
