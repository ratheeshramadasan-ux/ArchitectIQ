const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  console.log('1. Loading Flow Studio canvas...');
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

  // 1. Gather all activity nodes (excluding root)
  const nodeIdsToWrap = await page.evaluate(() => {
    const rfNodes = Array.from(document.querySelectorAll('.react-flow__node'));
    return rfNodes
      .map(el => el.getAttribute('data-id'))
      .filter(id => id && !id.includes('root') && !id.includes('scope_') && !id.includes('1795812710442'));
  });
  console.log(`Wrapping ${nodeIdsToWrap.length} activities into Try / Catch Scope:`, nodeIdsToWrap);

  // 2. Wrap selected nodes in Try/Catch Scope
  await page.evaluate((ids) => {
    window.dispatchEvent(
      new CustomEvent('architectiq:wrap_selection', {
        detail: {
          containerType: 'TRY_CATCH_SCOPE',
          nodeIds: ids,
        },
      })
    );
  }, nodeIdsToWrap);
  await page.waitForTimeout(1500);

  // 3. Verify no SYNC badges exist
  const syncBadgesCount = await page.evaluate(() => {
    const badges = Array.from(document.querySelectorAll('[data-testid^="connector-badge-"]'));
    return badges.filter(b => b.textContent && b.textContent.trim() === 'SYNC').length;
  });
  console.log('Colliding SYNC badges count (expected 0):', syncBadgesCount);

  // 4. Measure geometric containment of child nodes inside the new scope
  const containmentReport = await page.evaluate((ids) => {
    const scopeEl = document.querySelector('[data-composite-container="true"]');
    if (!scopeEl) return { error: 'Scope container element not found' };
    const sBox = scopeEl.getBoundingClientRect();

    const results = ids.map(id => {
      const el = document.querySelector(`[data-id="${id}"]`);
      if (!el) return { id, missing: true };
      const b = el.getBoundingClientRect();
      const leftInside = b.left >= sBox.left - 2;
      const rightInside = b.right <= sBox.right + 2;
      const topInside = b.top >= sBox.top - 2;
      const bottomInside = b.bottom <= sBox.bottom + 2;
      return {
        id,
        leftMargin: Math.round(b.left - sBox.left),
        rightMargin: Math.round(sBox.right - b.right),
        topMargin: Math.round(b.top - sBox.top),
        bottomMargin: Math.round(sBox.bottom - b.bottom),
        isCompletelyInside: leftInside && rightInside && topInside && bottomInside,
      };
    });

    return {
      scopeBox: { x: Math.round(sBox.x), y: Math.round(sBox.y), width: Math.round(sBox.width), height: Math.round(sBox.height) },
      results,
      allInside: results.every(r => r.isCompletelyInside),
    };
  }, nodeIdsToWrap);

  console.log('Scope Container Box:', containmentReport.scopeBox);
  console.log('All nodes completely inside scope:', containmentReport.allInside);
  if (!containmentReport.allInside) {
    console.log('Out-of-bounds nodes:', containmentReport.results.filter(r => !r.isCompletelyInside));
  }

  // Screenshot 1: Wrapped flow cleanly inside Try/Catch Scope
  const shot1 = path.join(artifactDir, 'v18_wrapped_flow_inside_scope.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Saved screenshot 1 to:', shot1);

  // 5. Test Fit Preset Button
  console.log('5. Testing Fit Preset button...');
  const fitBtn = page.locator('[data-testid$="-fit"]').first();
  if (await fitBtn.isVisible()) {
    await fitBtn.click({ force: true });
    await page.waitForTimeout(1000);
    const shotFit = path.join(artifactDir, 'v18_after_fit_button.png');
    await page.screenshot({ path: shotFit, fullPage: false });
    console.log('Saved Fit preset screenshot to:', shotFit);
  }

  // 6. Test Double-Click / Drill In Scope
  console.log('6. Testing Drill into Scope...');
  const drillBtn = page.locator('[data-testid^="btn-drill-scope-"]').first();
  if (await drillBtn.isVisible()) {
    await drillBtn.click({ force: true });
    await page.waitForTimeout(1000);
    const shotDrill = path.join(artifactDir, 'v18_after_drill_in.png');
    await page.screenshot({ path: shotDrill, fullPage: false });
    console.log('Saved Drill In screenshot to:', shotDrill);
  }

  // 7. Test Return to Main Canvas / Esc
  console.log('7. Testing Return to Main Canvas...');
  const mainCanvasBtn = page.locator('[data-testid="breadcrumb-main-canvas"]');
  if (await mainCanvasBtn.isVisible()) {
    await mainCanvasBtn.click({ force: true });
    await page.waitForTimeout(1000);
    const shotMain = path.join(artifactDir, 'v18_after_return_to_main_canvas.png');
    await page.screenshot({ path: shotMain, fullPage: false });
    console.log('Saved Return to Main Canvas screenshot to:', shotMain);
  }

  await browser.close();
  console.log('VERIFICATION COMPLETE.');
})();
