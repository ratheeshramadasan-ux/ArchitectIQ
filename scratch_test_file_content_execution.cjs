const { chromium } = require('./apps/web-studio/node_modules/playwright');
const path = require('path');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const artifactDir = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441';

  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 15000 });

  // Login
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  }
  await page.waitForTimeout(1500);

  // Flow Studio
  const flowStudioNav = page.locator('button:has-text("Flow Studio"), [data-testid="nav-dest-flow-studio"]').first();
  if (await flowStudioNav.isVisible({ timeout: 5000 }).catch(() => false)) {
    await flowStudioNav.click();
    await page.waitForTimeout(2000);
  }

  // Open Hello Message-Flow
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible({ timeout: 4000 }).catch(() => false)) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  // Click toolbar Run or Test button inside designer toolbar
  const designerRunBtn = page.locator('[data-testid="toolbar-run-btn"], [data-testid="toolbar-test-btn"]').first();
  if (await designerRunBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
    console.log('Clicking Designer Toolbar Run button...');
    await designerRunBtn.click();
  } else {
    console.log('Triggering run via evaluate...');
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'execute' } }));
    });
  }

  // Wait for 1st Message Box Modal to pop up
  console.log('Waiting for 1st Notification dialog...');
  const msgModal = page.locator('[role="dialog"]:has-text("Notification"), [data-testid="message-box-modal"]').first();
  await msgModal.waitFor({ state: 'visible', timeout: 15000 });

  await page.waitForTimeout(800);

  // Take screenshot of 1st Notification dialog with resolved file content
  await page.screenshot({ path: path.join(artifactDir, 'v11_notification_with_actual_file_content.png') });
  console.log('Saved v11_notification_with_actual_file_content.png');

  // Click OK on 1st Notification
  const okBtn1 = msgModal.locator('button:has-text("OK")').first();
  if (await okBtn1.isVisible({ timeout: 2000 }).catch(() => false)) {
    console.log('Clicking OK on 1st dialog...');
    await okBtn1.click();
  }

  // Wait for 2nd Message Box Modal to pop up
  await page.waitForTimeout(1200);
  const msgModal2 = page.locator('[role="dialog"]:has-text("Notification"), [data-testid="message-box-modal"]').first();
  if (await msgModal2.isVisible({ timeout: 4000 }).catch(() => false)) {
    console.log('2nd Notification dialog visible...');
    await page.screenshot({ path: path.join(artifactDir, 'v11_second_notification_test_success.png') });
    console.log('Saved v11_second_notification_test_success.png');

    const okBtn2 = msgModal2.locator('button:has-text("OK")').first();
    if (await okBtn2.isVisible({ timeout: 2000 }).catch(() => false)) {
      await okBtn2.click();
      await page.waitForTimeout(1500);
    }
  }

  // Capture final workbench state with variables
  await page.screenshot({ path: path.join(artifactDir, 'v11_final_execution_workbench_state.png') });
  console.log('Saved v11_final_execution_workbench_state.png');

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
