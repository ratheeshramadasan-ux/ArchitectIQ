const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Listen to network requests & responses for /designer/artifacts
  page.on('request', (req) => {
    if (req.url().includes('/designer/artifacts')) {
      console.log(`[REQ] ${req.method()} ${req.url()}`);
      if (req.method() === 'POST' || req.method() === 'PATCH') {
        try {
          console.log('[REQ BODY]', JSON.stringify(req.postDataJSON(), null, 2));
        } catch {
          console.log('[REQ BODY RAW]', req.postData());
        }
      }
    }
  });

  page.on('response', async (res) => {
    if (res.url().includes('/designer/artifacts')) {
      console.log(`[RES] ${res.status()} ${res.url()}`);
      try {
        const json = await res.json();
        console.log('[RES BODY]', JSON.stringify(json, null, 2));
      } catch (e) {
        console.log('[RES BODY ERROR]', e.message);
      }
    }
  });

  console.log('Navigating to http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  // Open Project
  const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project...');
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  // Check what nodes exist
  let nodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      id: n.getAttribute('data-id'),
      text: n.innerText
    }));
  });
  console.log('Initial canvas nodes:', nodes);

  // Insert Start node from palette
  const startItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
  if (await startItem.isVisible()) {
    console.log('Clicking palette item FLOW_START...');
    await startItem.click();
    await page.waitForTimeout(800);
  }

  // Check canvas nodes after insert
  nodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      id: n.getAttribute('data-id'),
      text: n.innerText
    }));
  });
  console.log('Canvas nodes after inserting Start:', nodes);

  // Click Save Draft button
  const saveBtn = page.locator('button[title*="Save Draft"], button:has-text("Save")').first();
  if (await saveBtn.isVisible()) {
    console.log('Clicking Save Draft button...');
    await saveBtn.click();
    await page.waitForTimeout(2000);
  }

  // Check localStorage and active tab state
  const debugState = await page.evaluate(() => {
    return {
      localStorageKeys: Object.keys(localStorage),
      currentArtifact: window.__aiq_current_artifact,
      tabs: window.__aiq_tabs
    };
  });
  console.log('Debug state after save:', debugState);

  await browser.close();
})().catch(console.error);
