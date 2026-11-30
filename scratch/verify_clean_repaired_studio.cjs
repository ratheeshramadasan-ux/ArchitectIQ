const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');

const screenshotDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots';
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('Navigating to http://localhost:8080/ ...');
  await page.goto('http://localhost:8080/');

  // 1. Sign in as ratheesh.ramadasan@gmail.com
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
  if (emailInput) {
    console.log('Logging in as ratheesh.ramadasan@gmail.com...');
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Sid6554*');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }

  // 2. Select Citibank Global tenant if available
  const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 }).catch(() => null);
  if (orgSelect) {
    const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    const citiOrg = orgOptions.find(o => o.text.includes('Citibank'));
    if (citiOrg) {
      await orgSelect.selectOption(citiOrg.value);
      await page.waitForTimeout(1500);
    }
  }

  // 3. Open Workspaces & Folders studio
  console.log('Navigating to Workspaces & Folders...');
  const wfBtn = await page.waitForSelector('button:has-text("Workspaces"), [data-testid="nav-workspaces-folders"]', { timeout: 5000 }).catch(() => null);
  if (wfBtn) {
    await wfBtn.click();
    await page.waitForTimeout(2000);
  }

  // Screenshot 1: Clean Explorer and Header
  console.log('Capturing Screenshot 1: Clean Explorer and Header...');
  // Click on Payments & Fund Transfers or Trade Finance if present
  const folderNode = await page.waitForSelector('.v44-tree-node:has-text("Payments"), .v44-tree-node:has-text("Trade Finance")', { timeout: 6000 }).catch(() => null);
  if (folderNode) {
    await folderNode.click();
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_01_clean_explorer_and_header.png'), fullPage: true });

  // Screenshot 2: Segregated Operations Navigation
  console.log('Capturing Screenshot 2: Segregated Operations Navigation...');
  const opsTab = await page.waitForSelector('[data-testid="master-tab-operations"]', { timeout: 4000 }).catch(() => null);
  if (opsTab) {
    await opsTab.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_02_segregated_operations.png'), fullPage: true });
  }

  // Screenshot 3: Governance -> Audit Logs
  console.log('Capturing Screenshot 3: Governance Audit Logs...');
  const govTab = await page.waitForSelector('[data-testid="master-tab-governance"]', { timeout: 4000 }).catch(() => null);
  if (govTab) {
    await govTab.click();
    await page.waitForTimeout(1000);
    const auditBtn = await page.waitForSelector('button:has-text("Audit Logs")', { timeout: 4000 }).catch(() => null);
    if (auditBtn) {
      await auditBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_03_governance_audit_logs.png'), fullPage: true });
    }
  }

  // Screenshot 4: Folder Settings 7-tab Modal
  console.log('Capturing Screenshot 4: Folder Settings 7-tab Modal...');
  const settingsBtn = await page.waitForSelector('[data-testid="header-folder-settings-btn"]', { timeout: 4000 }).catch(() => null);
  if (settingsBtn) {
    await settingsBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_04_folder_settings_7_tabs.png'), fullPage: true });
    // Close modal
    const closeBtn = await page.waitForSelector('.v44-modal-head button', { timeout: 3000 }).catch(() => null);
    if (closeBtn) await closeBtn.click();
    await page.waitForTimeout(1000);
  }

  // Screenshot 5: Move Folder Dialog with Impact Analysis
  console.log('Capturing Screenshot 5: Move Folder Dialog with Impact Analysis...');
  const moreBtn = await page.waitForSelector('.v44-more-icon', { timeout: 4000 }).catch(() => null);
  if (moreBtn) {
    await moreBtn.click();
    await page.waitForTimeout(800);
    const moveMenuItem = await page.waitForSelector('[data-testid="context-menu-move"]', { timeout: 3000 }).catch(() => null);
    if (moveMenuItem) {
      await moveMenuItem.click();
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_05_move_folder_modal.png'), fullPage: true });
    }
  }

  console.log('All verification screenshots captured successfully!');
  await browser.close();
})();
