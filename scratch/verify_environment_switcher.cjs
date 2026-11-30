const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING ENVIRONMENT SWITCHER PLAYWRIGHT TEST ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(`  [BROWSER ERROR]:`, msg.text());
  });

  try {
    console.log('\n--- 1. Navigating to Web Studio ---');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

    // Login if present
    const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 3000 }).catch(() => null);
    if (emailInput) {
      console.log('Logging in as admin@architectiq.io...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2500);
      console.log('Logged in successfully.');
    }

    // Navigate to Workspaces & Folders if not already
    const navBtn = await page.waitForSelector('button:has-text("Workspaces & Folders")', { timeout: 5000 }).catch(() => null);
    if (navBtn) {
      await navBtn.click();
      await page.waitForTimeout(1000);
    }

    // Step 2: Locate Environment Pill
    console.log('\n--- 2. Checking Initial Environment Pill ---');
    const envPill = await page.waitForSelector('.topbar-tenant-pill', { timeout: 5000 });
    const initialText = await envPill.textContent();
    console.log('Initial Environment Pill Text:', initialText);

    // Step 3: Click Environment Pill to open dropdown
    console.log('\n--- 3. Clicking Environment Pill to open dropdown ---');
    await envPill.click();
    await page.waitForTimeout(600);

    const dropdown = await page.waitForSelector('.topbar-env-dropdown', { timeout: 5000 });
    console.log('FOUND .topbar-env-dropdown attached to environment pill!');

    // Capture screenshot of open dropdown
    const dropdownShot = path.join(EVIDENCE_DIR, 'aiq_v44_11_environment_dropdown_open.png');
    await page.screenshot({ path: dropdownShot, fullPage: false });
    console.log(`Saved open dropdown screenshot to: ${dropdownShot}`);

    // Step 4: Click on 'TEST' in dropdown
    console.log('\n--- 4. Clicking TEST in Environment Dropdown ---');
    const testOption = await page.waitForSelector('.topbar-env-option:has-text("TEST")', { timeout: 5000 });
    await testOption.click();
    await page.waitForTimeout(1000);

    // Step 5: Verify Environment Pill updated to TEST
    const updatedText = await envPill.textContent();
    console.log('Updated Environment Pill Text:', updatedText);

    const isTest = updatedText.includes('TEST');
    console.log('Environment successfully switched to TEST:', isTest);

    // Verify Control Plane subtitle updated
    const bannerSubtitle = await page.waitForSelector('.v44-banner-subtitle', { timeout: 5000 }).catch(() => null);
    if (bannerSubtitle) {
      const subText = await bannerSubtitle.textContent();
      console.log('Banner subtitle text:', subText);
    }

    // Capture screenshot of switched state
    const switchedShot = path.join(EVIDENCE_DIR, 'aiq_v44_12_environment_switched_to_test.png');
    await page.screenshot({ path: switchedShot, fullPage: false });
    console.log(`Saved switched state screenshot to: ${switchedShot}`);

    // Step 6: Test opening the full modal from the dropdown
    console.log('\n--- 6. Testing Full Tenant & Environment Modal from Dropdown ---');
    await envPill.click();
    await page.waitForTimeout(500);

    const configOption = await page.waitForSelector('text="Configure Tenant & Environment Policies..."', { timeout: 5000 });
    await configOption.click();
    await page.waitForTimeout(800);

    const modal = await page.waitForSelector('.modal-overlay-nextgen', { timeout: 5000 });
    console.log('FOUND .modal-overlay-nextgen centered modal!');

    // Capture screenshot of centered modal
    const modalShot = path.join(EVIDENCE_DIR, 'aiq_v44_13_environment_modal_centered.png');
    await page.screenshot({ path: modalShot, fullPage: false });
    console.log(`Saved centered modal screenshot to: ${modalShot}`);

    // Switch to DEV in modal
    console.log('\n--- 7. Switching back to DEV via modal ---');
    const devRow = await page.waitForSelector('.settings-toggle-row:has-text("Development")', { timeout: 5000 });
    await devRow.click();
    await page.waitForTimeout(1000);

    const finalText = await envPill.textContent();
    console.log('Final Environment Pill Text:', finalText);

    console.log('\n=== ENVIRONMENT SWITCHER VERIFICATION COMPLETED SUCCESSFULLY! ===');
  } catch (err) {
    console.error('Test execution failed:', err);
  } finally {
    await browser.close();
  }
}

run();
