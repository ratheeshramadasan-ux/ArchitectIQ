const { chromium } = require('@playwright/test');

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080/?studio=flow...');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // 1. Expand Control Flow palette or search Decision
  const paletteItem = page.locator('div[draggable="true"]:has-text("Decision (If/Else)")').first();
  const switchItem = page.locator('div[draggable="true"]:has-text("Switch")').first();

  console.log('Palette Decision visible:', await paletteItem.isVisible().catch(() => false));
  console.log('Palette Switch visible:', await switchItem.isVisible().catch(() => false));

  // If not visible, let's search palette
  const searchInput = page.locator('input[placeholder*="Search activities"]').first();
  if (await searchInput.isVisible()) {
    await searchInput.fill('Decision');
    await page.waitForTimeout(500);
    console.log('After searching Decision, palette visible:', await paletteItem.isVisible().catch(() => false));
  }

  // Drag and drop Decision onto canvas
  const canvas = page.locator('.react-flow__pane').first();
  const canvasBox = await canvas.boundingBox();

  if (canvasBox && (await paletteItem.isVisible())) {
    const pBox = await paletteItem.boundingBox();
    if (pBox) {
      await page.mouse.move(pBox.x + pBox.width / 2, pBox.y + pBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(canvasBox.x + 400, canvasBox.y + 250, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(1000);
      console.log('Dropped Decision onto canvas.');
    }
  }

  // Clear search and find Switch
  if (await searchInput.isVisible()) {
    await searchInput.fill('Switch');
    await page.waitForTimeout(500);
    console.log('After searching Switch, palette visible:', await switchItem.isVisible().catch(() => false));
  }

  if (canvasBox && (await switchItem.isVisible())) {
    const sBox = await switchItem.boundingBox();
    if (sBox) {
      await page.mouse.move(sBox.x + sBox.width / 2, sBox.y + sBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(canvasBox.x + 650, canvasBox.y + 250, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(1000);
      console.log('Dropped Switch onto canvas.');
    }
  }

  await page.screenshot({ path: 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/decision_switch_canvas_dropped.png' });

  // Click Decision node
  const decNode = page.locator('.react-flow__node:has-text("Decision")').first();
  if (await decNode.isVisible()) {
    await decNode.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/decision_inspector_route_preview.png' });
    console.log('Captured Decision inspector.');
  }

  // Click Switch node
  const swNode = page.locator('.react-flow__node:has-text("Switch")').first();
  if (await swNode.isVisible()) {
    await swNode.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/switch_inspector_cases_preview.png' });
    console.log('Captured Switch inspector.');
  }

  await browser.close();
  console.log('Done!');
}

main().catch(console.error);
