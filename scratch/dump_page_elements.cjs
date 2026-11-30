const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  const moreElements = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid], button, h1, h2, h3, h4'))
      .map(b => ({
        tag: b.tagName,
        text: (b.innerText || '').trim().slice(0, 50),
        testid: b.getAttribute('data-testid') || '',
      }))
      .filter(x => x.testid.includes('tab') || x.testid.includes('explorer') || x.testid.includes('canvas') || x.testid.includes('project') || x.text.includes('Hello') || x.text.includes('Open'));
  });
  console.log('Filtered elements:', JSON.stringify(moreElements, null, 2));

  await browser.close();
})();
