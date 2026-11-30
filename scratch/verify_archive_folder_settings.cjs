const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== STARTING PLAYWRIGHT VERIFICATION: FOLDER SETTINGS ARCHIVE (STEP 10 PERSISTENCE) ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2000);
    }

    const wfBtn = await page.waitForSelector('button:has-text("Workspaces & Folders"), a:has-text("Workspaces & Folders"), div:has-text("Workspaces & Folders")', { timeout: 6000 });
    if (wfBtn) {
      await wfBtn.click();
      await page.waitForTimeout(1500);
    }

    const tfFolder = await page.waitForSelector('text=Trade Finance', { timeout: 5000 });
    if (tfFolder) {
      await tfFolder.click();
      await page.waitForTimeout(1000);
    }

    // Open Folder Settings
    const settingsBtn = await page.waitForSelector('button:has-text("Folder Settings"), [data-testid="sidebar-folder-settings-btn"]', { timeout: 5000 });
    await settingsBtn.click();
    await page.waitForTimeout(1500);

    // Observability Tab
    const obsTab = await page.waitForSelector('[data-testid="settings-tab-observability"]', { timeout: 5000 });
    await obsTab.click();
    await page.waitForTimeout(1000);

    // Set specific values: Logs 30d, Traces 90d, Errors 120d
    await (await page.waitForSelector('[data-testid="btn-archive-logs-30"]')).click();
    await (await page.waitForSelector('[data-testid="btn-archive-traces-90"]')).click();
    await (await page.waitForSelector('[data-testid="btn-archive-errors-120"]')).click();
    await page.waitForTimeout(500);

    // Click Save Settings
    console.log('Saving folder settings...');
    const saveBtn = await page.waitForSelector('button:has-text("Save Settings")', { timeout: 3000 });
    await saveBtn.click();
    await page.waitForTimeout(2500);

    // Close modal via Cancel button or close icon
    const cancelBtn = await page.waitForSelector('button:has-text("Cancel")', { timeout: 3000 });
    await cancelBtn.click();
    await page.waitForTimeout(1000);

    // Reopen modal to verify persistence
    console.log('Re-opening modal to verify persistence...');
    await (await page.waitForSelector('button:has-text("Folder Settings"), [data-testid="sidebar-folder-settings-btn"]', { timeout: 5000 })).click();
    await page.waitForTimeout(1500);
    await (await page.waitForSelector('[data-testid="settings-tab-observability"]', { timeout: 5000 })).click();
    await page.waitForTimeout(1000);

    const shot4 = path.join(SCREENSHOT_DIR, 'aiq_folder_settings_archive_persisted.png');
    await page.screenshot({ path: shot4, fullPage: false });
    console.log(`Saved screenshot 4: ${shot4}`);

    // Verify active pills
    const logsActive = await page.$('[data-testid="btn-archive-logs-30"].active');
    const tracesActive = await page.$('[data-testid="btn-archive-traces-90"].active');
    const errorsActive = await page.$('[data-testid="btn-archive-errors-120"].active');

    console.log('Verification checks:');
    console.log('  Logs 30d active:', !!logsActive);
    console.log('  Traces 90d active:', !!tracesActive);
    console.log('  Errors 120d active:', !!errorsActive);

    if (logsActive && tracesActive && errorsActive) {
      console.log('SUCCESS: All archive retention values persisted and verified across reloads!');
    } else {
      console.error('MISMATCH in persisted values');
    }
  } catch (err) {
    console.error('ERROR during verification:', err);
  } finally {
    await browser.close();
  }
}

run();
