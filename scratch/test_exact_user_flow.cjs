const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\Documents\\Projects\\ArchitectIQ';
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

  // Position Try / Catch Scope right around the flow activities and move the 8 target activities into it
  const result = await page.evaluate(() => {
    // 1. Move container to x: 1000, y: 50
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

    // Select the target nodes
    targetActivityIds.forEach((id) => {
      const el = document.querySelector(`[data-id="${id}"]`);
      if (el) el.classList.add('selected');
    });

    // Dispatch drop/move into scope
    window.dispatchEvent(
      new CustomEvent('architectiq:drop_into_scope', {
        detail: {
          containerId: containerId,
          region: 'TRY',
          activityIds: targetActivityIds,
        },
      })
    );

    return { containerId, targetActivityIds };
  });

  await page.waitForTimeout(1500);

  // Check positions of container and all 8 activities
  const check = await page.evaluate(() => {
    const container = document.querySelector('[data-composite-container="true"]');
    if (!container) return { error: 'No container found' };
    const cRect = container.getBoundingClientRect();

    const targetActivityIds = [
      'node-1795395950957',
      'node-1795493922750',
      'node-1795497016285',
      'node-1795658676259',
      'node-1795812998186',
      'node-1795813187048',
      'node-1795813248841',
      'node-1795467836585',
    ];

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

  // Pan canvas to center on Try / Catch Scope
  const canvasEl = page.locator('.react-flow__pane').first();
  const cBox = await canvasEl.boundingBox();
  if (cBox) {
    await page.mouse.move(cBox.x + 800, cBox.y + 400);
    await page.mouse.down();
    await page.mouse.move(cBox.x + 400, cBox.y + 400, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(500);
  }

  const shot = path.join(outArtifactDir, 'v14_exact_flow_zoomed_and_fitted_inside_try_catch.png');
  await page.screenshot({ path: shot, fullPage: false });
  console.log('Screenshot saved to:', shot);

  await browser.close();
})();
