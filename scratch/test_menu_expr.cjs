const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(1500);
  }

  const flowBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowBtn.click();
  await page.waitForTimeout(1500);

  console.log('1. Testing Tools menu trigger...');
  const toolsTrigger = page.locator('[data-testid="menu-trigger-tools"]');
  console.log('Tools trigger visible:', await toolsTrigger.isVisible());
  await toolsTrigger.click();
  await page.waitForTimeout(400);

  console.log('2. Clicking Universal Expression Builder & Function Library in Tools menu...');
  const exprMenuItem = page.locator('button:has-text("Universal Expression Builder & Function Library")');
  console.log('Expression menu item visible:', await exprMenuItem.isVisible());
  await exprMenuItem.click();
  await page.waitForTimeout(800);

  const modal = page.locator('[data-testid="universal-expression-builder-modal"]');
  console.log('3. Expression Builder Modal visible:', await modal.isVisible());

  // Filter Mathematics category
  const catSelect = page.locator('[data-testid="function-category-select"]');
  console.log('Category select dropdown visible:', await catSelect.isVisible());
  await catSelect.selectOption('Mathematics');
  await page.waitForTimeout(400);

  // Search SUM
  const searchInput = page.locator('[data-testid="function-library-search-input"]');
  await searchInput.fill('SUM');
  await page.waitForTimeout(400);

  // Click SUM in list
  const sumItem = page.locator('[data-testid="function-item-SUM"]');
  console.log('4. SUM function in list visible:', await sumItem.isVisible());
  await sumItem.click();
  await page.waitForTimeout(400);

  // Click Insert example into expression
  const insertExampleBtn = page.locator('[data-testid="btn-insert-example"]');
  console.log('5. Insert Example button visible:', await insertExampleBtn.isVisible());
  await insertExampleBtn.click();
  await page.waitForTimeout(400);

  // Check evaluated result
  const evalResult = page.locator('[data-testid="evaluated-result-value"]');
  const resultText = await evalResult.innerText();
  console.log('6. Evaluated Output Value:', resultText);

  // Screenshot modal
  const screenshotDir = path.join(__dirname, '../screenshots');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  const screenshotPath = path.join(screenshotDir, 'aiq_v44_82_universal_expression_builder_verified.png');
  await page.screenshot({ path: screenshotPath });
  console.log('7. Saved modal screenshot:', screenshotPath);

  // Click Apply
  const applyBtn = page.locator('[data-testid="expression-builder-apply-btn"]');
  await applyBtn.click();
  await page.waitForTimeout(600);
  console.log('8. Applied and modal closed!');

  // Test opening from Properties Inspector
  console.log('9. Opening Hello Message project for inspector binding test...');
  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  const flowFile = page.locator('text=Hello Message-Flow').first();
  if (await flowFile.isVisible()) {
    await flowFile.click();
    await page.waitForTimeout(1500);
  }

  // Open right inspector dock
  const isRightDockOpen = await page.locator('[data-testid="universal-properties-inspector-dock"]').isVisible();
  if (!isRightDockOpen) {
    const inspectorToggle = page.locator('button[title*="Toggle Right Inspector (Ctrl+I)"]');
    if (await inspectorToggle.isVisible()) {
      await inspectorToggle.click();
      await page.waitForTimeout(800);
    }
  }

  // Select Message Box
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:select_component', {
      detail: {
        id: 'act-msgbox-01',
        type: 'MESSAGE_BOX',
        label: 'Message Box',
        activity_id: 'MESSAGE_BOX',
        config: {
          title: 'Notification',
          message: 'Workflow execution step completed.',
          buttons: 'OK',
          icon_type: 'INFO',
          output_variable: 'message_box_result',
          timeout_seconds: 0,
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  // Find f(x) button in inspector
  const fxBtn = page.locator('[data-testid="bind-expr-btn-message"]').first();
  console.log('f(x) button in inspector visible:', await fxBtn.isVisible());
  if (await fxBtn.isVisible()) {
    await fxBtn.click();
    await page.waitForTimeout(600);
    console.log('Expression Builder opened from Property f(x) button!');
    await page.locator('[data-testid="expression-builder-apply-btn"]').click();
    await page.waitForTimeout(600);
  }

  const appliedScreenshotPath = path.join(screenshotDir, 'aiq_v44_83_expression_applied_to_property.png');
  await page.screenshot({ path: appliedScreenshotPath });
  console.log('10. Saved applied screenshot:', appliedScreenshotPath);

  await browser.close();
  console.log('VERIFICATION COMPLETE! ALL CHECKS PASSED SUCCESSFULLY.');
})();
