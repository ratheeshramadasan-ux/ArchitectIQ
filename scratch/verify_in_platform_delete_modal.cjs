const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function verify() {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1600, height: 950 }
  });

  const page = await context.newPage();

  let nativeDialogTriggered = false;
  page.on('dialog', async (dialog) => {
    console.error('NATIVE DIALOG DETECTED:', dialog.message());
    nativeDialogTriggered = true;
    await dialog.dismiss();
  });

  page.on('console', (msg) => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', (err) => console.log('PAGE_ERROR:', err.message));

  console.log('Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin@architectiq.io...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Switch to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Clicking Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open "Hello Message" project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project in Flow Studio...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node', { timeout: 15000 });
  console.log('Canvas loaded!');

  // Select Message Box node on canvas to open Properties Inspector
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    console.log('Selecting Message Box node...');
    await msgBoxNode.click();
    await page.waitForTimeout(1000);
  }

  // Switch to Variables tab in Properties Inspector
  const inspectorVarsTab = page.locator('button:has-text("Variables"), button[title*="Variables"]').first();
  if (await inspectorVarsTab.isVisible()) {
    console.log('Switching to Variables tab in Inspector...');
    await inspectorVarsTab.click();
    await page.waitForTimeout(800);
  }

  // Find the delete button for the variable in Inspector
  const deleteBtn = page.locator('button[title="Delete Variable"]').first();
  if (await deleteBtn.isVisible()) {
    console.log('Clicking in-platform Delete Variable button...');
    await deleteBtn.click();
    await page.waitForTimeout(800);
  } else {
    console.log('Delete button not found in Inspector, checking Workbench...');
    const wbDeleteBtn = page.locator('[data-testid^="delete-variable-btn-"]').first();
    if (await wbDeleteBtn.isVisible()) {
      await wbDeleteBtn.click();
      await page.waitForTimeout(800);
    }
  }

  // Check if the in-platform MessageBoxModal is visible
  const inPlatformModal = page.locator('[role="dialog"]').filter({ hasText: 'Delete Variable' }).first();
  const isModalVisible = await inPlatformModal.isVisible();
  console.log('In-Platform MessageBoxModal visible:', isModalVisible);
  console.log('Native browser dialog triggered:', nativeDialogTriggered);

  if (nativeDialogTriggered) {
    throw new Error('FAILURE: Browser-native confirm popup was triggered!');
  }
  if (!isModalVisible) {
    throw new Error('FAILURE: In-platform delete confirmation modal was NOT displayed!');
  }

  // Capture screenshot of in-platform delete modal
  const screenshotPathModal = path.join(screenshotDir, 'aiq_v44_131_in_platform_delete_variable_modal.png');
  await page.screenshot({ path: screenshotPathModal, fullPage: true });
  console.log('Captured modal screenshot at:', screenshotPathModal);

  // Save local screenshot
  const localScreenshotPathModal = path.resolve(__dirname, '../screenshots/aiq_v44_131_in_platform_delete_variable_modal.png');
  await page.screenshot({ path: localScreenshotPathModal, fullPage: true });
  console.log('Captured local modal screenshot at:', localScreenshotPathModal);

  // Click "Cancel" first to test non-destructive cancel
  const cancelBtn = page.locator('button:has-text("Cancel")').last();
  console.log('Clicking Cancel in in-platform modal to verify dismissal...');
  await cancelBtn.click();
  await page.waitForTimeout(600);

  // Re-open in-platform delete modal
  console.log('Clicking Delete Variable button again to test confirmation...');
  await deleteBtn.click();
  await page.waitForTimeout(600);

  // Click "OK" to confirm deletion
  const okBtn = page.locator('button:has-text("OK")').last();
  console.log('Clicking OK in in-platform confirmation dialog...');
  await okBtn.click();
  await page.waitForTimeout(1000);

  // Capture screenshot after deletion
  const screenshotPathClean = path.join(screenshotDir, 'aiq_v44_132_variable_deleted_cleanly.png');
  await page.screenshot({ path: screenshotPathClean, fullPage: true });
  console.log('Captured post-deletion screenshot at:', screenshotPathClean);

  const localScreenshotPathClean = path.resolve(__dirname, '../screenshots/aiq_v44_132_variable_deleted_cleanly.png');
  await page.screenshot({ path: localScreenshotPathClean, fullPage: true });
  console.log('Captured local post-deletion screenshot at:', localScreenshotPathClean);

  await browser.close();
  console.log('ALL CHECKS PASSED: Delete confirmation is strictly in-platform!');
}

verify().catch((err) => {
  console.error('Verification error:', err);
  process.exit(1);
});
