const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  const page = await context.newPage();

  console.log('Navigating to Flow Studio...');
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

  // Dissolve or extract any existing containers to get clean canvas nodes
  await page.evaluate(() => {
    const existingContainers = document.querySelectorAll('[data-composite-container="true"]');
    existingContainers.forEach((el) => {
      const id = el.getAttribute('data-node-id');
      if (id) {
        window.dispatchEvent(
          new CustomEvent('architectiq:ungroup_container', {
            detail: { containerId: id },
          })
        );
      }
    });
  });
  await page.waitForTimeout(1000);

  // Get all nodes on canvas
  const nodes = await page.evaluate(() => {
    const rfNodes = Array.from(document.querySelectorAll('.react-flow__node:not([data-composite-container="true"])'));
    return rfNodes.map((el) => ({
      id: el.getAttribute('data-id'),
      text: el.innerText.split('\n')[0].trim(),
      rect: el.getBoundingClientRect(),
    }));
  });
  console.log('Found nodes on canvas:', nodes.map(n => n.text));

  // Find the subflow activities to wrap into Try/Catch Scope (Set Variable, Folder Exists, Decision, Write Text File, etc.)
  const targetNodes = nodes.filter((n) =>
    n.text.includes('Set Variable') ||
    n.text.includes('Folder') ||
    n.text.includes('Decision') ||
    n.text.includes('Write') ||
    n.text.includes('Read') ||
    n.text.includes('Delete')
  );
  const targetIds = targetNodes.map((n) => n.id);
  console.log(`Wrapping ${targetIds.length} activities into Try / Catch Scope:`, targetNodes.map(n => n.text));

  // Dispatch wrap selection to put the activities into Try / Catch Scope
  await page.evaluate((ids) => {
    window.dispatchEvent(
      new CustomEvent('architectiq:wrap_selection', {
        detail: { containerType: 'TRY_CATCH_SCOPE', nodeIds: ids },
      })
    );
  }, targetIds);
  await page.waitForTimeout(1500);

  // Check bounding boxes of container vs child nodes
  const layoutCheck = await page.evaluate((ids) => {
    const container = document.querySelector('[data-composite-container="true"]');
    if (!container) return { error: 'No container found' };
    const cRect = container.getBoundingClientRect();

    const childRects = ids.map((id) => {
      const el = document.querySelector(`[data-id="${id}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const isInside =
        r.left >= cRect.left - 2 &&
        r.right <= cRect.right + 2 &&
        r.top >= cRect.top - 2 &&
        r.bottom <= cRect.bottom + 2;
      return {
        id,
        text: el.innerText.split('\n')[0].trim(),
        rect: { x: r.x, y: r.y, w: r.width, h: r.height },
        isInside,
        overflowX: r.right > cRect.right ? r.right - cRect.right : r.left < cRect.left ? cRect.left - r.left : 0,
        overflowY: r.bottom > cRect.bottom ? r.bottom - cRect.bottom : r.top < cRect.top ? cRect.top - r.top : 0,
      };
    }).filter(Boolean);

    return {
      containerRect: { x: cRect.x, y: cRect.y, w: cRect.width, h: cRect.height },
      allInside: childRects.every((c) => c.isInside),
      childRects,
    };
  }, targetIds);

  console.log('Layout Verification:');
  console.log('Container Rect:', layoutCheck.containerRect);
  console.log('All activities inside scope:', layoutCheck.allInside);
  if (!layoutCheck.allInside) {
    console.log('Overflowing nodes:', layoutCheck.childRects.filter(c => !c.isInside));
  } else {
    console.log('SUCCESS: Every single node is 100% inside Try / Catch Scope boundaries!');
  }

  // Take screenshot of the fitted and zoomed flow inside Try / Catch Scope
  const shot1 = path.join(artifactDir, 'v13_flow_zoomed_and_fitted_inside_try_catch.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Saved screenshot 1 to:', shot1);

  // Test the 'Fit' button on the scope header
  const btnFit = page.locator('[data-testid$="-fit"]').first();
  if (await btnFit.isVisible()) {
    console.log('Clicking Fit button on scope header...');
    await btnFit.click({ force: true });
    await page.waitForTimeout(1000);
    const shotFit = path.join(artifactDir, 'v13_after_fit_button_clicked.png');
    await page.screenshot({ path: shotFit, fullPage: false });
    console.log('Saved screenshot of Fit button to:', shotFit);
  }

  // Test resizing to 'L' and verifying flow stays inside
  const btnL = page.locator('[data-testid$="-l"]').first();
  if (await btnL.isVisible()) {
    console.log('Clicking L preset button...');
    await btnL.click({ force: true });
    await page.waitForTimeout(1000);
    const shotL = path.join(artifactDir, 'v13_after_l_preset_clicked.png');
    await page.screenshot({ path: shotL, fullPage: false });
    console.log('Saved screenshot of L preset to:', shotL);
  }

  await browser.close();
  console.log('Done!');
})();
