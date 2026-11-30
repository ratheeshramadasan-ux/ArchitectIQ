const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  try {
    console.log('1. Navigating to Flow Studio (port 8080)...');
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
    await artLocator.click();
    await page.waitForTimeout(2500);

    // Click Message Box node on canvas
    console.log('3. Selecting Message Box node on canvas...');
    const mbNode = page.locator('.react-flow__node:has-text("Message Box")').first();
    await mbNode.waitFor({ state: 'visible', timeout: 5000 });
    await mbNode.click({ force: true });
    await page.waitForTimeout(1000);

    // Update Message Box message property to test nested tokens and functions
    console.log('4. Configuring Message Box message template...');
    const msgField = page.locator('textarea[name="message"], textarea[data-testid="field-message"]').first();
    if (await msgField.isVisible()) {
      const userMessage = 'Workflow execution step completed. Val1 - TO_STRING(700) , Val2 - TO_STRING(300) , - ${sum(${val1},300)}';
      await msgField.fill(userMessage);
      await msgField.blur();
      await page.waitForTimeout(1000);

      // Check Expression Preview if open
      const previewLoc = page.locator('[data-testid="eval-preview-message"]').first();
      if (await previewLoc.isVisible()) {
        const previewText = await previewLoc.innerText();
        console.log('   Message Box preview:\n', previewText);
      }
    }

    // Now click Run to trigger execution and examine the Message Box popup dialog!
    console.log('5. Clicking Run to execute workflow and display Message Box dialog...');
    const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
    await runBtn.click();
    await page.waitForTimeout(2000);

    // Wait for Message Box dialog to pop up
    const modalBackdrop = page.locator('[data-testid="messagebox-modal-backdrop"]');
    await modalBackdrop.waitFor({ state: 'visible', timeout: 10000 });

    const dialogText = await page.locator('[data-testid="messagebox-modal-text"]').innerText();
    console.log('==============================================');
    console.log('ACTUAL DISPLAYED MESSAGE BOX TEXT:');
    console.log(dialogText);
    console.log('==============================================');

    // Take screenshot of the resolved Message Box dialog
    const shotPath = path.join(screenshotsDir, 'msgbox_01_sum_and_functions_resolved.png');
    await page.screenshot({ path: shotPath });
    console.log('Saved screenshot:', shotPath);

    // Resolve dialog with OK
    const okBtn = page.locator('button[data-testid="messagebox-btn-ok"]').first();
    await okBtn.click();
    await page.waitForTimeout(1500);

    // Handle any second message box if present
    for (let i = 0; i < 5; i++) {
      const secondOk = page.locator('button[data-testid="messagebox-btn-ok"]').first();
      if (await secondOk.isVisible()) {
        console.log('Resolving second message box...');
        await secondOk.click();
        await page.waitForTimeout(1000);
      } else {
        break;
      }
    }

    await page.waitForTimeout(1500);
    const shotPathCompleted = path.join(screenshotsDir, 'msgbox_02_flow_completed.png');
    await page.screenshot({ path: shotPathCompleted });
    console.log('Saved screenshot:', shotPathCompleted);

    console.log('✅ Message Box verification finished successfully!');
  } catch (err) {
    console.error('❌ Verification failed:', err);
    await page.screenshot({ path: path.join(screenshotsDir, 'msgbox_error.png') });
  } finally {
    await browser.close();
  }
})();
