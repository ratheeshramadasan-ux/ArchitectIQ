const { chromium } = require('playwright');

async function debug() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080');
  
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('Page URL after login:', page.url());
  await page.screenshot({ path: 'screenshots/debug_landing.png' });

  // Open Hello Message project
  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  console.log('Open project button visible:', await openProjBtn.isVisible());
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  console.log('Page URL after open project:', page.url());
  await page.screenshot({ path: 'screenshots/debug_after_open_proj.png' });

  const textContent = await page.locator('body').innerText();
  console.log('Body text sample:\n', textContent.slice(0, 500));

  await browser.close();
}

debug();
