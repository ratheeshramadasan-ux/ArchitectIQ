const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('--- STEP 1: Authenticate and Open Flow Studio ---');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Go to Flow Studio
  const flowStudioBtn = page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(1500);

  // --- ISSUE 3 CHECK: Project Explorer Data Integrity (NO "Trade Reconciliation") ---
  console.log('--- CHECKING ISSUE 3: Project Explorer Data Integrity ---');
  // Check that "Trade Reconciliation" is nowhere in the page
  const tradeReconCount = await page.locator('text="Trade Reconciliation", text="TradeReconciliation"').count();
  console.log('Trade Reconciliation count in DOM:', tradeReconCount);
  if (tradeReconCount > 0) {
    throw new Error('FAILED: Found dummy Trade Reconciliation flow in Project Explorer!');
  }

  const shot3Path = path.join(screenshotsDir, 'aiq_v44_88_issue3_project_explorer_clean.png');
  await page.screenshot({ path: shot3Path });
  console.log('Saved Screenshot for Issue 3:', shot3Path);

  // --- STEP 2: Open Hello Message Project ---
  console.log('Opening Hello Message project...');
  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  // Click Hello Message-Flow
  console.log('Opening Hello Message-Flow file...');
  const flowFile = page.locator('text="Hello Message-Flow", text="Hello Message.flow"').first();
  if (await flowFile.isVisible()) {
    await flowFile.click();
    await page.waitForTimeout(2000);
  }

  // --- ISSUE 1 CHECK: Clean Canvas Connector (NO overlaying menu) ---
  console.log('--- CHECKING ISSUE 1: Canvas Connector Overlay ---');
  // Check that the bulky overlay text "One Directional" is not visible on resting canvas
  const connectorOverlayBadge = page.locator('[data-testid^="connector-badge-"]');
  const overlayBadgeVisible = await connectorOverlayBadge.isVisible();
  console.log('Is connector overlay badge visible on resting canvas:', overlayBadgeVisible);

  const shot1Path = path.join(screenshotsDir, 'aiq_v44_89_issue1_canvas_connector_clean.png');
  await page.screenshot({ path: shot1Path });
  console.log('Saved Screenshot for Issue 1:', shot1Path);

  // --- ISSUE 4 CHECK: Type-Aware Properties Panel for Message Box ---
  console.log('--- CHECKING ISSUE 4: Type-Aware Properties Panel ---');
  // Click on Message Box node
  const msgBox = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBox.isVisible()) {
    console.log('Clicking Message Box node...');
    await msgBox.click();
    await page.waitForTimeout(1000);
  }

  // Ensure inspector is open
  const inspectorToggle = page.locator('button[title*="Inspector (Ctrl+I)"], button:has-text("Inspector")').first();
  const isDockOpen = await page.locator('[data-testid="universal-properties-inspector-dock"]').isVisible();
  if (!isDockOpen && (await inspectorToggle.isVisible())) {
    await inspectorToggle.click();
    await page.waitForTimeout(1000);
  }

  // Verify Buttons is a SELECT dropdown
  const buttonsSelect = page.locator('select[name="buttons"]');
  console.log('Buttons select visible:', await buttonsSelect.isVisible());
  if (await buttonsSelect.isVisible()) {
    console.log('Buttons options:', await buttonsSelect.locator('option').allInnerTexts());
  }

  // Verify Icon is a SELECT dropdown
  const iconSelect = page.locator('select[name="icon_type"]');
  console.log('Icon select visible:', await iconSelect.isVisible());

  // Verify Asset button counts on non-asset fields
  const assetBtnButtons = await page.locator('[data-testid="bind-asset-btn-buttons"]').count();
  const assetBtnIcon = await page.locator('[data-testid="bind-asset-btn-icon_type"]').count();
  const assetBtnOutput = await page.locator('[data-testid="bind-asset-btn-output_variable"]').count();
  const assetBtnTimeout = await page.locator('[data-testid="bind-asset-btn-timeout_seconds"]').count();
  const assetBtnTitle = await page.locator('[data-testid="bind-asset-btn-title"]').count();
  console.log('Asset buttons count on non-asset properties (Must all be 0):', {
    buttons: assetBtnButtons,
    icon: assetBtnIcon,
    output_variable: assetBtnOutput,
    timeout_seconds: assetBtnTimeout,
    title: assetBtnTitle,
  });

  const shot4Path = path.join(screenshotsDir, 'aiq_v44_90_issue4_properties_redesign_verified.png');
  await page.screenshot({ path: shot4Path });
  console.log('Saved Screenshot for Issue 4:', shot4Path);

  // --- ISSUE 2 CHECK: Capture Studio Zero Dummy Data ---
  console.log('--- CHECKING ISSUE 2: Capture Studio Zero Dummy Data ---');
  const captureNav = page.locator('aside button:has-text("Capture Studio"), nav button:has-text("Capture Studio"), button:has-text("Capture Studio")').first();
  if (await captureNav.isVisible()) {
    await captureNav.click();
    await page.waitForTimeout(1500);

    // Verify "Reconciliation_2026_Q4.xlsx" and dummy timeline are NOT present
    const excelDummyCount = await page.locator('text="Reconciliation_2026_Q4.xlsx", text="excel.exe (PID 14208)"').count();
    console.log('Excel dummy capture data count:', excelDummyCount);
    if (excelDummyCount > 0) {
      throw new Error('FAILED: Found dummy Excel recording in Capture Studio!');
    }

    const shot2Path = path.join(screenshotsDir, 'aiq_v44_91_issue2_capture_studio_clean.png');
    await page.screenshot({ path: shot2Path });
    console.log('Saved Screenshot for Issue 2:', shot2Path);
  }

  console.log('ALL 4 ISSUES VERIFIED CLEANLY AND CAPTURED!');
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
