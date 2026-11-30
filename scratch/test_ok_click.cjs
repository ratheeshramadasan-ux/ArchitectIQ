const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', (err) => console.log('PAGE_ERROR:', err.message, err.stack));

  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  await page.waitForSelector('.react-flow__node', { timeout: 15000 });

  console.log('=== Clicking Toolbar Run Button ===');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.click();

  console.log('=== Waiting for Modal ===');
  await page.waitForSelector('[data-testid="messagebox-modal-backdrop"]', { timeout: 5000 });
  console.log('Modal is visible!');

  const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
  console.log('OK Button count:', await okBtn.count());
  console.log('OK Button text:', await okBtn.innerText());

  console.log('=== Clicking OK Button ===');
  await okBtn.click();

  console.log('=== Waiting 2s for post-OK execution ===');
  await page.waitForTimeout(2000);

  // Check modal visibility
  console.log('Modal count after click:', await page.locator('[data-testid="messagebox-modal-backdrop"]').count());

  // Check logs text in DOM
  const logsInDom = await page.$$eval('[data-testid="dock-tab-logs"], div', (divs) => {
    return divs.filter(d => d.innerText && d.innerText.includes('[INFO]')).map(d => d.innerText.slice(0, 300));
  });
  console.log('Logs found in DOM count:', logsInDom.length);
  if (logsInDom.length > 0) {
    console.log('First log container text:\n', logsInDom[0]);
  }

  await browser.close();
})();
