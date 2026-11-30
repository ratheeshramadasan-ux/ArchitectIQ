const { chromium } = require('playwright');

async function check() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  console.log('After login URL:', page.url());

  // Click on Payments & Fund Transfers folder in tree or Hello Message
  const citiFolder = page.locator('text=Payments & Fund Transfers').first();
  console.log('Payments & Fund Transfers visible:', await citiFolder.isVisible());
  if (await citiFolder.isVisible()) {
    await citiFolder.click();
    await page.waitForTimeout(1000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  console.log('Open project button visible:', await openProjBtn.isVisible());
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  console.log('After Open Project URL:', page.url());
  await page.screenshot({ path: 'screenshots/debug_open_project.png' });

  // What is visible on page?
  const text = await page.locator('body').innerText();
  console.log('Body text sample:\n', text.slice(0, 400));

  await browser.close();
}

check();
