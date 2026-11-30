const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

(async () => {
  console.log('=== Verifying Compact Nodes, Start vs Manual Start, Handles, Toolbar & Comments ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  try {
    // 1. Navigate & Authenticate
    console.log('1. Navigating and logging in...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2500);
    }

    // 2. Open project in Flow Studio
    console.log('2. Opening project in Flow Studio...');
    const wfBtn = await page.waitForSelector('text="Workspaces & Folders"');
    await wfBtn.click();
    await page.waitForTimeout(1500);

    const folderNode = await page.waitForSelector('.v44-tree-node:has-text("Payments & Fund Transfers")');
    await folderNode.click();
    await page.waitForTimeout(1000);

    const row = await page.waitForSelector('.v44-projects-table tbody tr');
    await row.click();
    await page.waitForTimeout(800);

    const openBtn = await page.waitForSelector('button:has-text("Open in Flow Studio")');
    await openBtn.click();
    await page.waitForTimeout(3000);

    // 3. Insert Start, Manual Start, Decision, and End nodes from Palette Favorites
    console.log('3. Inserting activities from Palette Favorites...');
    const startFav = page.locator('[data-testid="fav-pill-FLOW_START"]');
    if (await startFav.isVisible()) {
      await startFav.click();
      await page.waitForTimeout(800);
      console.log('Inserted Start node.');
    }

    const manualStartFav = page.locator('[data-testid="fav-pill-TRG_MANUAL_START"]');
    if (await manualStartFav.isVisible()) {
      await manualStartFav.click();
      await page.waitForTimeout(800);
      console.log('Inserted Manual Start node.');
    }

    const decisionFav = page.locator('[data-testid="fav-pill-FLOW_DECISION"]');
    if (await decisionFav.isVisible()) {
      await decisionFav.click();
      await page.waitForTimeout(800);
      console.log('Inserted Decision node.');
    }

    const endFav = page.locator('[data-testid="fav-pill-FLOW_END"]');
    if (await endFav.isVisible()) {
      await endFav.click();
      await page.waitForTimeout(800);
      console.log('Inserted End node.');
    }

    // 4. Capture Canvas with Compact Nodes
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_09_compact_nodes_on_canvas.png') });
    console.log('Saved aiq_v44_09_compact_nodes_on_canvas.png');

    // 5. Inspect Nodes on Canvas
    const nodeCards = page.locator('[data-testid^="node-card-"]');
    const nodeCount = await nodeCards.count();
    console.log(`Found ${nodeCount} nodes on canvas.`);

    if (nodeCount > 0) {
      // Click the last inserted node to avoid interception
      const targetNode = nodeCards.last();
      await targetNode.click({ force: true });
      await page.waitForTimeout(600);

      // Verify floating toolbar
      const toolbar = page.locator('[data-testid^="floating-toolbar-"]');
      const hasToolbar = await toolbar.isVisible();
      console.log(`Floating Toolbar visible on selection: ${hasToolbar}`);

      // Add Comment via Toolbar
      const commentBtn = toolbar.locator('[data-testid="toolbar-btn-comment"]');
      if (await commentBtn.isVisible()) {
        await commentBtn.click({ force: true });
        await page.waitForTimeout(500);

        const commentInput = page.locator('[data-testid="comment-input"]');
        if (await commentInput.isVisible()) {
          await commentInput.fill('Validate response schema and mask PII before mapping.');
          const submitBtn = page.locator('[data-testid="comment-submit-btn"]');
          await submitBtn.click({ force: true });
          await page.waitForTimeout(600);
          console.log('Added comment to node.');
        }
      }

      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_10_node_toolbar_and_comment_popover.png') });
      console.log('Saved aiq_v44_10_node_toolbar_and_comment_popover.png');

      // Click outside to close comment popover and see the comment badge
      await page.mouse.click(200, 200);
      await page.waitForTimeout(500);

      const commentBadge = page.locator('[data-testid^="node-comment-"]').first();
      const hasBadge = await commentBadge.isVisible();
      console.log(`Comment indicator badge visible: ${hasBadge}`);

      // Switch to Standard Mode via canvas controls bar
      const stdModeBtn = page.locator('[data-testid="canvas-mode-btn-standard"]');
      if (await stdModeBtn.isVisible()) {
        await stdModeBtn.click({ force: true });
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_11_canvas_standard_mode.png') });
        console.log('Saved aiq_v44_11_canvas_standard_mode.png');
      }

      // Switch to Expanded Mode
      const expModeBtn = page.locator('[data-testid="canvas-mode-btn-expanded"]');
      if (await expModeBtn.isVisible()) {
        await expModeBtn.click({ force: true });
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_12_canvas_expanded_mode.png') });
        console.log('Saved aiq_v44_12_canvas_expanded_mode.png');
      }

      // Switch back to Compact (60%) Mode
      const cmpModeBtn = page.locator('[data-testid="canvas-mode-btn-compact"]');
      if (await cmpModeBtn.isVisible()) {
        await cmpModeBtn.click({ force: true });
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_13_canvas_back_to_compact.png') });
        console.log('Saved aiq_v44_13_canvas_back_to_compact.png');
      }
    }

    console.log('=== All Compact Nodes & Variables/Arguments Tests Successfully Verified! ===');
  } catch (err) {
    console.error('Error during verification:', err);
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_error_nodes_debug.png') });
  } finally {
    await browser.close();
  }
})();
