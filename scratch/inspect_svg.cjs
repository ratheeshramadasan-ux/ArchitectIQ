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
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow__node');

  const svgInfo = await page.evaluate(() => {
    const svgs = Array.from(document.querySelectorAll('svg')).filter(s => {
      const r = s.getBoundingClientRect();
      return Math.round(r.width) === 240 && Math.round(r.height) === 120;
    });
    return svgs.map(s => ({
      outerHTML: s.outerHTML.slice(0, 500),
      parentClass: s.parentElement ? s.parentElement.className : '',
      parentTag: s.parentElement ? s.parentElement.tagName : '',
      parentHTML: s.parentElement ? s.parentElement.outerHTML.slice(0, 500) : ''
    }));
  });

  console.log('Matching SVGs count:', svgInfo.length);
  svgInfo.forEach(s => console.log(JSON.stringify(s, null, 2)));

  await browser.close();
})();
