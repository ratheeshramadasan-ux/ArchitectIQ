const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de';
const screenshotsDir = path.join(ARTIFACT_DIR, 'screenshots');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('2. Opening Hello Message-Flow...');
  const collapsedStrip = page.locator('[data-testid="collapsed-explorer-strip"]');
  if (await collapsedStrip.isVisible()) {
    await collapsedStrip.click();
    await page.waitForTimeout(1000);
  }
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible()) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  console.log('3. Running workflow...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();

  for (let i = 0; i < 4; i++) {
    try {
      const okBtn = page.locator('button[data-testid="messagebox-btn-ok"]').first();
      await okBtn.waitFor({ state: 'visible', timeout: 4000 });
      console.log(`Interactive dialog appeared (#${i + 1}), clicking OK...`);
      await page.waitForTimeout(500);
      await okBtn.click();
      await page.waitForTimeout(800);
    } catch {
      break;
    }
  }

  await page.waitForTimeout(2500);

  console.log('4. Ensuring workbench dock is open and clicking Console & Logs...');
  const maxBtn = page.locator('[data-testid="workbench-maximize-btn"]').first();
  const isOpen = await maxBtn.isVisible();
  console.log(`Is workbench currently open: ${isOpen}`);
  if (!isOpen) {
    await page.keyboard.press('Control+j');
    await page.waitForTimeout(800);
  }

  // Click Console & Logs tab
  const consoleTab = page.locator('button:has-text("Console & Logs")').first();
  await consoleTab.click({ force: true });
  await page.waitForTimeout(1000);

  // Maximize workbench to show full log stream clearly
  if (await maxBtn.isVisible()) {
    await maxBtn.click();
    await page.waitForTimeout(800);
  }

  // Screenshot: Console & Logs tab showing real-time execution logs
  const s2 = path.join(screenshotsDir, 'filesystem_02_execution_logs_guardrail_skip.png');
  await page.screenshot({ path: s2 });
  console.log(`Saved screenshot 2 to: ${s2}`);
  fs.copyFileSync(s2, path.join(ARTIFACT_DIR, 'filesystem_02_execution_logs_guardrail_skip.png'));

  // Get log entries text from log stream
  const logItems = await page.locator('[style*="lineHeight: 1.3"], [style*="line-height: 1.3"]').allInnerTexts();
  console.log('=== EXTRACTED CONSOLE & LOGS ===');
  logItems.forEach(item => console.log(item));

  await browser.close();
  console.log('Script completed successfully!');
})();
