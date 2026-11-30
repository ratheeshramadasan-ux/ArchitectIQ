const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  console.log('1. Loading Flow Studio canvas...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Check top bar and assert no orphan boxes
  const orphanBreadcrumbsCount = await page.locator('[data-testid="canvas-drilldown-breadcrumbs"]').count();
  console.log('Orphan breadcrumbs count (expected 0):', orphanBreadcrumbsCount);

  const topBar = page.locator('[data-testid="canvas-scope-breadcrumb-bar"]');
  console.log('Unified Top Bar visible:', await topBar.isVisible());

  // Check that controls are present in the top bar
  const mainCanvasBtn = page.locator('[data-testid="breadcrumb-main-canvas"]');
  console.log('Main Canvas button:', await mainCanvasBtn.isVisible());

  const compactModeBtn = page.locator('[data-testid="canvas-mode-btn-compact"]');
  console.log('Compact mode button inside top bar:', await compactModeBtn.isVisible());

  const fitAllBtn = page.locator('[data-testid="btn-scope-fit-all"]');
  console.log('Fit All button inside top bar:', await fitAllBtn.isVisible());

  // Screenshot of the clean unified top bar and canvas
  const shot1 = path.join(artifactDir, 'v19_clean_top_bar.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Saved clean top bar screenshot to:', shot1);

  await browser.close();
  console.log('TOP BAR VERIFICATION FINISHED.');
})();
