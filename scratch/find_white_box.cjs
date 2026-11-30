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

  await page.waitForSelector('.react-flow__node');

  // Let's find EVERY element in the DOM near x: 200-800, y: 150-500
  const elements = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('*'));
    const matched = [];
    for (const el of all) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (
        rect.width >= 120 && rect.width <= 650 &&
        rect.height >= 60 && rect.height <= 450 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        parseFloat(style.opacity || '1') > 0.05
      ) {
        matched.push({
          tag: el.tagName,
          className: String(el.className || ''),
          id: el.id,
          testId: el.getAttribute('data-testid'),
          rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
          bg: style.backgroundColor,
          border: style.border,
          boxShadow: style.boxShadow,
          borderRadius: style.borderRadius,
          text: (el.innerText || el.textContent || '').slice(0, 40).replace(/\s+/g, ' ')
        });
      }
    }
    return matched;
  });

  console.log('Matched candidate boxes count:', elements.length);
  elements.forEach(e => console.log(JSON.stringify(e)));

  await browser.close();
})();
