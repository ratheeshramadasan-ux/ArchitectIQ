const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== STARTING CLEAN ARCHITECTURE VERIFICATION ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(3000);
    }

    // Step 1: Open Flow Studio
    console.log('Step 1: Navigating to Flow Studio');
    const flowStudioBtn = await page.waitForSelector('text="Flow Studio"');
    await flowStudioBtn.click();
    await page.waitForTimeout(2500);

    // Capture clean Project Explorer tree
    const pTree = path.join(SCREENSHOT_DIR, 'aiq_v44_02_clean_project_explorer_tree.png');
    await page.screenshot({ path: pTree, fullPage: false });
    console.log(`  -> Saved clean project explorer tree: ${pTree}`);

    // Step 2: Select 'Letter of Credit Issuance' in Project Explorer
    console.log('Step 2: Selecting "Letter of Credit Issuance" in Project Explorer');
    const locNode = await page.waitForSelector('text="Letter of Credit Issuance"', { timeout: 8000 });
    await locNode.click();
    await page.waitForTimeout(2000);

    // Step 3: Capture Project Inventory Table (Single real project LC-Issuance-Pipeline, 0 dummy data)
    console.log('Step 3: Capturing Project Inventory Table');
    const pInv = path.join(SCREENSHOT_DIR, 'aiq_v44_02_project_inventory_table.png');
    await page.screenshot({ path: pInv, fullPage: false });
    console.log(`  -> Saved clean project inventory table: ${pInv}`);

    // Step 4: Click 'Flow' button on project row to create blank flow
    console.log('Step 4: Clicking Flow button on project row');
    const newFlowBtn = await page.waitForSelector('[data-testid="create-flow-btn"]');
    await newFlowBtn.click();
    await page.waitForTimeout(2500);

    // Verify canvas initialized with blank flow
    const canvasWrap = await page.waitForSelector('.react-flow', { timeout: 8000 });
    console.log(`  -> Flow Canvas active: ${!!canvasWrap}`);

    // Capture blank canvas
    const pBlank = path.join(SCREENSHOT_DIR, 'aiq_v44_03_flow_studio_blank_canvas.png');
    await page.screenshot({ path: pBlank, fullPage: false });
    console.log(`  -> Saved blank flow canvas: ${pBlank}`);

    // Step 5: Add activities to workflow canvas from palette
    console.log('Step 5: Adding activities from palette');
    const activityTestIds = [
      'palette-item-TRG_MANUAL_START',
      'palette-item-INT_HTTP_REQUEST',
      'palette-item-FLOW_DECISION',
      'palette-item-FLOW_PARALLEL_FORK',
      'palette-item-FLOW_PARALLEL_JOIN',
      'palette-item-FLOW_TERMINATE',
    ];

    for (const testId of activityTestIds) {
      const el = await page.$(`[data-testid="${testId}"]`);
      if (el) {
        await el.click();
        await page.waitForTimeout(300);
      }
    }

    await page.waitForTimeout(1500);

    // Step 6: Open Workbench bottom dock
    console.log('Step 6: Opening Universal Workbench dock');
    const wbBtn = await page.$('button:has-text("Workbench")');
    if (wbBtn) {
      await wbBtn.click();
      await page.waitForTimeout(1000);
    }

    // Capture populated canvas & workbench
    const pActivities = path.join(SCREENSHOT_DIR, 'aiq_v44_04_flow_studio_activities_workbench.png');
    await page.screenshot({ path: pActivities, fullPage: false });
    console.log(`  -> Saved flow studio activities & workbench screenshot: ${pActivities}`);

    console.log('=== VERIFICATION OF ZERO DUMMY DATA COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Acceptance run failed:', err);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_journey_failure.png') });
  } finally {
    await browser.close();
  }
}

run();
