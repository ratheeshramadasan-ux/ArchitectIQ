const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }
  const flowBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowBtn.isVisible()) { await flowBtn.click(); await page.waitForTimeout(1500); }
  const openProj = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProj.isVisible()) { await openProj.click(); await page.waitForTimeout(2000); }
  await page.waitForSelector('.react-flow__node', { timeout: 15000 });

  // Click "Manage Variables & Scopes" in footer
  const manageVarsBtn = page.locator('text=Manage Variables & Scopes').first();
  if (await manageVarsBtn.isVisible()) {
    console.log('Clicking Manage Variables & Scopes in footer...');
    await manageVarsBtn.click();
    await page.waitForTimeout(1000);
  }

  // Screenshot 1: Variables modal
  const screenshotPathModal = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots\\aiq_v44_129_variables_modal_clean.png';
  await page.screenshot({ path: screenshotPathModal, fullPage: true });
  console.log('Saved modal screenshot:', screenshotPathModal);

  // Close modal by pressing Escape or clicking close button
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1000);

  // Take screenshot of workbench/canvas
  const screenshotPath = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots\\aiq_v44_130_workbench_clean_no_dummy.png';
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Saved clean workbench screenshot:', screenshotPath);

  // Save local screenshot
  const localScreenshotPath = path.resolve(__dirname, '../screenshots/aiq_v44_130_workbench_clean_no_dummy.png');
  await page.screenshot({ path: localScreenshotPath, fullPage: true });
  console.log('Saved local:', localScreenshotPath);

  await browser.close();
})();
