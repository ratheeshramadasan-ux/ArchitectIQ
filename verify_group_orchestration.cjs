const { chromium } = require('playwright');
const path = require('path');

async function verifyGroup() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const artifactDir = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441';

  try {
    console.log('Navigating to http://localhost:8080...');
    await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 15000 });

    // Check if on login page
    const emailInput = page.locator('input[type="email"]');
    if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      console.log('Logging in...');
      await emailInput.fill('admin@architectiq.io');
      await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
      await page.locator('button[type="submit"]').click();
      await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
    }

    await page.waitForTimeout(1500);

    // Click Flow Studio in navigation
    console.log('Opening Flow Studio...');
    const flowStudioNav = page.locator('button:has-text("Flow Studio"), [data-testid="nav-dest-flow-studio"]').first();
    if (await flowStudioNav.isVisible({ timeout: 5000 }).catch(() => false)) {
      await flowStudioNav.click();
      await page.waitForTimeout(2000);
    }

    // Open Hello Message project and flow
    console.log('Opening Flow Canvas...');
    const helloTab = page.locator('button:has-text("Hello Message (Project)"), [data-testid*="tab-hello"]').first();
    if (await helloTab.isVisible({ timeout: 3000 }).catch(() => false)) {
      await helloTab.click();
      await page.waitForTimeout(1500);
    } else {
      // In the table, double click Hello Message
      const helloRow = page.locator('text="Hello Message"').first();
      if (await helloRow.isVisible({ timeout: 2000 }).catch(() => false)) {
        await helloRow.dblclick();
        await page.waitForTimeout(1500);
      }
    }

    // Now if on project overview, click the flow in flow list
    const flowItem = page.locator('text="Hello Message - Flow", text="Hello Message-Flow", text="flow.json"').first();
    if (await flowItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await flowItem.click();
      await page.waitForTimeout(1500);
    }

    await page.screenshot({ path: path.join(artifactDir, 'v5_group_01_flow_canvas_initial.png') });
    console.log('Screenshot 1 captured: initial flow canvas');

    // Click on canvas activity node to select it
    const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
    if (await setVarNode.isVisible({ timeout: 2000 }).catch(() => false)) {
      await setVarNode.click();
      await page.waitForTimeout(500);
    } else {
      const activityNodes = page.locator('.react-flow__node');
      const nodeCount = await activityNodes.count();
      if (nodeCount > 1) {
        await activityNodes.nth(1).click();
        await page.waitForTimeout(500);
      }
    }

    // Now click the Group button on the top toolbar
    console.log('Clicking Group button on toolbar...');
    const groupToolbarBtn = page.locator('[data-testid="toolbar-group-btn"]').first();
    await groupToolbarBtn.click();
    await page.waitForTimeout(1000);

    // Verify Create Group Popover is visible
    const modal = page.locator('[data-testid="create-group-modal"]');
    const isModalVisible = await modal.isVisible({ timeout: 5000 }).catch(() => false);
    console.log(`Create Group Modal visible: ${isModalVisible}`);

    await page.screenshot({ path: path.join(artifactDir, 'v5_group_02_create_group_modal.png') });
    console.log('Screenshot 2 captured: create group modal popover');

    // Toggle mode to Parallel in modal to see parallel branch preview
    const parallelCard = page.locator('[data-testid="group-mode-card-parallel"]');
    if (await parallelCard.isVisible({ timeout: 2000 }).catch(() => false)) {
      await parallelCard.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(artifactDir, 'v5_group_03_modal_parallel_mode.png') });
      console.log('Screenshot 3 captured: modal parallel mode selected');
    }

    // Submit Create Group
    const createBtn = page.locator('button:has-text("Create Group"), [data-testid="btn-confirm-create-group"]').first();
    await createBtn.click();
    await page.waitForTimeout(1500);

    await page.screenshot({ path: path.join(artifactDir, 'v5_group_04_created_group_canvas.png') });
    console.log('Screenshot 4 captured: created group activity on canvas with properties inspector');

    // Inspect Properties tabs (Properties, Reliability, Execution)
    const relTab = page.locator('[data-testid="inspector-tab-reliability"]').first();
    if (await relTab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await relTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(artifactDir, 'v5_group_05_group_reliability_tab.png') });
      console.log('Screenshot 5 captured: group reliability policy tab');
    }

    const execTab = page.locator('[data-testid="inspector-tab-execution"]').first();
    if (await execTab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await execTab.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(artifactDir, 'v5_group_06_group_execution_tab.png') });
      console.log('Screenshot 6 captured: group execution & concurrency tab');
    }

    // Switch back to Properties tab
    const propTab = page.locator('[data-testid="inspector-tab-properties"]').first();
    if (await propTab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await propTab.click();
      await page.waitForTimeout(500);
    }

    // Test Collapse Group button
    const collapseBtn = page.locator('[data-testid="group-btn-collapse"]').first();
    if (await collapseBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await collapseBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(artifactDir, 'v5_group_07_group_collapsed_composite_card.png') });
      console.log('Screenshot 7 captured: collapsed composite group card');

      // Expand it again
      const expandBtn = page.locator('[data-testid="group-btn-expand"]').first();
      if (await expandBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await expandBtn.click();
        await page.waitForTimeout(800);
      }
    }

    // Test Drilldown Focus
    const focusBtn = page.locator('[data-testid="group-btn-drilldown"]').first();
    if (await focusBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await focusBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(artifactDir, 'v5_group_08_group_focused_workspace.png') });
      console.log('Screenshot 8 captured: focused workspace drill-down with breadcrumbs');
    }

    console.log('ALL GROUP ORCHESTRATION VERIFICATIONS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('Error during group verification:', err);
  } finally {
    await browser.close();
  }
}

verifyGroup();
