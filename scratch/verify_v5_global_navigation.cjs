const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1500);

  // 1. Real Login
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in with valid credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // 2. Capture Expanded Navigation Overview with all 8 canonical groups
  console.log('Capturing v5_nav_expanded_overview.png...');
  await page.screenshot({ path: path.join(artifactDir, 'v5_nav_expanded_overview.png') });

  // 3. Test in-place Search for canonical destinations
  const searchInput = page.locator('.sidebar-search-input').first();
  if (await searchInput.isVisible()) {
    console.log('Testing in-place search for "temporal"...');
    await searchInput.fill('temporal');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(artifactDir, 'v5_nav_search_results.png') });
    console.log('Captured v5_nav_search_results.png');

    // Clear search
    await page.locator('.sidebar-search-clear-btn').first().click();
    await page.waitForTimeout(400);
  }

  // 4. Test Collapsed Icon Rail Mode
  console.log('Testing sidebar collapse toggle into icon rail...');
  const collapseToggle = page.locator('.sidebar-collapse-toggle-btn').first();
  await collapseToggle.click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(artifactDir, 'v5_nav_collapsed_rail.png') });
  console.log('Captured v5_nav_collapsed_rail.png');

  // 5. Test Flyout Popover on Hover in Collapsed Mode
  console.log('Hovering over Design & Development group icon...');
  const designGroupBtn = page.locator('.collapsed-nav-group-btn').nth(1);
  if (await designGroupBtn.isVisible()) {
    await designGroupBtn.hover();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(artifactDir, 'v5_nav_collapsed_flyout.png') });
    console.log('Captured v5_nav_collapsed_flyout.png');
  }

  // 6. Expand back to normal
  await collapseToggle.click();
  await page.waitForTimeout(600);

  // 7. Navigate to Flow Studio and open project canvas
  console.log('Navigating to Flow Studio...');
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  await page.screenshot({ path: path.join(artifactDir, 'v5_nav_flow_studio_verified.png') });
  console.log('Captured v5_nav_flow_studio_verified.png');

  await browser.close();
  console.log('All Global Navigation V5.0 captures completed successfully!');
})();
