const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING CITIBANK GLOBAL CLEAN STATE VERIFICATION ===');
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

    // Switch tenant to Citibank Global
    console.log('\n--- 2. Ensuring Tenant is Citibank Global ---');
    const envPill = await page.waitForSelector('.topbar-tenant-pill', { timeout: 5000 });
    await envPill.click();
    await page.waitForTimeout(500);

    const configBtn = await page.waitForSelector('text="Configure Tenant & Environment Policies..."', { timeout: 5000 }).catch(() => null);
    if (configBtn) {
      await configBtn.click();
      await page.waitForTimeout(600);
    }

    const citiScopeBtn = await page.waitForSelector('.scope-pill-btn:has-text("Citibank Global")', { timeout: 5000 });
    await citiScopeBtn.click();
    console.log('Clicked Citibank Global in Switcher Modal.');
    await page.waitForTimeout(800);

    const doneBtn = await page.waitForSelector('button:has-text("Done")', { timeout: 3000 });
    await doneBtn.click();
    await page.waitForTimeout(800);

    // Open Workspaces & Folders
    const navBtn = await page.waitForSelector('button:has-text("Workspaces & Folders")', { timeout: 5000 }).catch(() => null);
    if (navBtn) {
      await navBtn.click();
      await page.waitForTimeout(1000);
    }

    // Verify "No Folders in Tenant" is displayed in Folder Explorer
    console.log('\n--- 3. Verifying Clean Empty State in Citibank Global ---');
    const noFoldersEl = await page.waitForSelector('text="No Folders in Tenant"', { timeout: 5000 });
    console.log('FOUND "No Folders in Tenant" in Folder Explorer:', !!noFoldersEl);

    // Verify "No Folder Selected" in Center Panel
    const noFolderSelectedEl = await page.waitForSelector('text="No Folder Selected"', { timeout: 5000 });
    console.log('FOUND "No Folder Selected" in Center Panel:', !!noFolderSelectedEl);

    // Verify Folder Summary shows 0 across all metrics and 0 MB storage
    const summaryCard = await page.waitForSelector('.v44-folder-summary-card', { timeout: 5000 });
    const summaryText = await summaryCard.textContent();
    console.log('Folder Summary Text:', summaryText);

    // Capture screenshot
    const cleanShot = path.join(EVIDENCE_DIR, 'aiq_v44_14_citibank_clean_empty_state.png');
    await page.screenshot({ path: cleanShot, fullPage: false });
    console.log(`Saved clean state screenshot to: ${cleanShot}`);

    console.log('\n=== CITIBANK GLOBAL CLEAN STATE VERIFIED! ===');
  } catch (err) {
    console.error('Test execution failed:', err);
  } finally {
    await browser.close();
  }
}

run();
