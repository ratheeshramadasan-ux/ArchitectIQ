const { chromium } = require('./apps/web-studio/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  }
  await page.waitForTimeout(1000);
  await page.locator('button:has-text("Flow Studio")').click();
  await page.waitForTimeout(1500);
  await page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first().click();
  await page.waitForTimeout(2000);

  const flowData = await page.evaluate(() => {
    // Get React Flow nodes and edges from DOM or react instance
    const reactFlowEl = document.querySelector('.react-flow');
    const nodes = Array.from(document.querySelectorAll('.react-flow__node')).map(el => {
      const label = el.querySelector('.node-title, .react-flow__node-default, div[style*="font-weight"]')?.textContent || el.textContent;
      return {
        id: el.getAttribute('data-id'),
        text: label.slice(0, 50).replace(/\s+/g, ' ').trim()
      };
    });
    return { nodes };
  });

  console.log('Nodes in Canvas:');
  console.log(JSON.stringify(flowData, null, 2));

  await browser.close();
})();
