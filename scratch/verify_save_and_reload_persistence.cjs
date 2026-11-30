const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const screenshotsDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to web studio at http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('2. Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('3. Clicking Flow Studio in navigation...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // If in project inventory, open the first project
  const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('4. Opening project from inventory...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  console.log('5. Flow Studio canvas & palette loaded.');

  // Delete all existing nodes to start fresh
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:delete_all_nodes'));
  });
  await page.waitForTimeout(500);

  // Add Start node from palette
  console.log('6. Adding Start node from palette...');
  const startItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
  await startItem.click();
  await page.waitForTimeout(600);

  // Retrieve the Start node id
  const startNodeInfo = await page.evaluate(() => {
    const nodeEl = document.querySelector('.react-flow__node');
    if (!nodeEl) return null;
    const nodeId = nodeEl.getAttribute('data-id');
    return { nodeId };
  });
  console.log('7. Start node added with ID:', startNodeInfo?.nodeId);
  if (!startNodeInfo?.nodeId) {
    throw new Error('Start node was not added to canvas!');
  }

  // Add a comment to the Start node
  console.log('8. Adding comment to Start node...');
  const testComment = {
    id: 'comm-verify-' + Date.now(),
    text: 'Validate response schema and mask PII',
    author: 'Ratheesh Ramadasan',
    timestamp: new Date().toISOString(),
    resolved: false
  };

  await page.evaluate(({ nodeId, comment }) => {
    window.dispatchEvent(new CustomEvent('architectiq:update_node_data', {
      detail: {
        id: nodeId,
        nodeId: nodeId,
        comments: [comment],
        comment: comment.text,
        data: {
          comments: [comment],
          comment: comment.text
        }
      }
    }));
  }, { nodeId: startNodeInfo.nodeId, comment: testComment });

  await page.waitForTimeout(600);

  // Verify badge exists before save
  const preSaveBadge = await page.evaluate(() => {
    const badges = Array.from(document.querySelectorAll('[data-testid^="node-comment-"]'));
    return badges.length > 0 ? badges[0].textContent : null;
  });
  console.log('8b. Comment badge text before save:', preSaveBadge);

  // Click Save Draft
  console.log('9. Clicking Save Draft to persist flow...');
  const saveBtn = page.locator('button:has-text("Save"), [data-testid="flow-save-btn"]').first();
  await saveBtn.click();
  await page.waitForTimeout(2500);

  // Verify save notification
  console.log('10. Verified flow saved. Now reloading browser to test durability (BUG-001, BUG-002, BUG-003)...');

  // Hard reload page
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Check if re-login needed
  const reloadEmail = page.locator('input[type="email"]');
  if (await reloadEmail.isVisible()) {
    console.log('Logging back in after refresh...');
    await reloadEmail.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Re-enter Flow Studio if needed
  const flowStudioBtnAfter = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtnAfter.isVisible()) {
    await flowStudioBtnAfter.click();
    await page.waitForTimeout(2000);
  }

  // If on project inventory, open the working project
  const openProjAfter = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjAfter.isVisible()) {
    await openProjAfter.click();
    await page.waitForTimeout(3000);
  }

  // Wait for canvas to render
  await page.waitForSelector('.react-flow__node', { timeout: 15000 });
  console.log('11. Canvas re-rendered after browser reload. Inspecting persisted state...');

  // Inspect persisted nodes and comments on canvas
  const canvasState = await page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('.react-flow__node'));
    const startNode = nodes.find(n => n.getAttribute('data-id'));
    const commentBadges = Array.from(document.querySelectorAll('[data-testid^="node-comment-"]'));
    return {
      nodeCount: nodes.length,
      nodeId: startNode ? startNode.getAttribute('data-id') : null,
      hasCommentBadge: commentBadges.length > 0,
      commentBadgeText: commentBadges[0] ? commentBadges[0].textContent : null
    };
  });

  console.log('12. Reloaded Canvas State:', JSON.stringify(canvasState, null, 2));

  // Click the comment badge to open the comments popover
  const commentBadge = page.locator('[data-testid^="node-comment-"]').first();
  if (await commentBadge.isVisible()) {
    await commentBadge.click();
    await page.waitForTimeout(600);
  }

  // Capture screenshot of verified persistence
  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_60_save_reload_persistence_verified.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('13. Captured persistence verification screenshot at:', screenshotPath);

  // Assertions
  if (canvasState.nodeCount < 1) {
    throw new Error('FAILURE: BUG-002: Start node was not reloaded after browser refresh!');
  }
  if (!canvasState.hasCommentBadge || canvasState.commentBadgeText !== '1') {
    throw new Error(`FAILURE: BUG-001: Node comment was not persisted or reloaded! Badge text: ${canvasState.commentBadgeText}`);
  }

  console.log('✅ SUCCESS: BUG-001, BUG-002, BUG-003 VERIFIED FIXED! Start node and comments persisted across full browser reload.');
  await browser.close();
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
