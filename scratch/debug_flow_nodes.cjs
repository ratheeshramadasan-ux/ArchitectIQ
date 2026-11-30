const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve('c:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function debugFlowStudioNodes() {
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

  console.log('2. Navigating to Workspaces & Folders...');
  const wfNav = await page.waitForSelector('text="Workspaces & Folders"', { timeout: 10000 });
  await wfNav.click();
  await page.waitForTimeout(2000);

  const targetFolder = page.locator('.v44-tree-node', { hasText: 'Payments & Fund Transfers' }).first();
  await targetFolder.waitFor({ state: 'visible', timeout: 5000 });
  await targetFolder.click();
  await page.waitForTimeout(1500);

  const projectRow = page.locator('.v44-projects-table tbody tr').first();
  await projectRow.waitFor({ state: 'visible', timeout: 10000 });
  await projectRow.click();
  await page.waitForTimeout(1000);

  const openInStudioBtn = await page.waitForSelector('button:has-text("Open in Flow Studio")', { timeout: 10000 });
  await openInStudioBtn.click();
  await page.waitForTimeout(3500);

  // Take screenshot right after landing on Flow Studio
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'debug_after_open_in_flow.png') });
  console.log('Saved debug_after_open_in_flow.png');

  const nodes = await page.locator('.react-flow__node').allInnerTexts();
  console.log('Nodes found on canvas:', nodes);

  const tabs = await page.locator('.designer-tab, [role="tab"]').allInnerTexts();
  console.log('Tabs found:', tabs);

  await browser.close();
}

debugFlowStudioNodes().catch((err) => {
  console.error('Debug failed:', err);
  process.exit(1);
});
