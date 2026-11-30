const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING PROJECT VIEW COLLAPSED FLOW PALETTE & PROPERTIES ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    // 1. Navigate & Authenticate
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      console.log('Authenticating...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(3000);
    }

    // 2. Open Flow Studio
    console.log('Opening Flow Studio...');
    const flowStudioBtn = await page.waitForSelector('text="Flow Studio"');
    await flowStudioBtn.click();
    await page.waitForTimeout(2500);

    // 3. Locate and click Bank Guarantees folder in Project Explorer
    console.log('Clicking "Bank Guarantees" folder in Project Explorer...');
    const bgFolder = await page.waitForSelector('text="Bank Guarantees"', { timeout: 8000 });
    await bgFolder.click();
    await page.waitForTimeout(1200);

    // 4. Verify Project View is visible in Center Panel
    console.log('Verifying Project View / FolderProjectInventoryView is visible...');
    const projectView = await page.waitForSelector('[data-testid="folder-project-inventory-view"]', { timeout: 6000 });
    console.log('✓ Project View table is visible in center panel.');

    // 5. Verify Flow Palette is COLLAPSED
    const palettePanel = await page.$('[data-testid="universal-activity-palette-panel"]');
    const collapsedPaletteStrip = await page.$('[data-testid="collapsed-palette-strip"]');
    console.log('Flow Palette Status:');
    console.log('  -> Full 260px Palette panel visible:', !!palettePanel);
    console.log('  -> Sleek Collapsed Palette Strip visible:', !!collapsedPaletteStrip);

    // 6. Verify Properties Inspector is COLLAPSED
    const inspectorDock = await page.$('[data-testid="universal-properties-inspector-dock"]');
    const collapsedInspectorStrip = await page.$('[data-testid="collapsed-inspector-strip"]');
    console.log('Properties Inspector Status:');
    console.log('  -> Full 320px Inspector dock visible:', !!inspectorDock);
    console.log('  -> Sleek Collapsed Inspector Strip visible:', !!collapsedInspectorStrip);

    if (palettePanel || inspectorDock) {
      throw new Error('FAIL: Flow Palette or Properties is not collapsed in Project View!');
    }
    if (!collapsedPaletteStrip || !collapsedInspectorStrip) {
      throw new Error('FAIL: Collapsed strips are missing!');
    }

    // Capture screenshot of Project View with collapsed Flow Palette and Properties
    const shotPath = path.join(SCREENSHOT_DIR, 'aiq_v44_project_view_collapsed_palette_properties.png');
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log('✓ Captured screenshot of Project View with collapsed panels:', shotPath);

    // 7. Verify expanding Palette on demand by clicking collapsed strip
    console.log('Testing expanding Flow Palette on demand...');
    await collapsedPaletteStrip.click();
    await page.waitForTimeout(500);

    const reExpandedPalette = await page.waitForSelector('[data-testid="universal-activity-palette-panel"]', { timeout: 3000 });
    console.log('✓ Flow Palette expands cleanly upon clicking collapsed strip.');

    // Collapse it again using the collapse button in palette header
    const paletteCollapseBtn = await page.$('button[title="Collapse Activity Palette"]');
    if (paletteCollapseBtn) {
      await paletteCollapseBtn.click();
      await page.waitForTimeout(500);
      const collapsedAgain = await page.$('[data-testid="collapsed-palette-strip"]');
      console.log('✓ Flow Palette collapses back into rail on clicking collapse button:', !!collapsedAgain);
    }

    console.log('\n=== VERIFICATION FINISHED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Verification failed:', err);
    const errPath = path.join(SCREENSHOT_DIR, 'aiq_project_view_collapse_err.png');
    await page.screenshot({ path: errPath, fullPage: false }).catch(() => {});
  } finally {
    await browser.close();
  }
}

run();
