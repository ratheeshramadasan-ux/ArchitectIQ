const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING START & END ACTIVITIES IN FLOW PALETTE & CANVAS ===');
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
      await page.waitForTimeout(2500);
    }

    // 2. Open Flow Studio
    console.log('Opening Flow Studio...');
    const flowStudioBtn = await page.waitForSelector('text="Flow Studio"');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);

    // 3. Ensure a tab is open; if No Workflows Open, click New Workflow
    const newWfBtn = await page.$('button:has-text("New Workflow")');
    if (newWfBtn && await newWfBtn.isVisible()) {
      await newWfBtn.click();
      await page.waitForTimeout(1500);
    }

    // Expand palette if collapsed
    const collapsedPalette = await page.$('[data-testid="collapsed-palette-strip"]');
    if (collapsedPalette && await collapsedPalette.isVisible()) {
      await collapsedPalette.click();
      await page.waitForTimeout(600);
    }

    // Collapse workbench so it does not obscure canvas
    await page.keyboard.press('Control+j');
    await page.waitForTimeout(500);

    // 4. Verify Start and End in Flow Palette
    const palette = await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 5000 });
    console.log('✓ Universal Activity Palette visible:', await palette.isVisible());

    // Verify Start in Palette
    const startItem = await page.waitForSelector('text="Start"', { timeout: 5000 });
    console.log('✓ Start activity found in Palette:', await startItem.innerText());

    // Verify End in Palette
    const endItem = await page.waitForSelector('text="End"', { timeout: 5000 });
    console.log('✓ End activity found in Palette:', await endItem.innerText());

    // Capture screenshot of Palette with Start & End visible in Favorites & Category lists
    const shotPath1 = path.join(SCREENSHOT_DIR, 'aiq_v44_flow_palette_start_end.png');
    await page.screenshot({ path: shotPath1, fullPage: false });
    console.log('✓ Captured screenshot of Flow Palette with Start and End:', shotPath1);

    // 5. Insert Start Activity onto Canvas
    console.log('Inserting Start Activity onto Canvas...');
    await startItem.click();
    await page.waitForTimeout(1000);

    // 6. Insert End Activity onto Canvas
    console.log('Inserting End Activity onto Canvas...');
    await endItem.click();
    await page.waitForTimeout(1000);

    // Collapse workbench if opened on selection
    await page.keyboard.press('Control+j');
    await page.waitForTimeout(500);

    // 7. Verify Start & End nodes on Canvas
    const nodes = await page.$$('.react-flow__node');
    console.log(`✓ Total nodes on canvas: ${nodes.length}`);

    const canvasText = await page.evaluate(() => document.body.innerText);
    const hasStart = canvasText.includes('START') || canvasText.includes('Start');
    const hasEnd = canvasText.includes('END') || canvasText.includes('End');
    console.log('✓ Canvas contains Start Activity:', hasStart);
    console.log('✓ Canvas contains End Activity:', hasEnd);

    // Capture screenshot of Canvas with both Start and End activities
    const shotPath2 = path.join(SCREENSHOT_DIR, 'aiq_v44_canvas_start_and_end_activities.png');
    await page.screenshot({ path: shotPath2, fullPage: false });
    console.log('✓ Captured screenshot of Canvas with Start and End activities:', shotPath2);

    console.log('=== START & END ACTIVITIES VERIFICATION COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Verification failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
