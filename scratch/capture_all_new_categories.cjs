const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), a:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  const catSelect = page.locator('[data-testid="palette-category-select"]');
  await catSelect.waitFor({ state: 'visible', timeout: 8000 });

  // 1. Select Microsoft Office
  await catSelect.selectOption('Microsoft Office');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_32_microsoft_office_category_expanded.png') });
  console.log('Captured aiq_v44_32_microsoft_office_category_expanded.png');

  // 2. Select FTP & SFTP Transfer
  await catSelect.selectOption('FTP & SFTP Transfer');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_33_ftp_sftp_category_expanded.png') });
  console.log('Captured aiq_v44_33_ftp_sftp_category_expanded.png');

  // 3. Select Folder Operations
  await catSelect.selectOption('Folder Operations');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_34_folder_operations_category_expanded.png') });
  console.log('Captured aiq_v44_34_folder_operations_category_expanded.png');

  // 4. Select File Operations
  await catSelect.selectOption('File Operations');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_35_file_operations_category_expanded.png') });
  console.log('Captured aiq_v44_35_file_operations_category_expanded.png');

  await browser.close();
  console.log('=== All category screenshots captured successfully! ===');
})();
