const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(1500);
  }
  const btns = await page.locator('button:has-text("Flow Studio")').all();
  console.log('Flow Studio buttons found:', btns.length);
  for (let i = 0; i < btns.length; i++) {
    console.log(`Btn ${i}:`, await btns[i].innerText());
  }
  if (btns.length > 0) {
    await btns[0].click();
    await page.waitForTimeout(1500);
    console.log('After click URL:', page.url());
    const designerShell = page.locator('[data-testid="universal-designer-shell"]');
    console.log('Is Universal Designer Shell present:', await designerShell.isVisible());
    if (await designerShell.isVisible()) {
      console.log('Designer shell visible!');
    }
  }
  await browser.close();
})();
