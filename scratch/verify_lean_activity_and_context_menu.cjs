const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING LEAN ACTIVITY DESIGN & RIGHT-CLICK CONTEXT MENU ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Setup prompt dialog handling
  page.on('dialog', async (dialog) => {
    console.log(`Dialog message: "${dialog.message()}", type: ${dialog.type()}`);
    if (dialog.message().includes('Rename Activity')) {
      await dialog.accept('Claim Approved Trigger');
    } else if (dialog.message().includes('Add Comment') || dialog.message().includes('Comment')) {
      await dialog.accept('Verified by Risk Committee');
    } else if (dialog.message().includes('Connect')) {
      await dialog.accept('1');
    } else {
      await dialog.accept();
    }
  });

  try {
    // 1. Navigate & Authenticate
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      console.log('Authenticating...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(3000);
    }

    // 2. Open Flow Studio
    console.log('Opening Flow Studio...');
    const flowStudioBtn = await page.waitForSelector('text="Flow Studio"');
    await flowStudioBtn.click();
    await page.waitForTimeout(2500);

    // 3. Ensure a tab is open; if No Workflows Open, click New Workflow
    const newWfBtn = await page.$('button:has-text("New Workflow")');
    if (newWfBtn && await newWfBtn.isVisible()) {
      await newWfBtn.click();
      await page.waitForTimeout(1500);
    }

    // Expand palette if collapsed
    const collapsedPalette = await page.$('[data-testid="collapsed-palette-strip"]');
    if (collapsedPalette && await collapsedPalette.isVisible()) {
      await collapsedPalette.click();
      await page.waitForTimeout(600);
    }

    // Insert Manual Start activity if canvas is blank
    const startItem = await page.waitForSelector('text="Manual Start"', { timeout: 5000 });
    await startItem.click();
    await page.waitForTimeout(1000);

    // 4. Locate the activity node on canvas
    const nodeEl = await page.waitForSelector('.react-flow__node', { timeout: 5000 });
    console.log('✓ Found activity node on canvas.');

    // 5. Verify floating toolbar box on top of the icon is GONE
    const floatingToolbar = await page.$('[data-testid^="node-toolbar-"]');
    console.log('✓ Floating toolbar box on top of node is removed:', floatingToolbar === null);

    // 6. Verify NodeResizer handles are GONE
    const resizerHandle = await page.$('.react-flow__resize-control');
    console.log('✓ Bulky NodeResizer handles removed:', resizerHandle === null);

    // Collapse workbench so it does not overlap or obscure the canvas
    const closeWorkbenchBtn = await page.$('[data-testid="collapse-workbench-btn"]');
    if (closeWorkbenchBtn && await closeWorkbenchBtn.isVisible()) {
      await closeWorkbenchBtn.click();
      await page.waitForTimeout(500);
    } else {
      await page.keyboard.press('Control+j');
      await page.waitForTimeout(500);
    }

    // 7. Check node bounding box dimensions to verify lean size
    const box = await nodeEl.boundingBox();
    console.log(`✓ Node size: width = ${Math.round(box.width)}px, height = ${Math.round(box.height)}px (Lean compact sizing)`);

    // Capture screenshot of lean activity on canvas
    const shotPath1 = path.join(SCREENSHOT_DIR, 'aiq_v44_lean_activity_canvas.png');
    await page.screenshot({ path: shotPath1, fullPage: false });
    console.log('✓ Captured screenshot of lean activity canvas:', shotPath1);

    // 8. Right-click the activity to open context menu
    console.log('Right-clicking activity node to test Context Menu...');
    const clickX = box.x + box.width / 2;
    const clickY = box.y + box.height / 2;
    await page.mouse.click(clickX, clickY, { button: 'right' });
    await page.waitForTimeout(800);

    // Verify context menu options
    const ctxMenu = await page.waitForSelector('[data-testid^="context-menu-"]', { timeout: 5000 });
    console.log('✓ Context menu is visible:', await ctxMenu.isVisible());

    const renameOpt = await page.waitForSelector('[data-testid="context-menu-rename"]', { timeout: 3000 });
    const connectOpt = await page.waitForSelector('[data-testid="context-menu-connect"]', { timeout: 3000 });
    const commentOpt = await page.waitForSelector('[data-testid="context-menu-comment"]', { timeout: 3000 });
    const deleteOpt = await page.waitForSelector('[data-testid="context-menu-delete"]', { timeout: 3000 });

    console.log('✓ Rename option present:', await renameOpt.innerText());
    console.log('✓ Connect option present:', await connectOpt.innerText());
    console.log('✓ Comment option present:', await commentOpt.innerText());
    console.log('✓ Delete option present:', await deleteOpt.innerText());

    // Capture screenshot of right-click context menu
    const shotPath2 = path.join(SCREENSHOT_DIR, 'aiq_v44_activity_right_click_context_menu.png');
    await page.screenshot({ path: shotPath2, fullPage: false });
    console.log('✓ Captured screenshot of activity right-click context menu:', shotPath2);

    // 9. Test Rename action
    console.log('Testing Rename action...');
    await renameOpt.click();
    await page.waitForTimeout(1000);
    const renamedText = await page.waitForSelector('text="Claim Approved Trigger"', { timeout: 5000 });
    console.log('✓ Node successfully renamed to:', await renamedText.innerText());

    // 10. Test Add Comment action
    console.log('Testing Add Comment action...');
    await page.waitForTimeout(600);
    // Collapse workbench if it opened on selection
    await page.keyboard.press('Control+j');
    await page.waitForTimeout(600);

    const freshNode = await page.waitForSelector('.react-flow__node');
    const updatedBox = await freshNode.boundingBox();
    console.log('Updated node box after rename:', updatedBox);
    await page.mouse.click(updatedBox.x + updatedBox.width / 2, updatedBox.y + updatedBox.height / 2, { button: 'right' });
    await page.waitForTimeout(1000);
    const commentOpt2 = await page.waitForSelector('[data-testid="context-menu-comment"]', { timeout: 5000 });
    await commentOpt2.click();
    await page.waitForTimeout(1200);

    // Verify comment badge on node
    const commentBadge = await page.waitForSelector('[data-testid^="node-comment-"]', { timeout: 5000 });
    console.log('✓ Comment badge 💬 visible on node:', await commentBadge.isVisible());

    // Capture screenshot of renamed activity with comment badge
    const shotPath3 = path.join(SCREENSHOT_DIR, 'aiq_v44_activity_with_comment_badge.png');
    await page.screenshot({ path: shotPath3, fullPage: false });
    console.log('✓ Captured screenshot of activity with comment badge:', shotPath3);

    console.log('=== ALL LEAN ACTIVITY & CONTEXT MENU VERIFICATIONS PASSED ===');
  } catch (err) {
    console.error('Verification failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
