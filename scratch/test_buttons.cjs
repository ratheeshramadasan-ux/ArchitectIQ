const { chromium } = require('playwright');

async function testButtons() {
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

  const btns = await page.locator('button:has-text("Inspector")').all();
  console.log('Buttons with text "Inspector":', btns.length);
  for (let i = 0; i < btns.length; i++) {
    console.log(`Btn ${i}:`, await btns[i].innerText(), 'title:', await btns[i].getAttribute('title'), 'visible:', await btns[i].isVisible());
  }

  // Let's press 'Control+i' on the keyboard!
  console.log('Pressing Control+i...');
  await page.keyboard.press('Control+i');
  await page.waitForTimeout(1000);

  const isDockOpen = await page.locator('[data-testid="universal-properties-inspector-dock"]').isVisible();
  console.log('Dock visible after Control+i:', isDockOpen);

  if (isDockOpen) {
    console.log('Dock HTML excerpt:', (await page.locator('[data-testid="universal-properties-inspector-dock"]').innerHTML()).slice(0, 300));
  }

  await browser.close();
}

testButtons().catch(console.error);
