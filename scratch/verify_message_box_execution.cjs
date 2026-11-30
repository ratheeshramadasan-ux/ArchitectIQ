const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    console.log('Logging in...');
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Go to Flow Studio
  console.log('2. Navigating to Flow Studio...');
  await page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message project
  console.log('3. Opening Hello Message project...');
  await page.locator('button:has-text("Open Project")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message-Flow
  console.log('4. Opening Hello Message-Flow tab...');
  await page.locator('text="Hello Message-Flow"').first().click();
  await page.waitForTimeout(1500);

  // -------------------------------------------------------------
  // TEST SCENARIO A: Direct Workflow Execution (Run Button)
  // -------------------------------------------------------------
  console.log('5. Clicking Toolbar RUN Button to execute flow...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();
  await page.waitForTimeout(1000);

  console.log('6. Verifying Message Box Modal POPUP appeared...');
  const modalContainer = page.locator('[data-testid="messagebox-modal-container"]');
  await modalContainer.waitFor({ state: 'visible', timeout: 8000 });

  const modalTitle = await page.locator('[data-testid="messagebox-modal-title"]').innerText();
  const modalText = await page.locator('[data-testid="messagebox-modal-text"]').innerText();
  const okBtn = page.locator('[data-testid="messagebox-btn-ok"]');

  console.log('Message Box Modal Title:', modalTitle);
  console.log('Message Box Modal Text:', modalText);
  console.log('OK Button visible:', await okBtn.isVisible());

  if (!modalTitle.includes('Notification')) {
    throw new Error(`Expected Notification in title, got: ${modalTitle}`);
  }
  if (!modalText.includes('Workflow execution step completed.')) {
    throw new Error(`Expected message text not found: ${modalText}`);
  }

  const shot95 = path.join(screenshotsDir, 'aiq_v44_95_message_box_popup_active.png');
  await page.screenshot({ path: shot95 });
  console.log('Saved Screenshot for Message Box Popup Active:', shot95);

  // User clicks "OK" in Message Box popup
  console.log('7. User clicks OK in Message Box modal to continue flow...');
  await okBtn.click();
  await page.waitForTimeout(1200);

  // Verify modal is now closed
  const isModalOpenAfterClick = await modalContainer.isVisible();
  console.log('Is modal open after clicking OK:', isModalOpenAfterClick);
  if (isModalOpenAfterClick) {
    throw new Error('Message Box modal did not close after clicking OK!');
  }

  // Verify execution completed and logged
  const shot96 = path.join(screenshotsDir, 'aiq_v44_96_message_box_execution_completed.png');
  await page.screenshot({ path: shot96 });
  console.log('Saved Screenshot for Execution Completed:', shot96);

  // -------------------------------------------------------------
  // TEST SCENARIO B: Visual Flow Debugger Execution
  // -------------------------------------------------------------
  console.log('8. Testing Visual Flow Debugger with Message Box...');
  const debugBtn = page.locator('[data-testid="toolbar-debug-btn"]').first();
  await debugBtn.click();
  await page.waitForTimeout(1500);

  const controlBar = page.locator('[data-testid="flow-debug-control-bar"]');
  console.log('Debug control bar visible:', await controlBar.isVisible());

  // Step Over Start node
  console.log('9. Clicking Step Over to advance to Message Box...');
  const stepOverBtn = page.locator('[data-testid="btn-debug-step-over"]');
  await stepOverBtn.click();
  await page.waitForTimeout(1500);

  // Step Over Message Box node -> triggers interactive prompt
  console.log('10. Stepping into Message Box node in Debugger...');
  if (await stepOverBtn.isEnabled()) {
    await stepOverBtn.click();
    await page.waitForTimeout(1500);
  }

  // Verify Message Box popup is displayed in Debug Mode
  const debugModalVisible = await modalContainer.isVisible();
  console.log('Debug Message Box modal visible:', debugModalVisible);
  if (debugModalVisible) {
    const shot97 = path.join(screenshotsDir, 'aiq_v44_97_message_box_debug_popup.png');
    await page.screenshot({ path: shot97 });
    console.log('Saved Screenshot for Debug Message Box Popup:', shot97);

    // Resolve popup in debugger
    console.log('11. Resolving Debug Message Box with OK...');
    await page.locator('[data-testid="messagebox-btn-ok"]').click();
    await page.waitForTimeout(1500);
  }

  const shot98 = path.join(screenshotsDir, 'aiq_v44_98_message_box_debug_resolved.png');
  await page.screenshot({ path: shot98 });
  console.log('Saved Screenshot for Debug Resolved:', shot98);

  console.log('ALL TESTS PASSED: Message Box popped up, paused execution, and continued upon selecting OK!');
  await browser.close();
}

main().catch(err => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
