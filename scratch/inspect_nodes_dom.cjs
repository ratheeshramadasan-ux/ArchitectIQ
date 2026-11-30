const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/@playwright/test'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1750, height: 950 } });
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);
  const email = await page.$('input[type="email"]');
  if (email) {
    await email.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button[type="submit"], button:has-text("Sign in")');
    await page.waitForTimeout(2500);
  }
  const openBtn = await page.$('button:has-text("Open Project")');
  if (openBtn) {
    await openBtn.click();
    await page.waitForTimeout(2500);
  }
  await page.waitForSelector('.react-flow');

  const fitAllBtn = await page.$('button:has-text("Fit All")');
  if (fitAllBtn) {
    await fitAllBtn.click();
    await page.waitForTimeout(800);
  }

  const nodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(el => {
      const rect = el.getBoundingClientRect();
      return {
        id: el.getAttribute('data-id'),
        text: el.innerText.slice(0, 30).replace(/\n/g, ' '),
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
      };
    });
  });
  console.log('Nodes in DOM after initial load:', JSON.stringify(nodes, null, 2));

  const flowNodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      id: n.getAttribute('data-id'),
      style: n.getAttribute('style')
    }));
  });
  console.log('Flow nodes styles:', flowNodes);

  const nodesAfterInsert = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(el => {
      const rect = el.getBoundingClientRect();
      return {
        id: el.getAttribute('data-id'),
        text: el.innerText.slice(0, 30).replace(/\n/g, ' '),
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
      };
    });
  });
  console.log('Nodes in DOM after insert:', JSON.stringify(nodesAfterInsert, null, 2));

  await browser.close();
})();
