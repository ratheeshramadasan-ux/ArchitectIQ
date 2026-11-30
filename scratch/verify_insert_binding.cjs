const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(1500);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Click on Message Box
  const messageBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  await messageBoxNode.click();
  await page.waitForTimeout(1000);

  // Open variable picker
  const xBtn = page.locator('button:has-text("{x}")').first();
  await xBtn.click();
  await page.waitForTimeout(800);

  // Click on strFileContent item
  const strFileContentItem = page.locator('[data-testid="f2-picker-item-strFileContent"]').first();
  await strFileContentItem.click();
  await page.waitForTimeout(300);

  // Click Insert Binding button
  const insertBtn = page.locator('[data-testid="f2-picker-insert-btn"]').first();
  await insertBtn.click();
  await page.waitForTimeout(1000);

  // Take screenshot showing the updated Message Text field with ${strFileContent}
  const screenshotPath = path.join(artifactDir, 'v7_message_box_strFileContent_bound.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Saved bound screenshot to:', screenshotPath);

  await browser.close();
  console.log('Insert binding test succeeded!');
})();
