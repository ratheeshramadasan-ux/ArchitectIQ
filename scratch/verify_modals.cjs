const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const path = require('path');

const screenshotDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:8080/');
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
  if (emailInput) {
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Sid6554*');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }

  const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 }).catch(() => null);
  if (orgSelect) {
    const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    const citiOrg = orgOptions.find(o => o.text.includes('Citibank'));
    if (citiOrg) {
      await orgSelect.selectOption(citiOrg.value);
      await page.waitForTimeout(1500);
    }
  }

  const wfBtn = await page.waitForSelector('button:has-text("Workspaces"), [data-testid="nav-workspaces-folders"]', { timeout: 5000 }).catch(() => null);
  if (wfBtn) {
    await wfBtn.click();
    await page.waitForTimeout(2000);
  }

  // 1. Select Payments folder
  const folderNode = await page.waitForSelector('.v44-tree-node:has-text("Payments"), .v44-tree-node:has-text("Trade Finance")', { timeout: 6000 }).catch(() => null);
  if (folderNode) {
    await folderNode.click();
    await page.waitForTimeout(1000);
  }

  // 2. Open Folder Settings via sidebar button or more menu
  const settingsBtn = await page.waitForSelector('[data-testid="sidebar-folder-settings-btn"], [data-testid="header-folder-settings-btn"]', { timeout: 5000 }).catch(() => null);
  if (settingsBtn) {
    console.log('Opening Folder Settings Modal...');
    await settingsBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_04_folder_settings_7_tabs.png'), fullPage: true });

    const closeBtn = await page.waitForSelector('.v44-modal-head button', { timeout: 3000 }).catch(() => null);
    if (closeBtn) await closeBtn.click();
    await page.waitForTimeout(1000);
  }

  // 3. Open Move Modal via context menu
  const moreBtn = await page.waitForSelector('.v44-more-icon', { timeout: 4000 }).catch(() => null);
  if (moreBtn) {
    console.log('Opening Move Folder Modal...');
    await moreBtn.click();
    await page.waitForTimeout(800);
    const moveMenuItem = await page.waitForSelector('[data-testid="context-menu-move"]', { timeout: 3000 }).catch(() => null);
    if (moveMenuItem) {
      await moveMenuItem.click();
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(screenshotDir, 'aiq_restored_05_move_folder_modal.png'), fullPage: true });
    }
  }

  console.log('Screenshots 04 and 05 complete!');
  await browser.close();
})();
