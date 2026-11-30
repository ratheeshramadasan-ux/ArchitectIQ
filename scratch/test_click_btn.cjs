const { chromium } = require('playwright');
const path = require('path');

async function testClickBtn() {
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

  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  const inspectorBtn = page.locator('button:has-text("Inspector (Ctrl+I)")').first();
  console.log('Clicking inspector button...');
  await inspectorBtn.click();
  await page.waitForTimeout(1500);

  const isDockOpen = await page.locator('[data-testid="universal-properties-inspector-dock"]').isVisible();
  console.log('Dock visible after clicking Inspector button:', isDockOpen);

  // Click on Message Box node
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    console.log('Clicking Message Box node...');
    await msgBoxNode.click();
    await page.waitForTimeout(1500);
  }

  // Check elements inside inspector
  console.log('select[name="buttons"] count:', await page.locator('select[name="buttons"]').count());
  console.log('select[name="icon_type"] count:', await page.locator('select[name="icon_type"]').count());
  console.log('[data-testid="badge-variable-output_variable"] count:', await page.locator('[data-testid="badge-variable-output_variable"]').count());
  console.log('[data-testid="universal-on-error-section"] count:', await page.locator('[data-testid="universal-on-error-section"]').count());

  const p = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots\\aiq_v44_81_inspector_open_verified.png';
  await page.screenshot({ path: p });
  console.log('Saved screenshot:', p);

  await browser.close();
}

testClickBtn().catch(console.error);
