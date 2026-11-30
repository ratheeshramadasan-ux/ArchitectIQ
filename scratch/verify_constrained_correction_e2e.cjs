const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';

async function verifyConstrainedCorrection() {
  console.log('=== STARTING CONSTRAINED POLICY CORRECTION E2E VERIFICATION ===\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('--- 1. LOADING FLOW STUDIO ON PORT 8080 ---');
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
  await page.waitForTimeout(1000);

  console.log('--- 2. OPENING CANVAS PROPERTIES PANEL ---');
  const canvasPropsBtn = page.locator('button:has-text("Canvas Properties")');
  await canvasPropsBtn.click();
  await page.waitForTimeout(800);

  // Switch to Policies group -> Retry tab
  console.log('--- 3. NAVIGATING TO RETRY POLICY TAB ---');
  const policiesGroupBtn = page.locator('button[data-testid="group-tab-policies"]');
  await policiesGroupBtn.click();
  await page.waitForTimeout(500);

  const retryTabBtn = page.locator('button[data-testid="policy-tab-retry"]');
  await retryTabBtn.click();
  await page.waitForTimeout(500);

  console.log('--- 4. ENTERING OUT-OF-BOUNDS RETRY VALUE (12 RETRIES) ---');
  const retryInput = page.locator('div[data-testid="canvas-prop-max_retry_attempts"] input[type="number"]');
  await retryInput.fill('12');
  await page.waitForTimeout(500);

  // Verify entered value is NOT silently clamped (remains 12 in editing session)
  const enteredVal = await retryInput.inputValue();
  console.log(`Current input value in editing session: ${enteredVal}`);
  if (enteredVal !== '12') {
    throw new Error(`Expected entered value '12' to be preserved, but got '${enteredVal}' (silent clamping defect!)`);
  }
  console.log('PASS: User-entered value 12 preserved without silent clamping.');

  // Verify constraint alert appears with permitted range and governing policy source
  const alert = page.locator('div[data-testid="constraint-alert-max_retry_attempts"]');
  const alertVisible = await alert.isVisible();
  console.log(`Constraint alert visible: ${alertVisible}`);
  if (!alertVisible) {
    throw new Error('Expected constraint alert to be visible!');
  }
  const alertText = await alert.innerText();
  console.log(`Alert text: ${alertText}`);
  if (!alertText.includes('Permitted range: [0 – 5]') || !alertText.includes('Enforced by Governance Policy')) {
    throw new Error(`Alert text does not contain permitted range or governing policy! Got: ${alertText}`);
  }
  console.log('PASS: Permitted range and governing policy source displayed.');

  // Take screenshot of violation state
  const screenshotPath1 = path.join(ARTIFACT_DIR, 'v43_constrained_correction_01_violation.png');
  await page.screenshot({ path: screenshotPath1 });
  console.log(`Saved Screenshot: ${screenshotPath1}`);

  console.log('--- 5. CLICKING EXPLICIT CORRECTION ACTION [Apply Limit (5)] ---');
  const correctBtn = page.locator('button[data-testid="btn-correct-constraint-max_retry_attempts"]');
  await correctBtn.click();
  await page.waitForTimeout(600);

  // Verify input value is now 5
  const correctedVal = await retryInput.inputValue();
  console.log(`Corrected input value: ${correctedVal}`);
  if (correctedVal !== '5') {
    throw new Error(`Expected value to be corrected to 5, got '${correctedVal}'`);
  }
  console.log('PASS: Explicit correction action successfully clamped value to 5.');

  // Verify constraint alert is now cleared
  const alertStillVisible = await alert.isVisible();
  console.log(`Constraint alert cleared: ${!alertStillVisible}`);
  if (alertStillVisible) {
    throw new Error('Constraint alert should have cleared after applying limit!');
  }
  console.log('PASS: Constraint alert cleared after applying permitted boundary limit.');

  // Take screenshot of corrected state
  const screenshotPath2 = path.join(ARTIFACT_DIR, 'v43_constrained_correction_02_corrected.png');
  await page.screenshot({ path: screenshotPath2 });
  console.log(`Saved Screenshot: ${screenshotPath2}`);

  await browser.close();
  console.log('\n=== CONSTRAINED CORRECTION E2E VERIFICATION COMPLETED (100% PASSED) ===');
}

verifyConstrainedCorrection().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
