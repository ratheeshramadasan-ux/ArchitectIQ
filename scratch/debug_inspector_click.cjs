const { chromium } = require('playwright');

async function check() {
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
    await page.waitForTimeout(2500);
  }

  console.log('Open tabs:', await page.locator('[role="tab"], .editor-tab, [data-testid^="tab-"]').allInnerTexts());

  // Click on the Message Box node
  const nodes = page.locator('.react-flow__node');
  console.log('Nodes count:', await nodes.count());
  for (let i = 0; i < await nodes.count(); i++) {
    console.log(`Node ${i}:`, await nodes.nth(i).innerText());
  }

  // Click node 1 (Message Box)
  await nodes.nth(1).click();
  await page.waitForTimeout(1000);

  // Check right dock / properties inspector
  const rightDock = page.locator('[data-testid="universal-properties-inspector"], [data-testid="universal-right-dock"]');
  console.log('Right dock visible:', await rightDock.isVisible());
  if (await rightDock.isVisible()) {
    console.log('Right dock text:', await rightDock.innerText());
  }

  await browser.close();
}

check().catch(console.error);
