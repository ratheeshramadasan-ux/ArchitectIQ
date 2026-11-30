const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');

async function debugPalette() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }

  // Find all palette items
  const items = await page.$$eval('[data-testid*="palette-item-"]', (els) =>
    els.map((e) => ({
      testid: e.getAttribute('data-testid'),
      text: e.innerText,
    }))
  );
  console.log(`Found ${items.length} palette items.`);
  const httpItems = items.filter((i) => i.testid.includes('HTTP') || i.text.includes('HTTP'));
  console.log('HTTP items:', httpItems);

  // Click the exact INT_HTTP_REQUEST item
  const httpEl = await page.$('[data-testid="palette-item-INT_HTTP_REQUEST"]');
  if (httpEl) {
    console.log('Clicking INT_HTTP_REQUEST item...');
    await httpEl.click();
    await page.waitForTimeout(1500);

    // Check inspector
    const inspector = await page.$('[data-testid="universal-properties-inspector"]');
    if (inspector) {
      console.log('Inspector text after click:\n', (await inspector.innerText()).slice(0, 500));
      const inputs = await inspector.$$eval('input, select, textarea', (els) =>
        els.map((e) => ({
          name: e.getAttribute('name'),
          testid: e.getAttribute('data-testid'),
          value: e.value,
        }))
      );
      console.log('Inspector inputs after click:', inputs);
    }
  }

  await browser.close();
}

debugPalette();
