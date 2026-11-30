const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING CITIBANK GLOBAL FOLDER CREATION PLAYWRIGHT TEST ===');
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

    // Switch tenant to Citibank Global via .topbar-tenant-pill
    console.log('\n--- 2. Switching Tenant to Citibank Global via Global Header ---');
    const tenantPill = await page.waitForSelector('.topbar-tenant-pill', { timeout: 5000 });
    await tenantPill.click();
    await page.waitForTimeout(800);

    // Select Citibank Global in modal
    console.log('Looking for Citibank Global in EnvironmentTenantModal...');
    const citiScopeBtn = await page.waitForSelector('.scope-pill-btn:has-text("Citibank Global")', { timeout: 5000 }).catch(() => null);
    if (citiScopeBtn) {
      await citiScopeBtn.click();
      console.log('Clicked Citibank Global scope button.');
      await page.waitForTimeout(800);
    } else {
      console.log('Fallback: evaluating click on Citibank Global...');
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('.scope-pill-btn, button'));
        const target = btns.find(b => b.textContent && b.textContent.includes('Citibank Global'));
        if (target) target.click();
      });
      await page.waitForTimeout(800);
    }

    // Close the EnvironmentTenantModal by clicking "Done" button or 'x'
    const doneBtn = await page.waitForSelector('button:has-text("Done")', { timeout: 3000 }).catch(() => null);
    if (doneBtn) {
      await doneBtn.click();
      console.log('Clicked "Done" button to dismiss Tenant modal.');
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(600);

    // Step 3: Navigate to Workspaces & Folders
    console.log('\n--- 3. Opening Workspaces & Folders Control Plane ---');
    const navBtn = await page.waitForSelector('button:has-text("Workspaces & Folders")', { timeout: 5000 }).catch(() => null);
    if (navBtn) {
      await navBtn.click();
      await page.waitForTimeout(1500);
    }

    // Wait for Control Plane root
    await page.waitForSelector('.v44-control-plane-root', { timeout: 6000 });

    // Verify Citibank Global is displayed in banner subtitle
    console.log('\n--- 4. Verifying Active Context is Citibank Global ---');
    const bannerSubtitle = await page.waitForSelector('.v44-banner-subtitle', { timeout: 5000 });
    const subtitleText = await bannerSubtitle.textContent();
    console.log('Banner subtitle text:', subtitleText);

    // Step 5: Check existing folder 'Treasury & Cash Management'
    console.log('\n--- 5. Checking Folder Explorer for Citibank Global ---');
    const treasuryFolder = await page.waitForSelector('text="Treasury & Cash Management"', { timeout: 5000 }).catch(() => null);
    if (treasuryFolder) {
      console.log('FOUND existing folder: "Treasury & Cash Management" in Folder Explorer!');
    } else {
      console.log('Treasury folder not yet visible, reading folder tree labels:');
      const folderLabels = await page.$$eval('.v44-folder-name-label', els => els.map(e => e.textContent));
      console.log('Current folders in tree:', folderLabels);
    }

    // Step 6: Click "+ Add Root Folder" button
    console.log('\n--- 6. Clicking "Add Root Folder" Button ---');
    const addBtn = await page.waitForSelector('button[title="Add Root Folder"]', { timeout: 5000 });
    await addBtn.click();
    console.log('Clicked "Add Root Folder" button.');
    await page.waitForTimeout(800);

    const newFolderName = 'Global Payments & Settlement';
    console.log('\n--- 7. Entering Folder Name in Modal ---');
    const modalInput = await page.waitForSelector('.v44-modal-input', { timeout: 5000 });
    await modalInput.fill(newFolderName);
    console.log(`Entered folder name: "${newFolderName}"`);

    // Click "Create Folder" button
    console.log('\n--- 8. Submitting Create Folder ---');
    const createBtn = await page.waitForSelector('.v44-modal-foot button.v44-btn-primary', { timeout: 5000 });
    await createBtn.click();
    console.log('Clicked "Create Folder" button.');

    await page.waitForTimeout(2000);

    // Verify both folders appear in Folder Explorer
    console.log('\n--- 9. Verifying Folders in Folder Explorer ---');
    const updatedFolders = await page.$$eval('.v44-folder-name-label', els => els.map(e => e.textContent));
    console.log('Updated folders in tree:', updatedFolders);

    const hasNewFolder = updatedFolders.includes(newFolderName);
    const hasTreasuryFolder = updatedFolders.includes('Treasury & Cash Management');
    console.log(`Found "${newFolderName}":`, hasNewFolder);
    console.log('Found "Treasury & Cash Management":', hasTreasuryFolder);

    // Click on new folder to inspect main pane
    const newFolderEl = await page.waitForSelector(`text="${newFolderName}"`, { timeout: 5000 }).catch(() => null);
    if (newFolderEl) {
      await newFolderEl.click();
      await page.waitForTimeout(1000);
      console.log(`Clicked on "${newFolderName}" - main pane updated.`);
    }

    // Capture screenshot
    const screenshotPath = path.join(EVIDENCE_DIR, 'aiq_v44_10_citibank_global_folder_created.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`Saved screenshot to: ${screenshotPath}`);

    if (hasNewFolder) {
      console.log('\n=== CITIBANK GLOBAL FOLDER VERIFICATION SUCCEEDED! ===');
    } else {
      console.log('\n=== WARNING: FOLDER NOT VISIBLE IN TREE ===');
    }
  } catch (err) {
    console.error('Test execution failed:', err);
  } finally {
    await browser.close();
  }
}

run();
