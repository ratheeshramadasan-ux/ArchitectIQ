const path = require('path');
const { chromium } = require(path.resolve('apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(1500);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1000);

  const nodes = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.react-flow__node')).map((n) => ({
      id: n.getAttribute('data-id'),
      className: n.className,
      innerText: n.innerText.split('\n').slice(0, 3).join(' | '),
      rect: {
        x: Math.round(n.getBoundingClientRect().x),
        y: Math.round(n.getBoundingClientRect().y),
        width: Math.round(n.getBoundingClientRect().width),
        height: Math.round(n.getBoundingClientRect().height),
      },
    }))
  );

  console.log('Nodes count:', nodes.length);
  console.log(JSON.stringify(nodes, null, 2));

  await browser.close();
})();
