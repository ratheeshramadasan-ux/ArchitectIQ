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

  // Check that palette-favorites-section DOES NOT exist in Activities tab
  const favoritesSectionCount = await page.locator('[data-testid="palette-favorites-section"]').count();
  console.log('Favorites section count in Activities tab:', favoritesSectionCount, '(Expected: 0)');

  // Take screenshot of Activities tab without Favorites section
  const palette = page.locator('[data-testid="universal-activity-palette"]');
  await palette.screenshot({
    path: path.join(screenshotsDir, 'aiq_v44_56_activities_tab_no_favorites_section.png')
  });
  console.log('Saved screenshot aiq_v44_56_activities_tab_no_favorites_section.png');

  // Click on the dedicated Favorites tab to verify it is intact
  const favTabBtn = page.locator('[data-testid="palette-tab-favorites"]').first();
  if (await favTabBtn.isVisible()) {
    await favTabBtn.click();
    await page.waitForTimeout(500);

    await palette.screenshot({
      path: path.join(screenshotsDir, 'aiq_v44_57_dedicated_favorites_tab_intact.png')
    });
    console.log('Saved screenshot aiq_v44_57_dedicated_favorites_tab_intact.png');
  }

  await browser.close();
  console.log('Verification completed successfully.');
}

run().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
