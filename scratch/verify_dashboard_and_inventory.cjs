const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== STARTING COMPLETE ACCEPTANCE JOURNEY ===');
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
      await page.waitForTimeout(2500);
    }

    // Step 1: Open Flow Studio
    console.log('Step 1: Navigating to Flow Studio');
    const flowStudioBtn = await page.waitForSelector('button:has-text("Flow Studio"), a:has-text("Flow Studio")');
    await flowStudioBtn.click();
    await page.waitForTimeout(2500);

    // Step 2: Select 'Letter of Credit Issuance' in Project Explorer
    console.log('Step 2: Selecting "Letter of Credit Issuance" in Project Explorer');
    const locNode = await page.waitForSelector('text="Letter of Credit Issuance"', { timeout: 8000 });
    await locNode.click();
    await page.waitForTimeout(2000);

    // Capture Project Inventory Table before creation
    const p1 = path.join(SCREENSHOT_DIR, 'aiq_v44_01_project_inventory_empty.png');
    await page.screenshot({ path: p1, fullPage: false });
    console.log(`  -> Saved empty inventory screenshot: ${p1}`);

    // Step 3: Create Project 'LC-Issuance-Pipeline'
    console.log('Step 3: Creating Project "LC-Issuance-Pipeline"');
    const createBtn = await page.waitForSelector('[data-testid="create-project-btn"], [data-testid="create-first-project-btn"]');
    await createBtn.click();
    await page.waitForTimeout(500);

    await page.fill('input[placeholder="e.g. LC-Issuance-Pipeline"]', 'LC-Issuance-Pipeline');
    await page.fill('textarea[placeholder="Business objective and scope of this automation project..."]', 'End-to-end orchestration for Letter of Credit verification, SWIFT MT700 ingestion, and disbursement approval.');
    await page.click('form button[type="submit"]');
    await page.waitForTimeout(2500);

    // Capture Project Inventory Table with created project
    const p2 = path.join(SCREENSHOT_DIR, 'aiq_v44_02_project_inventory_created.png');
    await page.screenshot({ path: p2, fullPage: false });
    console.log(`  -> Saved created inventory screenshot: ${p2}`);

    // Step 4: Click 'Flow' button on project row to create blank flow
    console.log('Step 4: Creating blank flow for project');
    const newFlowBtn = await page.waitForSelector('[data-testid="create-flow-btn"], button:has-text("Flow")');
    await newFlowBtn.click();
    await page.waitForTimeout(2000);

    // Step 5: Verify canvas initialized with blank flow
    console.log('Step 5: Verifying Flow Canvas');
    const canvasWrap = await page.waitForSelector('.react-flow', { timeout: 8000 });
    console.log(`  -> Flow Canvas active: ${!!canvasWrap}`);

    // Insert activities from activity palette
    console.log('Step 6: Adding activities to workflow canvas');
    const paletteItems = ['Start (Manual / Webhook)', 'HTTP / REST Request', 'Decision (Rule-Based)', 'Parallel Fork', 'Parallel Join', 'End'];
    for (const item of paletteItems) {
      const el = await page.$(`text="${item}"`);
      if (el) {
        await el.click();
        await page.waitForTimeout(300);
      }
    }

    // Capture populated canvas
    const p3 = path.join(SCREENSHOT_DIR, 'aiq_v44_03_flow_canvas_activities.png');
    await page.screenshot({ path: p3, fullPage: false });
    console.log(`  -> Saved flow canvas screenshot: ${p3}`);

    console.log('=== ACCEPTANCE JOURNEY COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Acceptance journey failed:', err);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_journey_failure.png') });
  } finally {
    await browser.close();
  }
}

run();
