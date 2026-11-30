const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function testPropertiesInspector() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Go to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open Project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // If inspector is not open, click the Inspector toggle
  const inspectorToggle = page.locator('button[title*="Inspector (Ctrl+I)"], button:has-text("Inspector")').first();
  const isDockOpen = await page.locator('[data-testid="universal-properties-inspector-dock"]').isVisible();
  console.log('Is right dock open before click:', isDockOpen);
  if (!isDockOpen && await inspectorToggle.isVisible()) {
    await inspectorToggle.click();
    await page.waitForTimeout(1000);
  }

  // Click on Message Box node
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    console.log('Clicking Message Box node...');
    await msgBoxNode.click();
    await page.waitForTimeout(1500);
  }

  // Now inspect the Properties Inspector
  const inspectorDock = page.locator('[data-testid="universal-properties-inspector-dock"]');
  console.log('Is right dock open after clicking Message Box:', await inspectorDock.isVisible());

  // Check Buttons select
  const buttonsSelect = page.locator('select[name="buttons"]');
  const hasButtonsSelect = await buttonsSelect.isVisible();
  console.log('Buttons select dropdown visible:', hasButtonsSelect);
  if (hasButtonsSelect) {
    console.log('Buttons options:', await buttonsSelect.locator('option').allInnerTexts());
  }

  // Check Icon select
  const iconSelect = page.locator('select[name="icon_type"]');
  const hasIconSelect = await iconSelect.isVisible();
  console.log('Icon select dropdown visible:', hasIconSelect);
  if (hasIconSelect) {
    console.log('Icon options:', await iconSelect.locator('option').allInnerTexts());
  }

  // Check Result Variable badge
  const variableBadge = page.locator('[data-testid="badge-variable-output_variable"]');
  console.log('Result Variable (x) Variable badge visible:', await variableBadge.isVisible());

  // Check Asset buttons on non-asset fields
  const assetBtnButtons = await page.locator('[data-testid="bind-asset-btn-buttons"]').count();
  const assetBtnIcon = await page.locator('[data-testid="bind-asset-btn-icon_type"]').count();
  const assetBtnOutput = await page.locator('[data-testid="bind-asset-btn-output_variable"]').count();
  const assetBtnTimeout = await page.locator('[data-testid="bind-asset-btn-timeout_seconds"]').count();
  const assetBtnTitle = await page.locator('[data-testid="bind-asset-btn-title"]').count();
  console.log('Asset buttons on non-asset properties:', {
    buttons: assetBtnButtons,
    icon: assetBtnIcon,
    output_variable: assetBtnOutput,
    timeout_seconds: assetBtnTimeout,
    title: assetBtnTitle,
  });

  // Check On Error Section
  const onErrorSection = page.locator('[data-testid="universal-on-error-section"]');
  console.log('Universal On Error Section visible:', await onErrorSection.isVisible());

  // Capture final evidence screenshot
  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_80_typed_properties_and_on_error_verified.png');
  await page.screenshot({ path: screenshotPath });
  console.log('Saved final screenshot:', screenshotPath);

  await browser.close();
}

testPropertiesInspector().catch(console.error);
