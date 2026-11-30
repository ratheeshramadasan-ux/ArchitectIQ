const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Web Studio & Authenticating...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Click "Flow Studio" in sidebar
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open "Hello Message" project
  const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  const screenshotDir = path.join('C:', 'Users', 'rathe', '.gemini', 'antigravity', 'brain', 'fee3c858-7716-42cf-ab56-df9f2c752c7f', 'screenshots');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  console.log('2. Inserting Start node from Triggers & Events...');
  const startItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
  if (await startItem.isVisible()) {
    await startItem.click();
    await page.waitForTimeout(600);
  }

  // Insert Decision node from Control Flow
  const decisionItem = page.locator('[data-testid="palette-item-FLOW_DECISION"]').first();
  if (await decisionItem.isVisible()) {
    await decisionItem.click();
    await page.waitForTimeout(600);
  }

  // Verify Triggers & Events category has the active pill
  const triggersActivePill = page.locator('[data-testid="category-active-pill-Triggers & Events"]').first();
  const isTriggersActive = await triggersActivePill.isVisible();
  console.log('Triggers & Events has active pill:', isTriggersActive);
  if (isTriggersActive) {
    console.log('Triggers active pill text:', await triggersActivePill.textContent());
  }

  // Verify Control Flow category has active pill
  const controlActivePill = page.locator('[data-testid="category-active-pill-Control Flow"]').first();
  const isControlActive = await controlActivePill.isVisible();
  console.log('Control Flow has active pill:', isControlActive);
  if (isControlActive) {
    console.log('Control Flow active pill text:', await controlActivePill.textContent());
  }

  // Capture Screenshot of Highlighted Activity Panel Categories
  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_43_activity_panel_category_highlighted.png') });
  console.log('Captured aiq_v44_43_activity_panel_category_highlighted.png');

  // Collapse and expand a category to demonstrate visual responsiveness
  const dataTableCat = page.locator('[data-testid="palette-category-DataTable Management"]').first();
  if (await dataTableCat.isVisible()) {
    await dataTableCat.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_44_palette_categories_scrolled_and_distinct.png') });
  console.log('Captured aiq_v44_44_palette_categories_scrolled_and_distinct.png');

  await browser.close();
  console.log('Category highlighting verification complete!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
