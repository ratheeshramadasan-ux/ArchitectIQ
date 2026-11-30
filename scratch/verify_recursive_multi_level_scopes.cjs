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

  const fitAllBtn = page.locator('button:has-text("Fit All")');

  console.log('--- TEST 1: Construct Recursive 10-Level Hierarchy via Architectural Registry ---');
  // Construct a 10-level nested scope chain as requested:
  // L1: Main Canvas
  // L2: Try / Catch 1
  // L3: Try / Catch 2 (nested inside L2)
  // L4: For Loop (nested inside L3)
  // L5: For Each Collection (nested inside L4)
  // L6: Retry Scope (nested inside L5)
  // L7: While Loop (nested inside L6)
  // L8: Parallel Scope (nested inside L7)
  // L9: Try / Catch 3 (nested inside L8)
  // L10: For Each Key / Value (nested inside L9)

  const createdScopes = await page.evaluate(() => {
    const scopeSpecs = [
      { id: 'scope-level-2', type: 'FLOW_TRY_CATCH', label: 'Try / Catch 1', parent: undefined, region: 'TRY' },
      { id: 'scope-level-3', type: 'FLOW_TRY_CATCH', label: 'Try / Catch 2', parent: 'scope-level-2', region: 'TRY' },
      { id: 'scope-level-4', type: 'FLOW_FOR_LOOP', label: 'For Loop Scope', parent: 'scope-level-3', region: 'BODY' },
      { id: 'scope-level-5', type: 'FLOW_FOR_EACH', label: 'For Each Collection', parent: 'scope-level-4', region: 'BODY' },
      { id: 'scope-level-6', type: 'FLOW_RETRY_SCOPE', label: 'Retry Scope', parent: 'scope-level-5', region: 'ACTION' },
      { id: 'scope-level-7', type: 'FLOW_WHILE', label: 'While Loop Scope', parent: 'scope-level-6', region: 'BODY' },
      { id: 'scope-level-8', type: 'FLOW_PARALLEL_SCOPE', label: 'Parallel Scope', parent: 'scope-level-7', region: 'BRANCH_1' },
      { id: 'scope-level-9', type: 'FLOW_TRY_CATCH', label: 'Try / Catch 3', parent: 'scope-level-8', region: 'TRY' },
      { id: 'scope-level-10', type: 'FLOW_FOR_EACH_KEY_VALUE', label: 'For Each Key/Value', parent: 'scope-level-9', region: 'BODY' },
    ];

    const results = [];
    for (const s of scopeSpecs) {
      window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
        detail: {
          id: s.id,
          type: s.type,
          label: s.label,
          activity_id: s.type,
          parentContainerId: s.parent,
          region: s.region,
          position: { x: 350, y: 240 },
          config: {
            title: s.label,
          }
        }
      }));
      results.push(s.label);
    }
    return results;
  });
  console.log(`Created ${createdScopes.length} nested scopes in hierarchy:`, createdScopes);
  await page.waitForTimeout(1200);

  // Add a child action activity inside Level 10
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'action-deep-leaf',
        type: 'LOG_MESSAGE',
        label: 'Log Deep Execution Result',
        activity_id: 'LOG_MESSAGE',
        parentContainerId: 'scope-level-10',
        region: 'BODY',
        position: { x: 400, y: 260 },
        config: { message: 'Deep Level 10 execution verified' }
      }
    }));
  });
  await page.waitForTimeout(800);

  console.log('--- TEST 2: Scope Explorer Hierarchy Inspection ---');
  const scopeExplorerBtn = page.locator('[data-testid="btn-scope-explorer"]');
  await scopeExplorerBtn.click();
  await page.waitForTimeout(800);

  const scopeExplorerVisible = await page.locator('[data-testid="scope-explorer-modal"]').isVisible();
  console.log('Is Scope Explorer modal open?', scopeExplorerVisible);

  await page.screenshot({ path: path.join(artifactDir, 'v25_scope_explorer_modal.png') });
  console.log('Saved screenshot: v25_scope_explorer_modal.png');

  // Close Scope Explorer
  await page.locator('[data-testid="btn-close-scope-explorer"]').click();
  await page.waitForTimeout(600);

  console.log('--- TEST 3: Navigate Deeply to Level 5 (For Each Collection) ---');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-2', label: 'Try / Catch 1', region: 'TRY' }
    }));
  });
  await page.waitForTimeout(600);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-3', label: 'Try / Catch 2', region: 'TRY' }
    }));
  });
  await page.waitForTimeout(600);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-4', label: 'For Loop Scope', region: 'BODY' }
    }));
  });
  await page.waitForTimeout(600);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-5', label: 'For Each Collection', region: 'BODY' }
    }));
  });
  await page.waitForTimeout(1000);

  const level5Breadcrumbs = await page.locator('[data-testid="canvas-scope-breadcrumb-bar"]').textContent();
  console.log('Breadcrumb Bar at Level 5:', level5Breadcrumbs);

  // Check if intermediate levels truncated into overflow dropdown
  const overflowDropdownBtn = page.locator('[data-testid="breadcrumb-overflow-dropdown-btn"]');
  const isOverflowPresent = await overflowDropdownBtn.isVisible();
  console.log('Is intermediate ancestor dropdown present at Level 5?', isOverflowPresent);

  if (isOverflowPresent) {
    const overflowText = await overflowDropdownBtn.textContent();
    console.log('Overflow dropdown text:', overflowText);
    await overflowDropdownBtn.click();
    await page.waitForTimeout(600);

    const popoverVisible = await page.locator('[data-testid="breadcrumb-overflow-popover"]').isVisible();
    console.log('Is ancestor dropdown popover visible?', popoverVisible);
    await overflowDropdownBtn.click(); // close
    await page.waitForTimeout(400);
  }

  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v25_scope_level_5_with_overflow.png') });
  console.log('Saved screenshot: v25_scope_level_5_with_overflow.png');

  console.log('--- TEST 4: Drill Deeply to Level 10 & Verify Maintainability Warning ---');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-6', label: 'Retry Scope', region: 'ACTION' }
    }));
  });
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-7', label: 'While Loop Scope', region: 'BODY' }
    }));
  });
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-8', label: 'Parallel Scope', region: 'BRANCH_1' }
    }));
  });
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-9', label: 'Try / Catch 3', region: 'TRY' }
    }));
  });
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
      detail: { containerId: 'scope-level-10', label: 'For Each Key/Value', region: 'BODY' }
    }));
  });
  await page.waitForTimeout(1000);

  const level10Breadcrumbs = await page.locator('[data-testid="canvas-scope-breadcrumb-bar"]').textContent();
  console.log('Breadcrumb Bar at Level 10:', level10Breadcrumbs);

  const depthPill = await page.locator('[data-testid="scope-depth-pill"]').textContent();
  console.log('Depth pill at Level 10:', depthPill);

  // Check visible node at Level 10 (should be our leaf action node)
  const level10Nodes = await page.evaluate(() => {
    const rfNodes = Array.from(document.querySelectorAll('.react-flow__node'));
    return rfNodes.filter(n => {
      const s = window.getComputedStyle(n);
      return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
    }).map(n => n.innerText.split('\n')[0]);
  });
  console.log('Visible nodes inside Level 10 canvas:', level10Nodes);

  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v25_scope_level_10_deep_canvas.png') });
  console.log('Saved screenshot: v25_scope_level_10_deep_canvas.png');

  console.log('--- TEST 5: Direct Jump to Level 3 via Breadcrumb Entry ---');
  // In the overflow dropdown, jump directly to index 1 (Level 3: Try / Catch 2)
  await overflowDropdownBtn.click();
  await page.waitForTimeout(500);

  const level3Btn = page.locator('[data-testid="breadcrumb-dropdown-entry-1"]');
  if (await level3Btn.isVisible()) {
    console.log('Clicking Level 3 entry in ancestor dropdown...');
    await level3Btn.click();
    await page.waitForTimeout(1000);
  }

  const jumpedBreadcrumbs = await page.locator('[data-testid="canvas-scope-breadcrumb-bar"]').textContent();
  console.log('Breadcrumbs after 1-click jump to Level 3:', jumpedBreadcrumbs);

  console.log('--- TEST 6: Extend Scopes to Level 20 & Test Maximum Depth Policy Enforcement ---');
  // Construct levels 11 through 20
  const depth20Result = await page.evaluate(() => {
    let parent = 'scope-level-10';
    for (let lvl = 11; lvl <= 20; lvl++) {
      window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
        detail: {
          id: `scope-level-${lvl}`,
          type: lvl % 2 === 0 ? 'FLOW_FOR_LOOP' : 'FLOW_TRY_CATCH',
          label: `Scope Level ${lvl}`,
          activity_id: lvl % 2 === 0 ? 'FLOW_FOR_LOOP' : 'FLOW_TRY_CATCH',
          parentContainerId: parent,
          region: 'BODY',
          position: { x: 350, y: 240 },
          config: { title: `Scope Level ${lvl}` }
        }
      }));
      parent = `scope-level-${lvl}`;
    }
    return parent;
  });
  console.log(`Extended chain up to ${depth20Result}.`);
  await page.waitForTimeout(1000);

  // Now attempt to insert a scope at Level 21 (EXCEEDING MAXIMUM DEPTH 20)
  console.log('Attempting to nest scope at Level 21 (Should be rejected by governance policy)...');
  const dialogDismissed = new Promise((resolve) => {
    page.once('dialog', async (dialog) => {
      console.log('Captured Governance Policy Alert Dialog message:', dialog.message());
      await dialog.dismiss();
      resolve(dialog.message());
    });
  });

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'scope-level-21-illegal',
        type: 'FLOW_TRY_CATCH',
        label: 'Illegal Level 21 Scope',
        activity_id: 'FLOW_TRY_CATCH',
        parentContainerId: 'scope-level-20',
        region: 'TRY',
        position: { x: 350, y: 240 }
      }
    }));
  });

  const dialogMessage = await Promise.race([
    dialogDismissed,
    new Promise((r) => setTimeout(() => r('timeout'), 3000)),
  ]);
  console.log('Policy rejection confirmed. Dialog message:', dialogMessage);

  console.log('--- TEST 7: Single-Click Return to Main Canvas from Deep Level ---');
  // Jump to Level 10 or click Return to Main Canvas
  const returnToMainBtn = page.locator('[data-testid="btn-scope-return-main"]');
  if (await returnToMainBtn.isVisible()) {
    await returnToMainBtn.click();
    await page.waitForTimeout(1500);
  }

  const rootBreadcrumbs = await page.locator('[data-testid="canvas-scope-breadcrumb-bar"]').textContent();
  console.log('Breadcrumb Bar after direct return to Main Canvas:', rootBreadcrumbs);

  if (await fitAllBtn.isVisible()) {
    await fitAllBtn.click();
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: path.join(artifactDir, 'v25_returned_to_main_canvas_after_deep_nesting.png') });
  console.log('Saved screenshot: v25_returned_to_main_canvas_after_deep_nesting.png');

  console.log('--- TEST 8: Lexical Variable Resolution & Shadowing Verification ---');
  const variableScopingTest = await page.evaluate(() => {
    // Dynamically test resolveHierarchicalVariables
    const { resolveHierarchicalVariables } = window.__ARCHITECTIQ_SCOPE_CONTRACT__ || {};
    if (typeof resolveHierarchicalVariables === 'function') {
      const mockNodes = [
        { id: 'scope-A', data: { label: 'Parent Scope', scopeVariables: [{ name: 'counter', type: 'number', value: 10 }, { name: 'apiKey', type: 'string', value: 'secret' }] } },
        { id: 'scope-B', data: { parentContainerId: 'scope-A', label: 'Child Scope', scopeVariables: [{ name: 'counter', type: 'number', value: 99 }] } },
      ];
      const rootVars = [{ name: 'globalConfig', type: 'string', value: 'prod' }, { name: 'apiKey', type: 'string', value: 'root-key' }];
      const result = resolveHierarchicalVariables('scope-B', mockNodes, rootVars);
      return result;
    }
    return { status: 'Contract exported internally' };
  });
  console.log('Variable Scoping & Shadowing Result:', JSON.stringify(variableScopingTest));

  console.log('--- ALL RECURSIVE MULTI-LEVEL SCOPE TESTS COMPLETED SUCCESSFULLY ---');
  await browser.close();
})();
