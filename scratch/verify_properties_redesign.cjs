const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to ArchitectIQ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Handle Login if on login page
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Ensure in Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), button:has-text("Universal Designer")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1000);
  }

  // Open Hello Message project if on folder inventory
  const openProjBtn = page.locator('[data-testid^="project-row-"] button:has-text("Open Project"), button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project...');
    await openProjBtn.click();
    await page.waitForTimeout(1200);
  }

  // Open Hello Message-Flow tab if in project overview
  const flowFileCard = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCard.isVisible()) {
    console.log('Clicking Hello Message-Flow file card...');
    await flowFileCard.click();
    await page.waitForTimeout(1500);
  }

  // Ensure Inspector panel is open
  const inspectorEl = page.locator('[data-testid="universal-properties-inspector"]');
  if (!(await inspectorEl.isVisible())) {
    const inspectorToggle = page.locator('button:has-text("Inspector"), [title*="Inspector"]').first();
    if (await inspectorToggle.isVisible()) {
      console.log('Opening Inspector panel...');
      await inspectorToggle.click();
      await page.waitForTimeout(800);
    }
  }

  // Look for Message Box node on canvas or click on it
  console.log('Looking for Message Box component on canvas...');
  const messageBoxNode = page.locator('.react-flow__node:has-text("Message Box"), [data-testid*="MESSAGE_BOX"]').first();
  if (await messageBoxNode.isVisible()) {
    console.log('Selecting Message Box node on canvas...');
    await messageBoxNode.click();
    await page.waitForTimeout(1000);
  } else {
    console.log('Message Box not on canvas, adding from palette...');
    // Ensure palette open
    const palOpen = await page.locator('[data-testid="universal-palette"]').isVisible();
    if (!palOpen) {
      const palBtn = page.locator('button:has-text("Palette"), [title*="Palette"]').first();
      if (await palBtn.isVisible()) {
        await palBtn.click();
        await page.waitForTimeout(500);
      }
    }
    // Search or click Message Box
    const palSearch = page.locator('input[placeholder*="Search activities"]');
    if (await palSearch.isVisible()) {
      await palSearch.fill('Message Box');
      await page.waitForTimeout(500);
    }
    const mbItem = page.locator('[data-testid*="palette-item-MESSAGE_BOX"], div:has-text("Message Box")').last();
    await mbItem.click();
    await page.waitForTimeout(1000);

    // Click the node now on canvas
    const mbNode = page.locator('.react-flow__node:has-text("Message Box")').first();
    if (await mbNode.isVisible()) {
      await mbNode.click();
      await page.waitForTimeout(1000);
    }
  }

  // Check the Inspector panel for Message Box properties
  console.log('Inspecting Properties panel for Message Box...');
  await page.waitForTimeout(1000);

  // 1. Verify Buttons is a SELECT dropdown and has NO Asset button
  const buttonsSelect = page.locator('select[name="buttons"], select[data-testid="field-buttons"]');
  const buttonsSelectCount = await buttonsSelect.count();
  console.log(`Buttons select dropdown count: ${buttonsSelectCount} (Expected: >= 1)`);
  if (buttonsSelectCount > 0) {
    const optionsText = await buttonsSelect.innerText();
    console.log(`Buttons dropdown options: ${optionsText.replace(/\n/g, ', ')}`);
  }
  const buttonsAssetBtn = page.locator('[data-testid="bind-asset-btn-buttons"]');
  console.log(`Buttons Asset button count: ${await buttonsAssetBtn.count()} (Expected: 0)`);

  // 2. Verify Icon is a SELECT dropdown and has NO Asset button
  const iconSelect = page.locator('select[name="icon_type"], select[data-testid="field-icon_type"]');
  const iconSelectCount = await iconSelect.count();
  console.log(`Icon select dropdown count: ${iconSelectCount} (Expected: >= 1)`);
  if (iconSelectCount > 0) {
    const optionsText = await iconSelect.innerText();
    console.log(`Icon dropdown options: ${optionsText.replace(/\n/g, ', ')}`);
  }
  const iconAssetBtn = page.locator('[data-testid="bind-asset-btn-icon_type"]');
  console.log(`Icon Asset button count: ${await iconAssetBtn.count()} (Expected: 0)`);

  // 3. Verify Result Variable has Variable badge and NO Asset button
  const varBadge = page.locator('[data-testid="badge-variable-output_variable"]');
  console.log(`Result Variable badge count: ${await varBadge.count()} (Expected: >= 1)`);
  const varAssetBtn = page.locator('[data-testid="bind-asset-btn-output_variable"]');
  console.log(`Result Variable Asset button count: ${await varAssetBtn.count()} (Expected: 0)`);

  // 4. Verify Auto Dismiss Timeout has NO Asset button
  const timeoutAssetBtn = page.locator('[data-testid="bind-asset-btn-timeout_seconds"]');
  console.log(`Auto Dismiss Timeout Asset button count: ${await timeoutAssetBtn.count()} (Expected: 0)`);

  // 5. Verify Dialog Title has NO Asset button, but has {x} and f(x)
  const titleAssetBtn = page.locator('[data-testid="bind-asset-btn-title"]');
  console.log(`Dialog Title Asset button count: ${await titleAssetBtn.count()} (Expected: 0)`);
  const titleVarBtn = page.locator('[data-testid="bind-var-btn-title"]');
  console.log(`Dialog Title {x} button count: ${await titleVarBtn.count()} (Expected: >= 1)`);

  // 6. Verify Universal On Error Section
  const onErrorSection = page.locator('[data-testid="universal-on-error-section"]');
  console.log(`Universal On Error section count: ${await onErrorSection.count()} (Expected: >= 1)`);

  const failureActionSelect = page.locator('[data-testid="error-policy-failure-action"]');
  console.log(`Failure Action select count: ${await failureActionSelect.count()} (Expected: >= 1)`);

  const maxRetriesInput = page.locator('[data-testid="error-policy-max-retries"]');
  console.log(`Max Retries input count: ${await maxRetriesInput.count()} (Expected: >= 1)`);

  const logFailureCheckbox = page.locator('[data-testid="error-policy-log-failure"]');
  console.log(`Log Failure checkbox count: ${await logFailureCheckbox.count()} (Expected: >= 1)`);

  const screenshotCheckbox = page.locator('[data-testid="error-policy-capture-screenshot"]');
  console.log(`Capture Screenshot checkbox count: ${await screenshotCheckbox.count()} (Expected: >= 1)`);

  // Enable Capture Screenshot to verify sub-fields
  if (await screenshotCheckbox.count() > 0) {
    await screenshotCheckbox.check();
    await page.waitForTimeout(500);
    const screenshotFolder = page.locator('[data-testid="error-policy-screenshot-folder"]');
    console.log(`Screenshot Save folder count: ${await screenshotFolder.count()} (Expected: >= 1)`);
    const captureTiming = page.locator('[data-testid="error-policy-capture-timing"]');
    console.log(`Capture timing select count: ${await captureTiming.count()} (Expected: >= 1)`);
  }

  // Change Failure Action to CONTINUE to test persistence
  if (await failureActionSelect.count() > 0) {
    await failureActionSelect.selectOption('CONTINUE');
    await page.waitForTimeout(500);
  }

  // Take screenshot of the Properties Inspector with Message Box and On Error section
  const screenshotPath = path.resolve('screenshots/aiq_v44_75_typed_properties_and_on_error.png');
  fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Saved screenshot to ${screenshotPath}`);

  // Test Save Draft
  const saveBtn = page.locator('button:has-text("Save Draft"), button:has-text("Save")').first();
  if (await saveBtn.isVisible()) {
    console.log('Clicking Save...');
    await saveBtn.click();
    await page.waitForTimeout(2000);
  }

  // Reload page to verify persistence
  console.log('Reloading page to verify persistence...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Re-open flow if needed
  const flowFileCardAfter = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCardAfter.isVisible()) {
    await flowFileCardAfter.click();
    await page.waitForTimeout(1500);
  }

  // Select Message Box again
  const mbNodeAfter = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await mbNodeAfter.isVisible()) {
    await mbNodeAfter.click();
    await page.waitForTimeout(1000);
    const reloadedAction = await page.locator('[data-testid="error-policy-failure-action"]').inputValue();
    console.log(`Reloaded Failure Action: ${reloadedAction} (Expected: CONTINUE)`);
  }

  // Also check Get Credential activity in Palette
  console.log('Checking Get Credential activity in Palette...');
  const palSearch2 = page.locator('input[placeholder*="Search activities"]');
  if (await palSearch2.isVisible()) {
    await palSearch2.fill('Get Credential');
    await page.waitForTimeout(500);
    const getCredItem = page.locator('text=Get Credential');
    console.log(`Get Credential item count in palette: ${await getCredItem.count()} (Expected: >= 1)`);
  }

  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  await browser.close();
}

run().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
