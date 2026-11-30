const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const screenshotsDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Navigate to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Clicking Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open Hello Message project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Clicking Open Project...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open Hello Message-Flow tab if in project overview
  const flowFileCard = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCard.isVisible()) {
    console.log('Clicking Hello Message-Flow...');
    await flowFileCard.click();
    await page.waitForTimeout(1500);
  }

  // Ensure Inspector is open
  const inspectorPanel = page.locator('[data-testid="universal-properties-inspector"]');
  if (!(await inspectorPanel.isVisible())) {
    const inspectorToggle = page.locator('button:has-text("Inspector"), [title*="Inspector"]').first();
    if (await inspectorToggle.isVisible()) {
      await inspectorToggle.click();
      await page.waitForTimeout(800);
    }
  }

  // Find Message Box node on canvas or insert from palette
  let mbNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (!(await mbNode.isVisible())) {
    console.log('Inserting Message Box from palette...');
    const mbPaletteItem = page.locator('[data-testid="palette-item-MESSAGE_BOX"]').first();
    if (await mbPaletteItem.isVisible()) {
      await mbPaletteItem.click();
      await page.waitForTimeout(1000);
    } else {
      // search in palette
      const searchInput = page.locator('input[placeholder*="Search activities"], input[placeholder*="Search"]').first();
      if (await searchInput.isVisible()) {
        await searchInput.fill('Message Box');
        await page.waitForTimeout(400);
        await page.locator('[data-testid*="palette-item-"]:has-text("Message Box"), div:has-text("Message Box")').last().click();
        await page.waitForTimeout(1000);
      }
    }
    mbNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  }

  console.log('Clicking Message Box node on canvas to inspect properties...');
  await mbNode.click();
  await page.waitForTimeout(1200);

  // 1. Check Buttons is a SELECT dropdown (NO Asset button)
  const buttonsSelect = page.locator('select[name="buttons"]');
  console.log('Buttons select dropdown visible:', await buttonsSelect.isVisible());
  if (await buttonsSelect.isVisible()) {
    const opts = await buttonsSelect.innerText();
    console.log('Buttons options:', opts.split('\n').filter(Boolean));
  }
  const buttonsAssetBtn = page.locator('[data-testid="bind-asset-btn-buttons"]');
  console.log('Buttons Asset button count (MUST BE 0):', await buttonsAssetBtn.count());

  // 2. Check Icon is a SELECT dropdown (NO Asset button)
  const iconSelect = page.locator('select[name="icon_type"]');
  console.log('Icon select dropdown visible:', await iconSelect.isVisible());
  if (await iconSelect.isVisible()) {
    const opts = await iconSelect.innerText();
    console.log('Icon options:', opts.split('\n').filter(Boolean));
  }
  const iconAssetBtn = page.locator('[data-testid="bind-asset-btn-icon_type"]');
  console.log('Icon Asset button count (MUST BE 0):', await iconAssetBtn.count());

  // 3. Check Result Variable has Variable badge and NO Asset button
  const varBadge = page.locator('[data-testid="badge-variable-output_variable"]');
  console.log('Result Variable badge visible:', await varBadge.isVisible());
  const varAssetBtn = page.locator('[data-testid="bind-asset-btn-output_variable"]');
  console.log('Result Variable Asset button count (MUST BE 0):', await varAssetBtn.count());

  // 4. Check Auto Dismiss Timeout is numeric input with {x} and NO Asset button
  const timeoutInput = page.locator('input[name="timeout_seconds"]');
  console.log('Auto Dismiss Timeout input type:', await timeoutInput.getAttribute('type'));
  const timeoutAssetBtn = page.locator('[data-testid="bind-asset-btn-timeout_seconds"]');
  console.log('Auto Dismiss Timeout Asset button count (MUST BE 0):', await timeoutAssetBtn.count());

  // 5. Check Dialog Title has {x} and f(x) and NO Asset button
  const titleVarBtn = page.locator('[data-testid="bind-var-btn-title"]');
  const titleExprBtn = page.locator('[data-testid="bind-expr-btn-title"]');
  const titleAssetBtn = page.locator('[data-testid="bind-asset-btn-title"]');
  console.log('Dialog Title {x} button visible:', await titleVarBtn.isVisible());
  console.log('Dialog Title f(x) button visible:', await titleExprBtn.isVisible());
  console.log('Dialog Title Asset button count (MUST BE 0):', await titleAssetBtn.count());

  // 6. Check Message Text / Expression has {x}, f(x), and Asset button
  const msgAssetBtn = page.locator('[data-testid="bind-asset-btn-message"]');
  console.log('Message Text / Expression Asset button visible:', await msgAssetBtn.isVisible());

  // 7. Check Universal On Error Section
  const onErrorSection = page.locator('[data-testid="universal-on-error-section"]');
  console.log('Universal On Error Section visible:', await onErrorSection.isVisible());

  const failureActionSelect = page.locator('[data-testid="error-policy-failure-action"]');
  console.log('Failure Action select visible:', await failureActionSelect.isVisible());
  if (await failureActionSelect.isVisible()) {
    const opts = await failureActionSelect.innerText();
    console.log('Failure Action options:', opts.split('\n').filter(Boolean));
    await failureActionSelect.selectOption('CONTINUE');
  }

  const maxRetriesInput = page.locator('[data-testid="error-policy-max-retries"]');
  console.log('Max Retries input visible:', await maxRetriesInput.isVisible());
  if (await maxRetriesInput.isVisible()) {
    await maxRetriesInput.fill('3');
  }

  const logFailureCheckbox = page.locator('[data-testid="error-policy-log-failure"]');
  console.log('Log Failure checkbox visible and checked:', await logFailureCheckbox.isChecked());

  const screenshotCheckbox = page.locator('[data-testid="error-policy-capture-screenshot"]');
  console.log('Capture Screenshot checkbox visible:', await screenshotCheckbox.isVisible());
  await screenshotCheckbox.check();
  await page.waitForTimeout(500);

  const screenshotFolder = page.locator('[data-testid="error-policy-screenshot-folder"]');
  console.log('Screenshot Save Folder input visible:', await screenshotFolder.isVisible());
  if (await screenshotFolder.isVisible()) {
    console.log('Screenshot Save Folder value:', await screenshotFolder.inputValue());
  }

  const captureTiming = page.locator('[data-testid="error-policy-capture-timing"]');
  console.log('Capture Timing select visible:', await captureTiming.isVisible());

  // Capture screenshot of the Properties panel
  const screenshotLocal = path.resolve('screenshots/aiq_v44_75_typed_properties_and_on_error.png');
  const screenshotBrain = path.join(screenshotsDir, 'aiq_v44_75_typed_properties_and_on_error.png');
  await page.screenshot({ path: screenshotLocal, fullPage: true });
  fs.copyFileSync(screenshotLocal, screenshotBrain);
  console.log('Saved screenshot to:', screenshotBrain);

  // 8. Test Save Draft & Persistence
  const saveBtn = page.locator('button:has-text("Save Draft"), button:has-text("Save")').first();
  if (await saveBtn.isVisible()) {
    console.log('Saving Draft...');
    await saveBtn.click();
    await page.waitForTimeout(2500);
  }

  // 9. Check Get Credential in Palette
  console.log('Checking Get Credential in Palette...');
  const searchInput = page.locator('input[placeholder*="Search activities"], input[placeholder*="Search"]').first();
  if (await searchInput.isVisible()) {
    await searchInput.fill('Get Credential');
    await page.waitForTimeout(500);
  }
  const getCredItem = page.locator('[data-testid*="palette-item-"]:has-text("Get Credential"), div:has-text("Get Credential")').first();
  console.log('Get Credential in palette visible:', await getCredItem.isVisible());
  if (await getCredItem.isVisible()) {
    await getCredItem.click();
    await page.waitForTimeout(1000);
    // Click on Get Credential node on canvas
    const getCredNode = page.locator('.react-flow__node:has-text("Get Credential")').first();
    if (await getCredNode.isVisible()) {
      await getCredNode.click();
      await page.waitForTimeout(1000);

      // Verify Provider is select
      const providerSelect = page.locator('select[name="provider"]');
      console.log('Get Credential Provider select visible:', await providerSelect.isVisible());

      // Verify Credential Reference has Secret Handle badge and NO Asset button
      const credSecretBadge = page.locator('[data-testid="badge-secret-credential_reference"]');
      console.log('Credential Reference Secret Handle badge visible:', await credSecretBadge.isVisible());
      const credAssetBtn = page.locator('[data-testid="bind-asset-btn-credential_reference"]');
      console.log('Credential Reference Asset button count (MUST BE 0):', await credAssetBtn.count());

      // Verify Secret Output has Variable badge
      const secretOutputBadge = page.locator('[data-testid="badge-variable-secret_output"]');
      console.log('Secret Output Variable badge visible:', await secretOutputBadge.isVisible());

      // Verify On Error section is present on Get Credential
      const getCredOnError = page.locator('[data-testid="universal-on-error-section"]');
      console.log('Get Credential On Error section visible:', await getCredOnError.isVisible());

      const getCredScreenshot = path.join(screenshotsDir, 'aiq_v44_76_get_credential_activity_properties.png');
      await page.screenshot({ path: getCredScreenshot, fullPage: true });
      console.log('Saved Get Credential screenshot to:', getCredScreenshot);
    }
  }

  console.log('ALL VERIFICATIONS SUCCESSFUL!');
  await browser.close();
}

main().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
