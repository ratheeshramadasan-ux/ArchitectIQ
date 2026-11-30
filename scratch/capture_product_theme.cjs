const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== CAPTURING ARCHITECTIQ CANONICAL PRODUCT THEME SCREENSHOTS ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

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

  // 1. Dashboard Executive View
  await page.click('[data-testid="master-tab-dashboard"]');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_theme_restored_01_dashboard.png') });
  console.log('Saved aiq_theme_restored_01_dashboard.png');

  // 2. Execution & Operations
  await page.click('[data-testid="master-tab-execution-operations"]');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_theme_restored_02_execution_operations.png') });
  console.log('Saved aiq_theme_restored_02_execution_operations.png');

  // 3. Observability & Diagnostics
  await page.click('[data-testid="master-tab-observability-diagnostics"]');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_theme_restored_03_observability.png') });
  console.log('Saved aiq_theme_restored_03_observability.png');

  await browser.close();
}

run();
