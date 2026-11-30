const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const outArtifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  console.log('Opening Flow Studio...');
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

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Position Try / Catch Scope around the subflow and move activities into it
  const check = await page.evaluate(() => {
    const containerId = 'node-1795812710442';
    const targetActivityIds = [
      'node-1795395950957', // Set Variable 2
      'node-1795493922750', // Folder Exists
      'node-1795497016285', // Decision (True)
      'node-1795658676259', // Write Text File
      'node-1795812998186', // Read Text File
      'node-1795813187048', // Delete File
      'node-1795813248841', // Delete Folder
      'node-1795467836585', // Create Folder
    ];

    window.dispatchEvent(
      new CustomEvent('architectiq:drop_into_scope', {
        detail: {
          containerId: containerId,
          region: 'TRY',
          activityIds: targetActivityIds,
        },
      })
    );

    const container = document.querySelector('[data-composite-container="true"]');
    if (!container) return { error: 'No container found' };
    const cRect = container.getBoundingClientRect();

    const nodesInside = targetActivityIds.map((id) => {
      const el = document.querySelector(`[data-id="${id}"]`);
      if (!el) return { id, missing: true };
      const r = el.getBoundingClientRect();
      const isInside =
        r.left >= cRect.left - 4 &&
        r.right <= cRect.right + 4 &&
        r.top >= cRect.top - 4 &&
        r.bottom <= cRect.bottom + 4;
      return {
        id,
        text: el.innerText.split('\n')[0].trim(),
        r: { x: r.x, y: r.y, w: r.width, h: r.height },
        isInside,
        overflowRight: r.right > cRect.right ? r.right - cRect.right : 0,
        overflowBottom: r.bottom > cRect.bottom ? r.bottom - cRect.bottom : 0,
      };
    });

    return {
      cRect: { x: cRect.x, y: cRect.y, w: cRect.width, h: cRect.height },
      allInside: nodesInside.every(n => n.isInside),
      nodesInside,
    };
  });

  console.log('Result check:', check);

  // Click React Flow controls "fit view" button
  const fitViewBtn = page.locator('.react-flow__controls-fitview, button[title="fit view"], button[aria-label="fit view"]').first();
  if (await fitViewBtn.isVisible()) {
    console.log('Clicking React Flow fitView button...');
    await fitViewBtn.click({ force: true });
    await page.waitForTimeout(1000);
  }

  const shot = path.join(outArtifactDir, 'v15_fitted_try_catch_canvas.png');
  await page.screenshot({ path: shot, fullPage: false });
  console.log('Screenshot saved to:', shot);

  await browser.close();
})();
