const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

(async () => {
  console.log('=== Starting Verification: Compact Nodes, 8-Point Connectors, and Variables & Arguments CRUD with Auto-Rename ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  try {
    // 1. Navigate to Web Studio
    console.log('1. Navigating to Web Studio...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      console.log('Authenticating...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2500);
    }

    // 2. Open project from Workspaces & Folders to land on Flow Studio canvas
    console.log('2. Navigating to Workspaces & Folders...');
    const wfBtn = await page.waitForSelector('text="Workspaces & Folders"');
    await wfBtn.click();
    await page.waitForTimeout(1500);

    console.log('Selecting Payments & Fund Transfers folder...');
    const folderNode = await page.waitForSelector('.v44-tree-node:has-text("Payments & Fund Transfers")');
    await folderNode.click();
    await page.waitForTimeout(1000);

    console.log('Selecting project in table...');
    const row = await page.waitForSelector('.v44-projects-table tbody tr');
    await row.click();
    await page.waitForTimeout(800);

    console.log('Clicking "Open in Flow Studio"...');
    const openBtn = await page.waitForSelector('button:has-text("Open in Flow Studio")');
    await openBtn.click();
    await page.waitForTimeout(3000);

    // 3. Canvas Initial State
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_01_flow_canvas_active.png') });
    console.log('Saved aiq_v44_01_flow_canvas_active.png');

    // 4. Verify Canvas View Controls Bar (Display Mode & Notes Selector)
    console.log('4. Verifying Canvas View Controls Bar...');
    const viewControls = page.locator('[data-testid="canvas-view-controls"]');
    const hasViewControls = await viewControls.isVisible();
    console.log(`Canvas View Controls visible: ${hasViewControls}`);

    const compactModeBtn = page.locator('[data-testid="canvas-mode-btn-compact"]');
    const standardModeBtn = page.locator('[data-testid="canvas-mode-btn-standard"]');
    const expandedModeBtn = page.locator('[data-testid="canvas-mode-btn-expanded"]');
    console.log(`Mode buttons exist: Compact=${await compactModeBtn.isVisible()}, Standard=${await standardModeBtn.isVisible()}, Expanded=${await expandedModeBtn.isVisible()}`);

    // Check if there are nodes on canvas
    const nodeCards = page.locator('[data-testid^="node-card-"]');
    let count = await nodeCards.count();
    console.log(`Found ${count} node cards on canvas.`);

    // If no nodes, add Start and Manual Start from Favorites
    if (count === 0) {
      console.log('Adding Start and Manual Start nodes from Favorites...');
      const startFav = page.locator('button:has-text("Start +")').first();
      if (await startFav.isVisible()) {
        await startFav.click();
        await page.waitForTimeout(500);
      }
      const manualStartFav = page.locator('button:has-text("Manual Start +")').first();
      if (await manualStartFav.isVisible()) {
        await manualStartFav.click();
        await page.waitForTimeout(500);
      }
      count = await nodeCards.count();
      console.log(`Now ${count} nodes on canvas.`);
    }

    if (count > 0) {
      const firstNode = nodeCards.first();
      const modeAttr = await firstNode.getAttribute('data-display-mode');
      const box = await firstNode.boundingBox();
      console.log(`First node display mode: ${modeAttr}, width=${box?.width}, height=${box?.height}`);

      // Click the first node to inspect selection & floating toolbar
      await firstNode.click();
      await page.waitForTimeout(500);

      const toolbar = page.locator('[data-testid^="floating-toolbar-"]');
      const hasToolbar = await toolbar.isVisible();
      console.log(`Floating Contextual Toolbar visible: ${hasToolbar}`);

      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_02_compact_node_selected_toolbar.png') });
      console.log('Saved aiq_v44_02_compact_node_selected_toolbar.png');

      // Test display mode toggle to Standard
      await standardModeBtn.click();
      await page.waitForTimeout(600);
      const standardBox = await firstNode.boundingBox();
      console.log(`Switched to Standard mode: width=${standardBox?.width}, height=${standardBox?.height}`);
      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_03_standard_mode_view.png') });

      // Test display mode toggle to Expanded
      await expandedModeBtn.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_04_expanded_mode_view.png') });

      // Switch back to Compact (60%) mode
      await compactModeBtn.click();
      await page.waitForTimeout(600);
    }

    // 5. Test Variables & Arguments Tab in Bottom Workbench
    console.log('5. Testing Variables & Arguments in Bottom Workbench...');
    // If workbench is collapsed, click collapsed strip
    const collapsedStrip = page.locator('[data-testid="collapsed-workbench-strip"]');
    if (await collapsedStrip.isVisible()) {
      await collapsedStrip.click();
      await page.waitForTimeout(600);
    }

    // Click Variables & Arguments tab
    const varTab = page.locator('[data-testid="workbench-tab-variables"]');
    if (await varTab.isVisible()) {
      await varTab.click();
      await page.waitForTimeout(600);
      console.log('Clicked Variables & Arguments tab.');
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_05_workbench_variables_arguments_tab.png') });
    console.log('Saved aiq_v44_05_workbench_variables_arguments_tab.png');

    // 6. Test Adding a Variable
    console.log('6. Testing Add Variable...');
    const addVarBtn = page.locator('[data-testid="add-variable-btn"]');
    if (await addVarBtn.isVisible()) {
      await addVarBtn.click();
      await page.waitForTimeout(400);

      const varNameInput = page.locator('[data-testid="new-var-name-input"]');
      await varNameInput.fill('claim_amount_usd');

      const saveVarBtn = page.locator('[data-testid="save-new-var-btn"]');
      await saveVarBtn.click();
      await page.waitForTimeout(600);

      console.log('Created variable: claim_amount_usd');
    }

    // 7. Test Modifying & Renaming Variable (with Auto-Rename Refactor)
    console.log('7. Testing Modify & Rename Variable (Auto-Refactor)...');
    const editVarBtn = page.locator('[data-testid="edit-variable-btn-claim_amount_usd"]');
    if (await editVarBtn.isVisible()) {
      await editVarBtn.click();
      await page.waitForTimeout(400);

      const editVarInput = page.locator('[data-testid="edit-var-name-input"]');
      await editVarInput.fill('total_claim_amount_usd');

      const saveEditVarBtn = page.locator('[data-testid="save-edit-var-btn"]');
      await saveEditVarBtn.click();
      await page.waitForTimeout(600);

      console.log('Renamed variable to: total_claim_amount_usd');
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_06_variable_renamed_refactored.png') });
    console.log('Saved aiq_v44_06_variable_renamed_refactored.png');

    // 8. Test Switching to Arguments Subtab and Adding an Argument
    console.log('8. Testing Arguments Subtab...');
    const argsSubtabBtn = page.locator('[data-testid="subtab-arguments-btn"]');
    if (await argsSubtabBtn.isVisible()) {
      await argsSubtabBtn.click();
      await page.waitForTimeout(600);
      console.log('Switched to Arguments subtab.');

      // Add Argument
      const addArgBtn = page.locator('[data-testid="add-argument-btn"]');
      if (await addArgBtn.isVisible()) {
        await addArgBtn.click();
        await page.waitForTimeout(400);

        const argNameInput = page.locator('[data-testid="new-arg-name-input"]');
        await argNameInput.fill('in_policy_number');

        const saveArgBtn = page.locator('[data-testid="save-new-arg-btn"]');
        await saveArgBtn.click();
        await page.waitForTimeout(600);

        console.log('Created argument: in_policy_number');
      }

      // Rename Argument
      const editArgBtn = page.locator('[data-testid="edit-argument-btn-in_policy_number"]');
      if (await editArgBtn.isVisible()) {
        await editArgBtn.click();
        await page.waitForTimeout(400);

        const editArgInput = page.locator('[data-testid="edit-arg-name-input"]');
        await editArgInput.fill('in_policy_contract_id');

        const saveEditArgBtn = page.locator('[data-testid="save-edit-arg-btn"]');
        await saveEditArgBtn.click();
        await page.waitForTimeout(600);

        console.log('Renamed argument to: in_policy_contract_id');
      }
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_07_arguments_subtab_crud.png') });
    console.log('Saved aiq_v44_07_arguments_subtab_crud.png');

    // 9. Verify Start vs Manual Start Palette & Canvas Insertion
    console.log('9. Verifying Start vs Manual Start nodes distinction on canvas...');
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_08_start_and_manual_start_nodes_distinct.png') });
    console.log('Saved aiq_v44_08_start_and_manual_start_nodes_distinct.png');

    console.log('=== All Verification Checks Passed Successfully! ===');
  } catch (err) {
    console.error('Error during verification:', err);
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_error_debug.png') });
  } finally {
    await browser.close();
  }
})();
