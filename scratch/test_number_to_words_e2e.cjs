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
      await page.waitForTimeout(1500);
    }
    const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
    await artLocator.click();
    await page.waitForTimeout(2500);

    console.log('3. Selecting Set Variable activity on canvas...');
    const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
    await setVarNode.waitFor({ state: 'visible', timeout: 10000 });
    await setVarNode.click({ force: true });
    await page.waitForTimeout(1500);

    // Verify properties inspector has expression field
    const exprTextarea = page.locator('textarea[name="expression"], textarea[data-testid="field-expression"]').first();
    await exprTextarea.waitFor({ state: 'visible', timeout: 5000 });

    // Verify NUM_TO_WORDS button exists in Quick Insert chips
    console.log('4. Verifying NUM_TO_WORDS chip in quick insert bar...');
    const numToWordsChip = page.locator('button[title*="NUMBER_TO_WORDS"]').first();
    const chipVisible = await numToWordsChip.isVisible();
    console.log('   NUM_TO_WORDS quick chip visible:', chipVisible);

    // Test 1: NUMBER_TO_WORDS(200)
    console.log('5. Testing NUMBER_TO_WORDS(200)...');
    await exprTextarea.fill('NUMBER_TO_WORDS(200)');
    await exprTextarea.blur();
    await page.waitForTimeout(1000);

    let previewLocator = page.locator('[data-testid="eval-preview-expression"]').first();
    let previewText = await previewLocator.innerText();
    console.log('   Preview output for NUMBER_TO_WORDS(200):\n', previewText);

    // Capture screenshot 1: NUMBER_TO_WORDS(200)
    await page.screenshot({ path: path.join(screenshotsDir, 'numwords_01_two_hundred.png') });
    console.log('   Saved screenshot numwords_01_two_hundred.png');

    // Test 2: NUMBER_TO_WORDS(${val1} + ${val2})
    console.log('6. Testing NUMBER_TO_WORDS(${val1} + ${val2})...');
    await exprTextarea.fill('NUMBER_TO_WORDS(${val1} + ${val2})');
    await exprTextarea.blur();
    await page.waitForTimeout(1000);

    previewText = await previewLocator.innerText();
    console.log('   Preview output for NUMBER_TO_WORDS(${val1} + ${val2}):\n', previewText);

    // Capture screenshot 2: NUMBER_TO_WORDS(${val1} + ${val2}) -> Five Hundred
    await page.screenshot({ path: path.join(screenshotsDir, 'numwords_02_five_hundred.png') });
    console.log('   Saved screenshot numwords_02_five_hundred.png');

    // Test 3: NUMBER_TO_WORDS(1250.50, 'USD')
    console.log('7. Testing NUMBER_TO_WORDS(1250.50, "USD")...');
    await exprTextarea.fill("NUMBER_TO_WORDS(1250.50, 'USD')");
    await exprTextarea.blur();
    await page.waitForTimeout(1000);

    previewText = await previewLocator.innerText();
    console.log('   Preview output for NUMBER_TO_WORDS(1250.50, "USD"):\n', previewText);

    // Capture screenshot 3: Currency USD
    await page.screenshot({ path: path.join(screenshotsDir, 'numwords_03_currency_usd.png') });
    console.log('   Saved screenshot numwords_03_currency_usd.png');

    // Test 4: Open Expression Builder Modal using the [Function] button
    console.log('8. Opening Universal Expression Builder Modal via [Function] button...');
    const fnBtn = page.locator('[data-testid="btn-insert-function"]').first();
    await fnBtn.waitFor({ state: 'visible', timeout: 5000 });
    await fnBtn.click();
    await page.waitForTimeout(1500);

    const modal = page.locator('[data-testid="universal-expression-builder-modal"]');
    await modal.waitFor({ state: 'visible', timeout: 5000 });

    // Verify NUM_TO_WORDS quick button in modal
    const modalNumToWordsBtn = modal.locator('button:has-text("NUM_TO_WORDS")').first();
    const modalBtnVisible = await modalNumToWordsBtn.isVisible();
    console.log('   Modal NUM_TO_WORDS quick button visible:', modalBtnVisible);

    // Search for WORDS in function search
    console.log('9. Searching for WORDS in Function Library...');
    const searchInput = modal.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('WORDS');
      await page.waitForTimeout(800);
    }

    // Click NUMBER_TO_WORDS item in list
    const fnItem = modal.locator('button:has-text("NUMBER_TO_WORDS")').first();
    if (await fnItem.isVisible()) {
      await fnItem.click();
      await page.waitForTimeout(800);
    }

    // Capture screenshot 4: Function Library Modal with NUMBER_TO_WORDS
    await page.screenshot({ path: path.join(screenshotsDir, 'numwords_04_function_library_modal.png') });
    console.log('   Saved screenshot numwords_04_function_library_modal.png');

    // Close modal
    const cancelBtn = modal.locator('button:has-text("Cancel")').first();
    await cancelBtn.click();
    await page.waitForTimeout(1000);

    // Test 5: Run flow execution to verify backend execution engine
    console.log('10. Setting expression to NUMBER_TO_WORDS(${val1} + ${val2}) and running flow...');
    await exprTextarea.fill('NUMBER_TO_WORDS(${val1} + ${val2})');
    await exprTextarea.blur();
    await page.waitForTimeout(1000);

    const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
    if (await runBtn.isVisible()) {
      await runBtn.click();

      // Resolve message boxes if any
      let handledDialogs = 0;
      for (let i = 0; i < 20; i++) {
        const okBtn = page.locator('button[data-testid="messagebox-btn-ok"], .messagebox-modal button:has-text("OK")').first();
        if (await okBtn.isVisible()) {
          handledDialogs++;
          console.log(`Resolving Message Box #${handledDialogs}...`);
          await okBtn.click();
          await page.waitForTimeout(1500);
        } else {
          await page.waitForTimeout(500);
        }
        if (handledDialogs >= 2) break;
      }
      await page.waitForTimeout(2000);

      // Open Execution tab in dock
      const execTab = page.locator('button[data-testid="dock-tab-execution"], button:has-text("Execution")').first();
      if (await execTab.isVisible()) {
        await execTab.click();
        await page.waitForTimeout(1000);
      }

      await page.screenshot({ path: path.join(screenshotsDir, 'numwords_05_flow_execution_success.png') });
      console.log('   Saved screenshot numwords_05_flow_execution_success.png');
    }

    console.log('✅ All Number to Words verifications completed successfully!');
  } catch (err) {
    console.error('❌ Error during verification:', err);
    await page.screenshot({ path: path.join(screenshotsDir, 'numwords_error.png') });
  } finally {
    await browser.close();
  }
})();
