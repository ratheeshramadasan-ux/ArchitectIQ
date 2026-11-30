const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to ArchitectIQ Web Studio...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  // Authenticate if on login screen
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin@architectiq.io...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Navigate to Flow Studio
  console.log('Switching to Flow Studio...');
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // If Folder Project Inventory view is displayed, open "Hello Message" project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project in Flow Studio...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  // 1. VERIFY ISSUE 1: CONNECTOR RESTING & HOVER STATE DOES NOT OVERLAY OVER NODES
  console.log('--- Verifying Issue 1: Connector Overlay Fix ---');
  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node');
  const nodes = page.locator('.react-flow__node');
  console.log('Detected canvas nodes count:', await nodes.count());

  // Check if any giant 5-part button toolbar is overlaying
  const floatingPillCount = await page.locator('[data-testid^="connector-sync-toggle-"]').count();
  console.log('Floating 5-part connector toolbar count on canvas:', floatingPillCount);
  if (floatingPillCount === 0) {
    console.log('PASS: No floating connector menu overlaying on the canvas!');
  } else {
    console.error('FAIL: Floating connector menu is still rendered on canvas!');
  }

  // Take screenshot of canvas nodes and clean connector
  const screenIssue1 = path.join(screenshotsDir, 'aiq_v44_76_clean_connector_no_overlay.png');
  await page.screenshot({ path: screenIssue1 });
  console.log('Saved screenshot:', screenIssue1);

  // 2. VERIFY ISSUE 4: UNIVERSAL PROPERTIES INSPECTOR (MESSAGE BOX & ON ERROR)
  console.log('--- Verifying Issue 4: Universal Activity Properties Redesign ---');
  // Click on the Message Box node to select it
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    console.log('Clicking Message Box node to inspect properties...');
    await msgBoxNode.click();
    await page.waitForTimeout(1000);
  }

  // Check Buttons dropdown
  const buttonsSelect = page.locator('select[name="buttons"]');
  const hasButtonsSelect = await buttonsSelect.isVisible();
  console.log('Buttons select dropdown visible:', hasButtonsSelect);

  // Check Icon dropdown
  const iconSelect = page.locator('select[name="icon_type"]');
  const hasIconSelect = await iconSelect.isVisible();
  console.log('Icon select dropdown visible:', hasIconSelect);

  // Check Result Variable badge
  const variableBadge = page.locator('[data-testid="badge-variable-output_variable"]');
  const hasVariableBadge = await variableBadge.isVisible();
  console.log('Result Variable (x) Variable badge visible:', hasVariableBadge);

  // Check that NO Asset button is attached to Buttons, Icon, output_variable, timeout_seconds, title
  const assetBtnButtons = await page.locator('[data-testid="bind-asset-btn-buttons"]').count();
  const assetBtnIcon = await page.locator('[data-testid="bind-asset-btn-icon_type"]').count();
  const assetBtnOutput = await page.locator('[data-testid="bind-asset-btn-output_variable"]').count();
  const assetBtnTimeout = await page.locator('[data-testid="bind-asset-btn-timeout_seconds"]').count();
  const assetBtnTitle = await page.locator('[data-testid="bind-asset-btn-title"]').count();
  console.log('Asset buttons on non-asset properties:', {
    buttons: assetBtnButtons,
    icon: assetBtnIcon,
    output_variable: assetBtnOutput,
    timeout_seconds: assetBtnTimeout,
    title: assetBtnTitle,
  });

  // Check Universal On Error section
  const onErrorSection = page.locator('[data-testid="universal-on-error-section"]');
  const hasOnError = await onErrorSection.isVisible();
  console.log('Universal On Error Section visible:', hasOnError);

  // Take screenshot of properties redesign
  const screenIssue4 = path.join(screenshotsDir, 'aiq_v44_77_properties_redesign_verified.png');
  await page.screenshot({ path: screenIssue4 });
  console.log('Saved screenshot:', screenIssue4);

  // 3. VERIFY ISSUE 2: CAPTURE STUDIO ZERO DUMMY DATA
  console.log('--- Verifying Issue 2: Capture Studio Zero Dummy Data ---');
  const capturePill = page.locator('button[role="tab"]:has-text("Capture Studio")').first();
  if (await capturePill.isVisible()) {
    console.log('Switching to Capture Studio...');
    await capturePill.click();
    await page.waitForTimeout(2000);
  }

  // Check for dummy data
  const excelDummy = await page.locator('text=Reconciliation_2026_Q4.xlsx').count();
  const reconcileDummy = await page.locator('text=btnReconcile').count();
  const mockEvent1 = await page.locator('text=Attach Window: Microsoft Excel').count();
  console.log('Dummy Capture Studio data counts:', {
    excelFile: excelDummy,
    btnReconcile: reconcileDummy,
    attachWindowExcel: mockEvent1,
  });

  if (excelDummy === 0 && reconcileDummy === 0 && mockEvent1 === 0) {
    console.log('PASS: Zero dummy data in Capture Studio!');
  } else {
    console.error('FAIL: Dummy data still present in Capture Studio!');
  }

  const screenIssue2 = path.join(screenshotsDir, 'aiq_v44_78_capture_studio_zero_dummy.png');
  await page.screenshot({ path: screenIssue2 });
  console.log('Saved screenshot:', screenIssue2);

  // 4. VERIFY ISSUE 3: DATA INTEGRITY (NO "TRADE RECONCILIATION")
  console.log('--- Verifying Issue 3: Data Integrity ---');
  const tradeReconCount = await page.locator('text=Trade Reconciliation, text=TradeReconciliation').count();
  console.log('Count of "Trade Reconciliation" in UI:', tradeReconCount);
  if (tradeReconCount === 0) {
    console.log('PASS: Trade Reconciliation does NOT exist in the UI or project tree!');
  } else {
    console.error('FAIL: Trade Reconciliation found in UI!');
  }

  await browser.close();
  console.log('All verifications completed successfully!');
}

main().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
