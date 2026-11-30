const { chromium } = require('playwright');
const path = require('path');

async function debugScreen() {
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
    console.log('Button text:', await openProjBtn.innerText());
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  const p = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots\\debug_after_open_proj.png';
  await page.screenshot({ path: p });
  console.log('Screenshot saved to:', p);

  // Check what tabs exist
  const tabs = await page.locator('.editor-tab, [data-testid^="tab-"], .universal-designer-tab').allInnerTexts();
  console.log('Tabs:', tabs);

  // Check canvas nodes
  const nodes = await page.locator('.react-flow__node').count();
  console.log('ReactFlow nodes count:', nodes);

  await browser.close();
}

debugScreen().catch(console.error);
