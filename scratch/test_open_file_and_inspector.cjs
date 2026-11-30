const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function testFlow() {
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
    await page.waitForTimeout(2500);
  }

  // Click on "Hello Message-Flow" file in Project Overview
  console.log('Clicking on Hello Message-Flow file in ProjectFilesOverview...');
  const fileItem = page.locator('text=Hello Message-Flow').first();
  if (await fileItem.isVisible()) {
    await fileItem.click();
    await page.waitForTimeout(2500);
  }

  console.log('Tabs now:', await page.locator('[role="tab"], [data-testid^="tab-"]').allInnerTexts());

  // Wait for ReactFlow canvas
  await page.waitForSelector('.react-flow__node');
  const nodes = page.locator('.react-flow__node');
  console.log('Nodes count on canvas:', await nodes.count());
  for (let i = 0; i < await nodes.count(); i++) {
    console.log(`Node ${i}:`, await nodes.nth(i).innerText());
  }

  // Click Message Box node
  const msgBox = page.locator('.react-flow__node:has-text("Message Box")').first();
  console.log('Clicking Message Box node...');
  await msgBox.click();
  await page.waitForTimeout(1500);

  // Check Properties Inspector
  const inspector = page.locator('[data-testid="universal-properties-inspector"]');
  console.log('Inspector visible:', await inspector.isVisible());

  // Check Buttons select
  const buttonsSelect = page.locator('select[name="buttons"]');
  console.log('Buttons select visible:', await buttonsSelect.isVisible());
  if (await buttonsSelect.isVisible()) {
    console.log('Buttons select options:', await buttonsSelect.locator('option').allInnerTexts());
  }

  // Check Icon select
  const iconSelect = page.locator('select[name="icon_type"]');
  console.log('Icon select visible:', await iconSelect.isVisible());
  if (await iconSelect.isVisible()) {
    console.log('Icon select options:', await iconSelect.locator('option').allInnerTexts());
  }

  // Check Result Variable
  const variableBadge = page.locator('[data-testid="badge-variable-output_variable"]');
  console.log('Variable badge visible:', await variableBadge.isVisible());

  // Check Asset buttons on non-asset fields
  const assetBtnButtons = await page.locator('[data-testid="bind-asset-btn-buttons"]').count();
  const assetBtnIcon = await page.locator('[data-testid="bind-asset-btn-icon_type"]').count();
  const assetBtnOutput = await page.locator('[data-testid="bind-asset-btn-output_variable"]').count();
  const assetBtnTimeout = await page.locator('[data-testid="bind-asset-btn-timeout_seconds"]').count();
  const assetBtnTitle = await page.locator('[data-testid="bind-asset-btn-title"]').count();
  console.log('Non-asset fields Asset button count:', {
    buttons: assetBtnButtons,
    icon: assetBtnIcon,
    output_variable: assetBtnOutput,
    timeout_seconds: assetBtnTimeout,
    title: assetBtnTitle,
  });

  // Check On Error Section
  const onErrorSection = page.locator('[data-testid="universal-on-error-section"]');
  console.log('Universal On Error Section visible:', await onErrorSection.isVisible());

  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_79_typed_properties_inspector_final.png');
  await page.screenshot({ path: screenshotPath });
  console.log('Saved screenshot:', screenshotPath);

  await browser.close();
}

testFlow().catch(console.error);
