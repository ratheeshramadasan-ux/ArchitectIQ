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

  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  // Check what is displayed in explorer panel
  const explorerItems = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid]')).map(el => ({
      testid: el.getAttribute('data-testid'),
      text: el.innerText.slice(0, 30)
    })).filter(x => x.testid.includes('tab') || x.testid.includes('artifact') || x.text.includes('Hello'));
  });
  console.log('Explorer items before click:', JSON.stringify(explorerItems, null, 2));

  // Click on "Hello Message-Flow" artifact
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' });
  console.log('Art locator count:', await artLocator.count());
  if (await artLocator.count() > 0) {
    await artLocator.first().click();
    await page.waitForTimeout(2000);
  }

  // Check tabs now
  const tabsAfter = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid*="tab-"], [role="tab"]')).map(el => ({
      tag: el.tagName,
      testid: el.getAttribute('data-testid'),
      text: el.innerText.slice(0, 30)
    }));
  });
  console.log('Tabs after click:', JSON.stringify(tabsAfter, null, 2));

  // Check active artifact and variables in React or DOM
  const canvasNodes = await page.locator('.react-flow__node').count();
  console.log('Canvas nodes count:', canvasNodes);

  await browser.close();
})();
