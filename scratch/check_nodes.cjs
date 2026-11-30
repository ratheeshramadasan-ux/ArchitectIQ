const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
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
  const scopeInfo = await page.evaluate(() => {
    const scopes = Array.from(document.querySelectorAll('[data-composite-container="true"]'));
    return scopes.map(s => ({
      id: s.getAttribute('data-node-id'),
      parentId: s.closest('.react-flow__node')?.getAttribute('data-id'),
      rect: s.getBoundingClientRect()
    }));
  });
  console.log('Scopes on canvas:', JSON.stringify(scopeInfo, null, 2));

  const allNodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(el => ({
      id: el.getAttribute('data-id'),
      rect: el.getBoundingClientRect(),
      text: el.innerText.split('\n')[0]
    }));
  });
  console.log('All nodes on canvas:', JSON.stringify(allNodes, null, 2));

  await browser.close();
})();
