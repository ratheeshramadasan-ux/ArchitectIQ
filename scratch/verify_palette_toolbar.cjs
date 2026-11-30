const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080 ...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1500);

  // 1. Real Login if on login page
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in with valid credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // 2. Navigate to Flow Studio if not already there
  console.log('Checking for Flow Studio...');
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Clicking Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Clicking Open Project...');
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  // 3. Locate Palette Panel
  const palettePanel = page.locator('[data-testid="universal-activity-palette-panel"]').first();
  await palettePanel.waitFor({ state: 'visible', timeout: 8000 });

  const paletteBox = await palettePanel.boundingBox();
  console.log('Palette panel bounding box:', paletteBox);

  // Full screenshot
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_palette_toolbar_clean.png') });
  console.log('Saved v5_palette_toolbar_clean.png');

  // Closeup of palette top / categories toolbar
  if (paletteBox) {
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'v5_palette_toolbar_closeup.png'),
      clip: {
        x: paletteBox.x,
        y: paletteBox.y,
        width: paletteBox.width,
        height: Math.min(paletteBox.height, 350)
      }
    });
    console.log('Saved v5_palette_toolbar_closeup.png');
  }

  // Click Detail view icon button
  const detailBtn = page.locator('[data-testid="palette-view-detailed-btn"]').first();
  if (await detailBtn.count() > 0) {
    console.log('Clicking detailed view button...');
    await detailBtn.click();
    await page.waitForTimeout(500);
    if (paletteBox) {
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, 'v5_palette_toolbar_detailed_closeup.png'),
        clip: {
          x: paletteBox.x,
          y: paletteBox.y,
          width: paletteBox.width,
          height: Math.min(paletteBox.height, 350)
        }
      });
      console.log('Saved v5_palette_toolbar_detailed_closeup.png');
    }
  }

  // Click Collapse All icon button
  const collapseAllBtn = page.locator('[data-testid="palette-collapse-all-btn"]').first();
  if (await collapseAllBtn.count() > 0) {
    console.log('Clicking collapse all categories button...');
    await collapseAllBtn.click();
    await page.waitForTimeout(500);
    if (paletteBox) {
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, 'v5_palette_toolbar_collapsed_categories.png'),
        clip: {
          x: paletteBox.x,
          y: paletteBox.y,
          width: paletteBox.width,
          height: Math.min(paletteBox.height, 350)
        }
      });
      console.log('Saved v5_palette_toolbar_collapsed_categories.png');
    }
  }

  // Click Expand All icon button
  const expandAllBtn = page.locator('[data-testid="palette-expand-all-btn"]').first();
  if (await expandAllBtn.count() > 0) {
    console.log('Clicking expand all categories button...');
    await expandAllBtn.click();
    await page.waitForTimeout(500);
  }

  await browser.close();
  console.log('Verification completed successfully!');
})().catch(err => {
  console.error('Script failed:', err);
  process.exit(1);
});
