const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING CENTER PANEL CLICK COLLAPSES PROPERTIES AND FLOW PALETTE ===');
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

    // 3. Ensure a workflow tab is active with Palette and Properties visible
    console.log('Verifying initial workflow canvas state...');
    // If on "No Workflows Open", click New Workflow
    const newWfBtn = await page.$('button:has-text("New Workflow")');
    if (newWfBtn && await newWfBtn.isVisible()) {
      await newWfBtn.click();
      await page.waitForTimeout(1500);
    }

    // If palette is collapsed, click the collapsed rail to expand it
    const collapsedPaletteStrip = await page.$('[data-testid="collapsed-palette-strip"]');
    if (collapsedPaletteStrip && await collapsedPaletteStrip.isVisible()) {
      await collapsedPaletteStrip.click();
      await page.waitForTimeout(500);
    }

    // If inspector is collapsed, click the collapsed rail to expand it
    const collapsedInspectorStrip = await page.$('[data-testid="collapsed-inspector-strip"]');
    if (collapsedInspectorStrip && await collapsedInspectorStrip.isVisible()) {
      await collapsedInspectorStrip.click();
      await page.waitForTimeout(500);
    }

    // Verify both are currently visible
    const fullPalette = await page.waitForSelector('[data-testid="universal-activity-palette-panel"]', { timeout: 4000 });
    const fullInspector = await page.waitForSelector('[data-testid="universal-properties-inspector-dock"]', { timeout: 4000 });
    console.log('✓ Palette is open:', await fullPalette.isVisible());
    console.log('✓ Inspector is open:', await fullInspector.isVisible());

    // 4. Click on the center panel / canvas background without selecting any activity/object
    console.log('Clicking on the center panel canvas background without selecting any activity/object...');
    const centerCanvas = await page.waitForSelector('[data-testid="center-editor-container"]', { timeout: 5000 });
    const box = await centerCanvas.boundingBox();
    if (box) {
      // Click near center-bottom of canvas where there are no nodes
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    } else {
      await centerCanvas.click();
    }
    await page.waitForTimeout(1000);

    // 5. Verify that BOTH Flow Palette and Properties are now COLLAPSED
    console.log('Verifying Flow Palette and Properties collapsed into strips...');
    const paletteRailAfterClick = await page.waitForSelector('[data-testid="collapsed-palette-strip"]', { timeout: 4000 });
    const inspectorRailAfterClick = await page.waitForSelector('[data-testid="collapsed-inspector-strip"]', { timeout: 4000 });
    const isPaletteRailVisible = await paletteRailAfterClick.isVisible();
    const isInspectorRailVisible = await inspectorRailAfterClick.isVisible();

    console.log('✓ Flow Palette collapsed strip visible after center click:', isPaletteRailVisible);
    console.log('✓ Properties Inspector collapsed strip visible after center click:', isInspectorRailVisible);

    const fullPaletteAfter = await page.$('[data-testid="universal-activity-palette-panel"]');
    const fullInspectorAfter = await page.$('[data-testid="universal-properties-inspector-dock"]');
    console.log('✓ Full Palette panel hidden:', fullPaletteAfter === null || !await fullPaletteAfter.isVisible());
    console.log('✓ Full Inspector dock hidden:', fullInspectorAfter === null || !await fullInspectorAfter.isVisible());

    // 6. Capture screenshot
    const shotPath = path.join(SCREENSHOT_DIR, 'aiq_v44_center_click_collapses_panels.png');
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log('✓ Captured screenshot of collapsed panels after center click:', shotPath);

    // 7. Verify clicking an activity in canvas or palette re-expands panels
    console.log('Clicking an activity to verify panels re-expand on selection...');
    // Click collapsed palette rail
    await paletteRailAfterClick.click();
    await page.waitForTimeout(600);
    // Click an activity in palette to insert/select
    const item = await page.waitForSelector('text="Manual Start"', { timeout: 5000 });
    await item.click();
    await page.waitForTimeout(800);

    // Verify properties and palette are open
    const inspectorReopened = await page.waitForSelector('[data-testid="universal-properties-inspector-dock"]', { timeout: 4000 });
    console.log('✓ Properties Inspector re-expanded on activity selection:', await inspectorReopened.isVisible());

    // 8. Click center canvas background again -> verify it collapses both again
    console.log('Clicking canvas background again to verify deselection and collapse...');
    const box2 = await centerCanvas.boundingBox();
    if (box2) {
      await page.mouse.click(box2.x + box2.width * 0.7, box2.y + box2.height * 0.7);
    }
    await page.waitForTimeout(1000);

    const paletteCollapsedAgain = await page.waitForSelector('[data-testid="collapsed-palette-strip"]', { timeout: 4000 });
    const inspectorCollapsedAgain = await page.waitForSelector('[data-testid="collapsed-inspector-strip"]', { timeout: 4000 });
    console.log('✓ Palette collapsed again on canvas click:', await paletteCollapsedAgain.isVisible());
    console.log('✓ Inspector collapsed again on canvas click:', await inspectorCollapsedAgain.isVisible());

    // 9. Also verify "No Workflows Open" center screen click
    console.log('Testing "No Workflows Open" center click behavior...');
    const closeTabBtn = await page.waitForSelector('button[title="Close tab"]', { timeout: 4000 });
    await closeTabBtn.click();
    await page.waitForTimeout(1000);

    // Manually expand palette & inspector in empty state if user opened them
    const emptyPaletteStrip = await page.waitForSelector('[data-testid="collapsed-palette-strip"]', { timeout: 4000 });
    await emptyPaletteStrip.click();
    const emptyInspectorStrip = await page.waitForSelector('[data-testid="collapsed-inspector-strip"]', { timeout: 4000 });
    await emptyInspectorStrip.click();
    await page.waitForTimeout(600);

    // Now click the center empty canvas
    console.log('Clicking empty center panel area...');
    const emptyCanvas = await page.waitForSelector('[data-testid="no-workflows-empty-canvas"]', { timeout: 4000 });
    const emptyBox = await emptyCanvas.boundingBox();
    if (emptyBox) {
      // Click on background, away from buttons
      await page.mouse.click(emptyBox.x + emptyBox.width / 2, emptyBox.y + emptyBox.height * 0.2);
    }
    await page.waitForTimeout(1000);

    const emptyPaletteRail = await page.waitForSelector('[data-testid="collapsed-palette-strip"]', { timeout: 4000 });
    const emptyInspectorRail = await page.waitForSelector('[data-testid="collapsed-inspector-strip"]', { timeout: 4000 });
    console.log('✓ Flow Palette collapsed after empty center panel click:', await emptyPaletteRail.isVisible());
    console.log('✓ Properties Inspector collapsed after empty center panel click:', await emptyInspectorRail.isVisible());

    // Capture screenshot of empty canvas with collapsed panels
    const shotPath2 = path.join(SCREENSHOT_DIR, 'aiq_v44_empty_canvas_center_click_collapsed.png');
    await page.screenshot({ path: shotPath2, fullPage: false });
    console.log('✓ Captured screenshot of empty canvas with collapsed panels:', shotPath2);

    console.log('=== ALL CENTER CLICK COLLAPSE VERIFICATIONS PASSED ===');
  } catch (err) {
    console.error('Verification failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
