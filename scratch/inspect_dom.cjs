const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  // Authenticate
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Navigate to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open Hello Message project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node');
  
  const nodesData = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(el => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      return {
        id: el.getAttribute('data-id'),
        className: el.className,
        rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
        bg: style.backgroundColor,
        border: style.border,
        boxShadow: style.boxShadow,
        text: el.innerText.trim().replace(/\s+/g, ' '),
        tag: el.tagName,
        outerHTML: el.outerHTML.slice(0, 300)
      };
    });
  });

  console.log('Detected nodes count:', nodesData.length);
  nodesData.forEach((n, idx) => {
    console.log(`[${idx}] ID: "${n.id}" | rect: ${JSON.stringify(n.rect)} | text: "${n.text}" | class: "${n.className}"`);
  });

  await page.screenshot({ path: 'scratch/live_nodes_debug.png' });
  await browser.close();
})();
