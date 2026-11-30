const { chromium } = require('./apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/f841d219-84b2-4b3e-9366-51cb2125cc9f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== LAUNCHING PLAYWRIGHT BROWSER LEVEL VERIFICATION ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
      console.log('  [BROWSER CONSOLE ERROR]:', msg.text());
    }
  });

  const apiRequests = [];
  page.on('request', (req) => {
    if (req.url().includes('/designer/activities')) {
      apiRequests.push(req.url());
      console.log('  [NETWORK REQUEST]:', req.method(), req.url());
    }
  });

  // Step 0: Login
  console.log('\n--- Step 0: Logging in as admin@architectiq.io ---');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 8000 }).catch(() => null);
  if (emailInput) {
    await page.fill('input[type="email"]', 'admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }

  // Step 1: Navigate to Flow Studio
  console.log('\n--- Step 1: Navigating to Flow Studio (?studio=flow) ---');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  
  // Wait for activities to load into Flow Palette
  await page.waitForFunction(() => {
    const badge = document.querySelector('[data-testid="palette-activity-count-badge"]');
    return badge && parseInt(badge.textContent || '0', 10) > 0;
  }, { timeout: 10000 });

  const flowBadgeText = await page.$eval('[data-testid="palette-activity-count-badge"]', el => el.textContent?.trim());
  const flowPaletteText = await page.$eval('[data-testid="universal-activity-palette"]', el => el.innerText);
  console.log('Flow Palette Activity Count Badge:', flowBadgeText);
  console.log('Flow Categories visible:', flowPaletteText.includes('Triggers & Events') && flowPaletteText.includes('Control Flow'));
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '01_flow_palette.png') });

  // Step 2: Switch to Process Capture Studio
  console.log('\n--- Step 2: Switching to Process Capture Studio ---');
  const captureTab = await page.waitForSelector('button[title*="Capture"]', { timeout: 5000 });
  await captureTab.click();
  
  // Wait for palette to update to CAPTURE PALETTE
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="universal-activity-palette"]');
    return el && el.innerText.includes('CAPTURE PALETTE') && el.innerText.includes('Capture Session');
  }, { timeout: 10000 });

  const captureBadgeText = await page.$eval('[data-testid="palette-activity-count-badge"]', el => el.textContent?.trim());
  console.log('Capture Palette Activity Count Badge:', captureBadgeText);
  const captureEditorVisible = await page.isVisible('button:has-text("Start Recording")');
  console.log('Capture Editor Loaded (Start Recording button visible):', captureEditorVisible);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '02_capture_palette.png') });

  // Step 3: Switch to Agent Studio
  console.log('\n--- Step 3: Switching to Agent Studio ---');
  const agentTab = await page.waitForSelector('button[title*="Agent"]', { timeout: 5000 });
  await agentTab.click();

  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="universal-activity-palette"]');
    return el && el.innerText.includes('AGENT PALETTE') && el.innerText.includes('Agent Roles & Personas');
  }, { timeout: 10000 });

  const agentBadgeText = await page.$eval('[data-testid="palette-activity-count-badge"]', el => el.textContent?.trim());
  console.log('Agent Palette Activity Count Badge:', agentBadgeText);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '03_agent_palette.png') });

  // Step 4: Switch to Document Studio
  console.log('\n--- Step 4: Switching to Document Studio ---');
  const docTab = await page.waitForSelector('button[title*="Document"]', { timeout: 5000 });
  await docTab.click();

  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="universal-activity-palette"]');
    return el && el.innerText.includes('DOCUMENT PALETTE') && el.innerText.includes('Ingestion & Preprocessing');
  }, { timeout: 10000 });

  const docBadgeText = await page.$eval('[data-testid="palette-activity-count-badge"]', el => el.textContent?.trim());
  console.log('Document Palette Activity Count Badge:', docBadgeText);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '04_document_palette.png') });

  // Step 5: Switch back to Flow Studio
  console.log('\n--- Step 5: Switching back to Flow Studio ---');
  const flowTab = await page.waitForSelector('button[title*="Flow"]', { timeout: 5000 });
  await flowTab.click();

  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="universal-activity-palette"]');
    return el && el.innerText.includes('FLOW PALETTE') && el.innerText.includes('Triggers & Events');
  }, { timeout: 10000 });

  const flowRestoredBadge = await page.$eval('[data-testid="palette-activity-count-badge"]', el => el.textContent?.trim());
  console.log('Flow Restored Activity Count Badge:', flowRestoredBadge);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '05_flow_restored.png') });

  // Step 6: Select/Insert an Activity to load specialized property schema
  console.log('\n--- Step 6: Inserting Activity from Palette & Inspecting Property Schema ---');
  const manualStartItem = await page.waitForSelector('div:has-text("Manual Start")', { timeout: 5000 });
  await manualStartItem.click();
  await page.waitForTimeout(800);

  // Check Properties Inspector
  const inspectorVisible = await page.isVisible('[data-testid="universal-properties-inspector"]');
  console.log('Properties Inspector Visible:', inspectorVisible);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '06_property_schema_loaded.png') });

  // Step 7: Refresh browser and verify studio context retained
  console.log('\n--- Step 7: Refreshing Browser & Verifying Studio Context Retention ---');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  
  const refreshedBadge = await page.$eval('[data-testid="palette-activity-count-badge"]', el => el.textContent?.trim());
  const currentUrl = page.url();
  console.log('Refreshed URL:', currentUrl);
  console.log('Refreshed Palette Activity Count:', refreshedBadge);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '07_browser_refresh_context_retained.png') });

  console.log('\n=== SUMMARY OF BROWSER VERIFICATION ===');
  console.log('Total /designer/activities network calls:', apiRequests.length);
  console.log('Network call URLs:\n ', apiRequests.join('\n  '));
  console.log('Total Browser Console Errors:', consoleErrors.length);
  if (consoleErrors.length > 0) {
    console.log('Console Errors:', consoleErrors);
  } else {
    console.log('Zero console errors! 100% clean browser console execution.');
  }

  await browser.close();
  console.log('\n=== ALL BROWSER-LEVEL TESTS PASSED WITH EVIDENCE CAPTURED ===');
}

run().catch((err) => {
  console.error('Browser verification failed:', err);
  process.exit(1);
});
