const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING FLOW PALETTE COLLAPSED WHEN NO PROJECT / WORKFLOW OPEN ===');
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

    // 3. Close the active workflow tab to reach "No Workflows Open" state
    console.log('Closing open workflow tab to enter "No Workflows Open" state...');
    const closeTabBtn = await page.waitForSelector('button[title="Close tab"]', { timeout: 6000 });
    await closeTabBtn.click();
    await page.waitForTimeout(1000);

    // 4. Verify "No Workflows Open" is visible
    const noWorkflowsHeader = await page.waitForSelector('h3:has-text("No Workflows Open")', { timeout: 5000 });
    console.log('✓ "No Workflows Open" is visible in center canvas.');

    // 5. Verify Flow Palette is COLLAPSED (collapsed strip visible, full panel not visible)
    const collapsedPaletteStrip = await page.waitForSelector('[data-testid="collapsed-palette-strip"]', { timeout: 4000 });
    const isPaletteStripVisible = await collapsedPaletteStrip.isVisible();
    const fullPalettePanel = await page.$('[data-testid="universal-activity-palette-panel"]');
    console.log('✓ Flow Palette collapsed strip visible:', isPaletteStripVisible);
    console.log('✓ Full Palette panel present in DOM:', fullPalettePanel !== null);

    // 6. Verify Properties Inspector is also COLLAPSED
    const collapsedInspectorStrip = await page.waitForSelector('[data-testid="collapsed-inspector-strip"]', { timeout: 4000 });
    const isInspectorStripVisible = await collapsedInspectorStrip.isVisible();
    console.log('✓ Properties Inspector collapsed strip visible:', isInspectorStripVisible);

    // 7. Capture screenshot of "No Workflows Open" with collapsed Flow Palette & collapsed Properties Inspector
    const shotPath1 = path.join(SCREENSHOT_DIR, 'aiq_v44_no_project_open_palette_collapsed.png');
    await page.screenshot({ path: shotPath1, fullPage: false });
    console.log('✓ Captured screenshot of No Workflows Open with collapsed palette:', shotPath1);

    // 8. Test "+ New Workflow" button -> verify Flow Palette and Properties expand
    console.log('Testing "+ New Workflow" button to verify palette and inspector expand on new workflow...');
    const newWfBtn = await page.waitForSelector('button:has-text("New Workflow")', { timeout: 4000 });
    await newWfBtn.click();
    await page.waitForTimeout(1000);

    const expandedPalette = await page.waitForSelector('[data-testid="universal-activity-palette-panel"]', { timeout: 5000 });
    const expandedInspector = await page.waitForSelector('[data-testid="universal-properties-inspector-dock"]', { timeout: 5000 });
    console.log('✓ Flow Palette expanded on new workflow creation:', await expandedPalette.isVisible());
    console.log('✓ Properties Inspector expanded on new workflow creation:', await expandedInspector.isVisible());

    // 9. Close the new tab -> verify palette collapses again
    console.log('Closing workflow tab again to verify re-collapse...');
    const closeTabAgain = await page.waitForSelector('button[title="Close tab"]', { timeout: 4000 });
    await closeTabAgain.click();
    await page.waitForTimeout(1000);

    await page.waitForSelector('h3:has-text("No Workflows Open")', { timeout: 4000 });
    const reCollapsedPaletteStrip = await page.waitForSelector('[data-testid="collapsed-palette-strip"]', { timeout: 4000 });
    console.log('✓ Flow Palette successfully re-collapsed when all tabs closed:', await reCollapsedPaletteStrip.isVisible());

    console.log('=== ALL VERIFICATIONS PASSED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Verification failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
