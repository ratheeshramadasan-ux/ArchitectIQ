const path = require('path');
const { chromium } = require(path.resolve('apps/web-studio/node_modules/playwright'));

const ARTIFACT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441');

(async () => {
  console.log('Starting specialized properties capture...');
  const browser = await chromium.launch({ headless: true });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 950 } })).newPage();

  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(1500);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1000);

  const paletteSearch = page.locator('input[placeholder*="Search activities"]');

  // 1. Search and click For N = Start to End
  await paletteSearch.fill('For N');
  await page.waitForTimeout(500);
  const numForItem = page.locator('[data-testid="palette-item-FLOW_FOR_LOOP_NUMERIC"]').first();
  if (await numForItem.count() > 0) {
    console.log('Clicking For N = Start to End in palette...');
    await numForItem.click();
    await page.waitForTimeout(1000);

    const forNode = page.locator('.react-flow__node:has-text("For N = Start")').first();
    if (await forNode.count() > 0) {
      await forNode.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_10_numeric_for_properties.png') });
      console.log('Captured v5_scope_10_numeric_for_properties.png');
    }
  }

  // 2. Search and click For Each Collection
  await paletteSearch.fill('For Each Collection');
  await page.waitForTimeout(500);
  const forEachItem = page.locator('[data-testid="palette-item-FLOW_FOR_EACH"]').first();
  if (await forEachItem.count() > 0) {
    console.log('Clicking For Each Collection in palette...');
    await forEachItem.click();
    await page.waitForTimeout(1000);

    const forEachNode = page.locator('.react-flow__node:has-text("For Each Collection")').first();
    if (await forEachNode.count() > 0) {
      await forEachNode.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_11_for_each_collection_properties.png') });
      console.log('Captured v5_scope_11_for_each_collection_properties.png');
    }
  }

  // 3. Search and click While
  await paletteSearch.fill('FLOW_WHILE');
  await page.waitForTimeout(300);
  if (await page.locator('[data-testid="palette-item-FLOW_WHILE"]').count() === 0) {
    await paletteSearch.fill('While');
    await page.waitForTimeout(500);
  }
  const whileItem = page.locator('[data-testid="palette-item-FLOW_WHILE"]').first();
  if (await whileItem.count() > 0) {
    console.log('Clicking While in palette...');
    await whileItem.click();
    await page.waitForTimeout(1000);

    const whileNode = page.locator('.react-flow__node:has-text("While")').first();
    if (await whileNode.count() > 0) {
      await whileNode.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'v5_scope_12_while_properties.png') });
      console.log('Captured v5_scope_12_while_properties.png');
    }
  }

  await browser.close();
  console.log('Specialized properties verification finished successfully.');
})();
