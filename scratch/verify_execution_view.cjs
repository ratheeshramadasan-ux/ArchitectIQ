const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de';
const screenshotsDir = path.join(ARTIFACT_DIR, 'screenshots');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
      console.log(`Dialog appeared (#${i + 1}), clicking OK...`);
      await page.waitForTimeout(500);
      await okBtn.click();
      await page.waitForTimeout(800);
    } catch {
      break;
    }
  }

  await page.waitForTimeout(2500);

  console.log('4. Switching to EXECUTION mode...');
  const execBtn = page.locator('button:text-is("EXECUTION")').first();
  if (await execBtn.isVisible()) {
    await execBtn.click();
    console.log('Clicked EXECUTION mode button');
    await page.waitForTimeout(1500);
  } else {
    const workbenchBtn = page.locator('button:has-text("Workbench")').first();
    if (await workbenchBtn.isVisible()) {
      await workbenchBtn.click();
      console.log('Clicked Workbench button');
      await page.waitForTimeout(1500);
    }
  }

  const s3 = path.join(ARTIFACT_DIR, 'retry_03_execution_filesystem_guardrails.png');
  const s3b = path.join(screenshotsDir, 'retry_03_execution_filesystem_guardrails.png');
  await page.screenshot({ path: s3 });
  fs.copyFileSync(s3, s3b);
  console.log(`Saved screenshot 3 to: ${s3}`);

  const bodyText = await page.innerText('body');
  console.log('=== MATCHED LOGS IN VIEW ===');
  bodyText.split('\n').filter(line => line.includes('Folder') || line.includes('Create Folder') || line.includes('FILESYSTEM') || line.includes('already exists') || line.includes('completed successfully')).forEach(l => console.log(l));

  await browser.close();
  console.log('DONE!');
})();
