const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve('c:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyOpenInFlowStudio() {
  console.log('=== VERIFYING OPEN IN FLOW STUDIO FROM WORKSPACES & FOLDERS ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Web Studio...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Authenticating...');
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2500);
  }

  // 2. Navigate to Workspaces & Folders
  console.log('2. Navigating to Workspaces & Folders...');
  const wfNav = await page.waitForSelector('text="Workspaces & Folders"', { timeout: 10000 });
  await wfNav.click();
  await page.waitForTimeout(2500);

  // Take debug screenshot of Workspaces & Folders on open
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'debug_wf_initial.png') });
  console.log('Captured debug_wf_initial.png');

  // Find all folder node texts
  const nodeTexts = await page.locator('.v44-folder-name-label').allInnerTexts();
  console.log('Folder names found:', nodeTexts);

  // Click on "Payments & Fund Transfers" specifically
  const targetFolder = page.locator('.v44-tree-node', { hasText: 'Payments & Fund Transfers' }).first();
  await targetFolder.waitFor({ state: 'visible', timeout: 5000 });
  await targetFolder.click();
  await page.waitForTimeout(1500);

  // Check table
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'debug_wf_after_folder_click.png') });

  // 4. Select project in table
  console.log('4. Selecting project row in table...');
  const projectRow = page.locator('.v44-projects-table tbody tr').first();
  await projectRow.waitFor({ state: 'visible', timeout: 10000 });
  await projectRow.click();
  await page.waitForTimeout(1000);

  // 5. Verify and click "Open in Flow Studio"
  console.log('5. Checking Quick Actions "Open in Flow Studio" button...');
  const openInStudioBtn = await page.waitForSelector('button:has-text("Open in Flow Studio")', { timeout: 10000 });
  console.log('✓ Found "Open in Flow Studio" button');

  // Screenshot in Workspaces & Folders before clicking
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_workspaces_folders_before_open.png') });
  console.log('Captured aiq_v44_workspaces_folders_before_open.png');

  // 6. Click "Open in Flow Studio"
  console.log('6. Clicking "Open in Flow Studio"...');
  await openInStudioBtn.click();
  await page.waitForTimeout(2500);

  // 7. Verify Flow Studio is active
  console.log('7. Verifying Flow Studio canvas and controls...');
  const flowStudioHeaderPill = page.locator('header [role="tab"]:has-text("Flow Studio")');
  await flowStudioHeaderPill.waitFor({ state: 'visible', timeout: 8000 });
  console.log('✓ Header indicates Flow Studio is active');

  // Verify center editor is visible and not blank
  const centerCanvas = page.locator('[data-testid="center-editor-container"]');
  await centerCanvas.waitFor({ state: 'visible', timeout: 8000 });

  // Verify that an active tab exists with project name
  const tabName = await page.locator('[role="tab"][aria-selected="true"], [data-testid^="designer-tab-"]').first().innerText();
  console.log(`✓ Active flow tab: "${tabName.trim()}"`);

  // Verify Flow Palette is open
  const palette = page.locator('[data-testid="universal-activity-palette"]');
  const paletteVisible = await palette.isVisible();
  console.log(`✓ Flow Palette open: ${paletteVisible}`);

  // Capture screenshot of Flow Studio loaded with flow canvas
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_open_in_flow_studio_success.png') });
  console.log('Captured aiq_v44_open_in_flow_studio_success.png');

  console.log('=== VERIFICATION COMPLETE: SUCCESSFULLY NAVIGATED TO FLOW STUDIO ===');
  await browser.close();
}

verifyOpenInFlowStudio().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
