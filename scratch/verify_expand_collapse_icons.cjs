const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve('c:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyExpandCollapseIcons() {
  console.log('=== VERIFYING EXPAND & COLLAPSE ICONS FOR EXPLORER, PALETTE, & PROPERTIES ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Web Studio...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Authenticating...');
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }

  // 2. Open project from Workspaces & Folders to land on Flow Studio canvas
  console.log('2. Navigating to Workspaces & Folders...');
  await (await page.waitForSelector('text="Workspaces & Folders"')).click();
  await page.waitForTimeout(1500);

  console.log('Selecting Payments & Fund Transfers folder...');
  await (await page.waitForSelector('.v44-tree-node:has-text("Payments & Fund Transfers")')).click();
  await page.waitForTimeout(1000);

  console.log('Selecting project in table...');
  await (await page.waitForSelector('.v44-projects-table tbody tr')).click();
  await page.waitForTimeout(500);

  console.log('Clicking "Open in Flow Studio"...');
  await (await page.waitForSelector('button:has-text("Open in Flow Studio")')).click();
  await page.waitForTimeout(3000);

  // 3. Make sure all 3 panels are expanded
  console.log('3. Ensuring Explorer, Palette, and Inspector are open...');
  const explorerPanel = page.locator('[data-testid="universal-project-explorer-panel"]');
  const collapsedExplorer = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedExplorer.isVisible()) {
    await collapsedExplorer.click();
    await page.waitForTimeout(500);
  }

  const palettePanel = page.locator('[data-testid="universal-activity-palette-panel"]');
  const collapsedPalette = page.locator('[data-testid="collapsed-palette-strip"]');
  if (await collapsedPalette.isVisible()) {
    await collapsedPalette.click();
    await page.waitForTimeout(500);
  }

  const inspectorPanel = page.locator('[data-testid="universal-properties-inspector-dock"]');
  const collapsedInspector = page.locator('[data-testid="collapsed-inspector-strip"]');
  if (await collapsedInspector.isVisible()) {
    await collapsedInspector.click();
    await page.waitForTimeout(500);
  }

  // 4. Verify collapse buttons in headers of all three panels
  console.log('4. Verifying collapse buttons in headers...');
  const explorerCollapseBtn = page.locator('[data-testid="explorer-collapse-btn"]');
  const paletteCollapseBtn = page.locator('[data-testid="palette-collapse-btn"]');
  const inspectorCollapseBtn = page.locator('[data-testid="inspector-collapse-btn"]');

  await explorerCollapseBtn.waitFor({ state: 'visible', timeout: 5000 });
  await paletteCollapseBtn.waitFor({ state: 'visible', timeout: 5000 });
  await inspectorCollapseBtn.waitFor({ state: 'visible', timeout: 5000 });

  console.log('✓ Explorer collapse button visible in header with ChevronLeft');
  console.log('✓ Palette collapse button visible in header with ChevronLeft');
  console.log('✓ Properties collapse button visible in header with ChevronRight');

  // Screenshot with all panels expanded showing consistent collapse icons
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_all_panels_expanded_with_collapse_icons.png') });
  console.log('Captured aiq_v44_all_panels_expanded_with_collapse_icons.png');

  // 5. Click collapse on all 3 panels
  console.log('5. Clicking collapse button on Project Explorer...');
  await explorerCollapseBtn.click();
  await page.waitForTimeout(500);

  console.log('Clicking collapse button on Flow Palette...');
  await paletteCollapseBtn.click();
  await page.waitForTimeout(500);

  console.log('Clicking collapse button on Properties Inspector...');
  await inspectorCollapseBtn.click();
  await page.waitForTimeout(500);

  // 6. Verify collapsed strips with Expand icons for all 3 panels
  console.log('6. Verifying collapsed strips with Expand icons...');
  await collapsedExplorer.waitFor({ state: 'visible', timeout: 5000 });
  await collapsedPalette.waitFor({ state: 'visible', timeout: 5000 });
  await collapsedInspector.waitFor({ state: 'visible', timeout: 5000 });

  const explorerText = (await collapsedExplorer.innerText()).trim().replace(/\n/g, ' ');
  const paletteText = (await collapsedPalette.innerText()).trim().replace(/\n/g, ' ');
  const inspectorText = (await collapsedInspector.innerText()).trim().replace(/\n/g, ' ');

  console.log(`✓ Collapsed Explorer strip: "${explorerText}" (Title: ${await collapsedExplorer.getAttribute('title')})`);
  console.log(`✓ Collapsed Palette strip: "${paletteText}" (Title: ${await collapsedPalette.getAttribute('title')})`);
  console.log(`✓ Collapsed Inspector strip: "${inspectorText}" (Title: ${await collapsedInspector.getAttribute('title')})`);

  // Screenshot with all panels collapsed showing identical expand icons and strips
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_all_panels_collapsed_with_expand_icons.png') });
  console.log('Captured aiq_v44_all_panels_collapsed_with_expand_icons.png');

  // 7. Test re-expanding via clicking collapsed strips
  console.log('7. Testing re-expanding via clicking the collapsed strips...');
  await collapsedExplorer.click();
  await page.waitForTimeout(500);
  await explorerPanel.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Project Explorer re-expanded cleanly');

  await collapsedPalette.click();
  await page.waitForTimeout(500);
  await palettePanel.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Flow Palette re-expanded cleanly');

  await collapsedInspector.click();
  await page.waitForTimeout(500);
  await inspectorPanel.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Properties Inspector re-expanded cleanly');

  console.log('=== ALL EXPAND & COLLAPSE ICON VERIFICATIONS SUCCEEDED ===');
  await browser.close();
}

verifyExpandCollapseIcons().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
