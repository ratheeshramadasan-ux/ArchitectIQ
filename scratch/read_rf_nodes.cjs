const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  const details = await page.evaluate(() => {
    // Check all elements in DOM with their data attributes and classes
    const nodes = Array.from(document.querySelectorAll('.react-flow__node'));
    return nodes.map(n => ({
      id: n.getAttribute('data-id'),
      className: n.className,
      text: n.innerText.split('\n')[0].trim(),
      style: n.getAttribute('style'),
      rect: n.getBoundingClientRect(),
    }));
  });

  console.log('All nodes in React Flow:', JSON.stringify(details, null, 2));

  await browser.close();
})();
