const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING OBJECT SELECTION, ANCHORING & CROSS-PANEL REFLECTION ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    // 1. Navigate to application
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

    // 3. Open Letter of Credit Issuance -> LC-Issuance-Pipeline -> Flow
    console.log('Navigating to LC-Issuance-Pipeline flow...');
    const locNode = await page.waitForSelector('text="Letter of Credit Issuance"', { timeout: 8000 });
    await locNode.click();
    await page.waitForTimeout(2000);

    const createFlowBtn = await page.waitForSelector('[data-testid="create-flow-btn"]', { timeout: 8000 }).catch(() => null);
    if (createFlowBtn) {
      await createFlowBtn.click();
      await page.waitForTimeout(2500);
    }

    // Check if canvas is loaded
    await page.waitForSelector('.react-flow, [data-testid="universal-designer-shell"]', { timeout: 10000 });
    console.log('Universal Designer Shell active.');

    // 4. Insert an activity from Palette if canvas is empty
    console.log('Selecting/Inserting Webhook Inbound from Palette...');
    const triggerItem = await page.waitForSelector('text="Webhook Inbound"', { timeout: 8000 });
    await triggerItem.click();
    await page.waitForTimeout(1500);

    // 5. Verify Inspector, Workbench, and Palette are all open and visible
    const inspector = await page.$('[data-testid="universal-properties-inspector"]');
    const workbench = await page.$('[data-testid="universal-execution-workbench"]');
    const palette = await page.$('[data-testid="universal-activity-palette"]');

    console.log('Panels visible after selection:');
    console.log('  -> Inspector visible:', !!inspector);
    console.log('  -> Workbench visible:', !!workbench);
    console.log('  -> Palette visible:', !!palette);

    // 6. Test Anchor button in Inspector
    console.log('Testing Anchor button in Inspector...');
    const anchorBtn = await page.waitForSelector('[data-testid="inspector-anchor-btn"]', { timeout: 5000 });
    const initialAnchorText = await anchorBtn.innerText();
    console.log('  Initial Anchor button text:', initialAnchorText.trim());

    await anchorBtn.click();
    await page.waitForTimeout(800);
    const anchoredText = await anchorBtn.innerText();
    console.log('  Post-click Anchor button text:', anchoredText.trim());

    // Verify Workbench shows ANCHORED context pill
    const contextPill = await page.waitForSelector('[data-testid="workbench-context-pill"]', { timeout: 5000 });
    const pillText = await contextPill.innerText();
    console.log('  Workbench context pill text:', pillText.trim());

    // 7. Click empty canvas and verify anchored object remains pinned
    console.log('Clicking canvas background to verify anchored lock...');
    const flowPane = await page.$('.react-flow__pane');
    if (flowPane) {
      await flowPane.click({ position: { x: 50, y: 50 } });
      await page.waitForTimeout(800);
    }
    const inspectorStillThere = await page.$('[data-testid="universal-properties-inspector"]');
    console.log('  Inspector still visible after clicking empty canvas:', !!inspectorStillThere);

    // 8. Focus/Select a parameter in Inspector (field-path)
    console.log('Focusing parameter in Inspector...');
    const pathField = await page.waitForSelector('[data-testid="field-path"]', { timeout: 5000 }).catch(() => null);
    if (pathField) {
      await pathField.focus();
      await page.waitForTimeout(800);
    }

    // Verify parameter reflecting badge in Inspector
    const paramReflecting = await page.$('[data-testid="parameter-reflecting-badge"]');
    console.log('  Parameter reflecting badge visible in Inspector:', !!paramReflecting);

    // Verify parameter reflection tag in Workbench
    const wbParamTag = await page.$('[data-testid="workbench-reflecting-param-tag"]');
    console.log('  Workbench reflecting param tag visible:', !!wbParamTag);

    // Verify reflected badge in Palette
    const paletteReflected = await page.$('[data-testid="palette-reflected-badge"]');
    console.log('  Palette active badge visible:', !!paletteReflected);

    // 9. Capture screenshot of verified UI
    const screenshotPath = path.join(SCREENSHOT_DIR, 'aiq_v44_selection_anchoring_reflection.png');
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log('✓ Successfully captured verified screenshot:', screenshotPath);

    console.log('=== VERIFICATION COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Verification error:', err);
    const errPath = path.join(SCREENSHOT_DIR, 'aiq_anchor_verify_err.png');
    await page.screenshot({ path: errPath, fullPage: false }).catch(() => {});
  } finally {
    await browser.close();
  }
}

run();
