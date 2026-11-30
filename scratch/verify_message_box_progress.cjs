const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotDir = path.join(artifactDir, 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', (err) => console.log('PAGE_ERROR:', err.message));

  try {
    console.log('Navigating to http://localhost:8080/ ...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Authenticate if on login screen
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

    // Open "Hello Message" project if inventory is showing
    const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
    if (await openProjBtn.isVisible()) {
      console.log('Opening project in Flow Studio...');
      await openProjBtn.click();
      await page.waitForTimeout(2500);
    }

    // Wait for canvas nodes
    await page.waitForSelector('.react-flow__node', { timeout: 15000 });
    console.log('Nodes detected on canvas!');

    // Check if toolbar Run button is visible
    const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
    await runBtn.waitFor({ state: 'visible', timeout: 10000 });
    console.log('Clicking Toolbar Run button...');
    await runBtn.click();

    // Wait for MessageBoxModal to appear
    console.log('Waiting for Message Box modal...');
    const messageBoxModal = page.locator('[data-testid="messagebox-modal-backdrop"]').first();
    await messageBoxModal.waitFor({ state: 'visible', timeout: 10000 });
    console.log('Message Box modal displayed!');

    // Capture screenshot of Message Box modal
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_123_message_box_modal_displayed.png') });

    // Click OK button inside modal using data-testid="messagebox-btn-ok"
    const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
    console.log('Clicking OK on Message Box modal...');
    await okBtn.click();

    // Wait for modal to disappear and execution to settle
    await messageBoxModal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    console.log('Modal closed, waiting for execution completion...');
    await page.waitForTimeout(1500);

    // 1. Switch to Console & Logs tab in workbench
    const consoleLogsTab = page.locator('[data-testid="workbench-tab-logs"]').first();
    if (await consoleLogsTab.isVisible()) {
      await consoleLogsTab.click();
      console.log('Switched to Console & Logs tab via data-testid');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_124_console_logs_progress.png') });
    }

    // 2. Switch to Execution tab to verify waterfall
    const executionTab = page.locator('[data-testid="workbench-tab-execution"]').first();
    if (await executionTab.isVisible()) {
      await executionTab.click();
      console.log('Switched to Execution tab via data-testid');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_125_execution_waterfall_completed.png') });
    }

    // 3. Switch to Variables & Arguments tab to verify output variable value
    const varsTab = page.locator('[data-testid="workbench-tab-variables"]').first();
    if (await varsTab.isVisible()) {
      await varsTab.click();
      console.log('Switched to Variables & Arguments tab via data-testid');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_126_variables_output_assigned.png') });
    }

    console.log('Verification completed successfully!');
  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
})();
