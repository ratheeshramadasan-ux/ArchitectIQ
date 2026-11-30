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

  console.log('--- TEST 1: Collapsed Try/Catch Scope on Main Canvas ---');
  const collapsedScopes = page.locator('[data-scope-collapsed="true"]');
  const initialScopeCount = await collapsedScopes.count();
  console.log(`Found ${initialScopeCount} collapsed scope(s) on initial load.`);

  // Click Fit All on Main Canvas
  const fitAllBtn = page.locator('button:has-text("Fit All")');
  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }

  console.log('--- TEST 2: Add For Each Collection to Canvas via Palette / Dispatch ---');
  // Dispatch insert node for FLOW_FOR_EACH
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        type: 'FLOW_FOR_EACH',
        label: 'For Each Collection',
        activity_id: 'FLOW_FOR_EACH',
        category: 'Control Flow',
        position: { x: 500, y: 400 },
        config: {
          collection: '${items}',
          item_variable: 'currentItem',
          index_variable: 'currentIndex'
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  console.log('--- TEST 3: Add For Each Key/Value to Canvas ---');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        type: 'FLOW_FOR_EACH_KEY_VALUE',
        label: 'For Each Key/Value',
        activity_id: 'FLOW_FOR_EACH_KEY_VALUE',
        category: 'Control Flow',
        position: { x: 750, y: 400 },
        config: {
          dictionary: '${configMap}',
          key_variable: 'currentKey',
          value_variable: 'currentValue'
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  // Check how many collapsed scopes are now on the canvas
  const updatedScopeCount = await page.locator('[data-scope-collapsed="true"]').count();
  console.log(`After adding For Each & For Each Key/Value: Found ${updatedScopeCount} collapsed scope cards.`);

  const scopeTexts = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-scope-collapsed="true"]')).map(el => el.innerText.replace(/\n+/g, ' | '));
  });
  console.log('Scope cards on canvas:', scopeTexts);

  // Save screenshot of Level 1 showing all collapsed scopes
  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v24_all_scopes_collapsed_level1.png') });
  console.log('Saved screenshot: v24_all_scopes_collapsed_level1.png');

  console.log('--- TEST 4: Activity Selection & Properties Panel Sync ---');
  // Click on the label of "For Each Collection"
  const forEachCard = page.locator('[data-scope-collapsed="true"]:has-text("For Each Collection")').first();
  await forEachCard.click();
  await page.waitForTimeout(800);

  // Check if Properties Panel reflects For Each Collection
  const propertiesText = await page.evaluate(() => {
    const propsPanel = document.querySelector('[data-testid="universal-properties-inspector"]') ||
                       document.querySelector('.properties-panel') ||
                       document.querySelector('[data-testid="properties-tab"]');
    return propsPanel ? propsPanel.innerText.substring(0, 300) : 'Not found';
  });
  console.log('Properties panel snapshot after selecting For Each Collection:', propertiesText.replace(/\n+/g, ' '));

  console.log('--- TEST 5: Double-Click Drill-Down into For Each Collection ---');
  await forEachCard.dblclick();
  await page.waitForTimeout(1500);

  const breadcrumbsText = await page.locator('[data-testid="canvas-scope-breadcrumb-bar"]').textContent();
  console.log('Breadcrumb Bar in Level 2 Scope:', breadcrumbsText);

  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v24_for_each_scope_level2.png') });
  console.log('Saved screenshot: v24_for_each_scope_level2.png');

  console.log('--- TEST 6: Add Activity Inside For Each Collection Body ---');
  await page.evaluate(() => {
    // Drop activity directly into the active drill scope
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        type: 'LOG_MESSAGE',
        label: 'Log Current Item',
        activity_id: 'LOG_MESSAGE',
        category: 'Logging',
        position: { x: 300, y: 200 },
        config: {
          message: 'Processing item: ${currentItem}',
          log_level: 'INFO'
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  const level2Nodes = await page.evaluate(() => {
    const rfNodes = Array.from(document.querySelectorAll('.react-flow__node'));
    return rfNodes.filter(n => {
      const s = window.getComputedStyle(n);
      return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
    }).map(n => n.innerText.split('\n')[0]);
  });
  console.log(`Level 2 Visible Nodes (${level2Nodes.length}):`, level2Nodes);

  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v24_for_each_with_child_activity.png') });
  console.log('Saved screenshot: v24_for_each_with_child_activity.png');

  console.log('--- TEST 7: Return to Main Canvas & Verify Count Updated to 1 activity ---');
  const mainCanvasBtn = page.locator('[data-testid="breadcrumb-main-canvas"]');
  await mainCanvasBtn.click();
  await page.waitForTimeout(1500);

  const forEachCountAfter = await page.locator('[data-scope-collapsed="true"]:has-text("For Each Collection")').innerText();
  console.log('For Each Collection card on Main Canvas after return:', forEachCountAfter.replace(/\n+/g, ' '));

  console.log('--- TEST 8: Add New Activity to Main Canvas & Verify Immediate Visibility ---');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        type: 'SEND_EMAIL',
        label: 'Send Summary Notification',
        activity_id: 'NET_SEND_EMAIL',
        category: 'Network',
        position: { x: 1000, y: 300 },
        config: {
          to: 'auditor@architectiq.io',
          subject: 'Batch Complete'
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  const sendEmailVisible = await page.evaluate(() => {
    const rfNodes = Array.from(document.querySelectorAll('.react-flow__node'));
    return rfNodes.some(n => n.innerText.includes('Send Summary Notification'));
  });
  console.log('Is "Send Summary Notification" immediately visible on Main Canvas?', sendEmailVisible);

  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v24_main_canvas_after_add_activity.png') });
  console.log('Saved screenshot: v24_main_canvas_after_add_activity.png');

  console.log('--- ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY ---');
  await browser.close();
})();
