const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(1500);
  }

  const openProjBtn = page.locator('[data-testid^="project-row-"] button:has-text("Open Project"), button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1200);
  }

  const flowFileCard = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCard.isVisible()) {
    await flowFileCard.click();
    await page.waitForTimeout(1500);
  }

  console.log('Nodes on canvas:');
  const nodes = await page.locator('.react-flow__node').all();
  for (const n of nodes) {
    console.log('Node text:', (await n.textContent()).replace(/\s+/g, ' ').trim());
  }

  const mbNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await mbNode.isVisible()) {
    console.log('Clicking Message Box node...');
    await mbNode.click();
    await page.waitForTimeout(1000);
  }

  console.log('Buttons inside inspector:');
  const buttons = await page.locator('[data-testid="universal-properties-inspector"] button').all();
  for (const b of buttons) {
    const tid = await b.getAttribute('data-testid');
    const txt = await b.textContent();
    console.log(`Btn: tid="${tid}" txt="${txt.trim()}"`);
  }

  await page.screenshot({ path: 'screenshots/debug_inspector_buttons.png' });
  await browser.close();
})();
