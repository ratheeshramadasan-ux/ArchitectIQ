const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING UNIVERSAL DESIGNER & PROJECT EXPLORER LIFECYCLE TESTS ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') console.log('[BROWSER CONSOLE ERROR]:', msg.text());
  });

  try {
    console.log('1. Navigating to http://localhost:8080/');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

    // Login if needed
    const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 3000 }).catch(() => null);
    if (emailInput) {
      console.log('Logging in...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2000);
    }

    console.log('2. Switching to Flow Studio / Universal Designer...');
    const flowStudioBtn = await page.waitForSelector('button:has-text("Flow Studio"), [data-testid="studio-tab-flow"], a:has-text("Flow Studio")', { timeout: 5000 }).catch(() => null);
    if (flowStudioBtn) {
      await flowStudioBtn.click();
      await page.waitForTimeout(1500);
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_01_designer_overview.png') });
    console.log('Captured aiq_v43_01_designer_overview.png');

    // Switch view mode to Project Hierarchy in Project Explorer
    console.log('3. Checking Project Explorer Project Hierarchy...');
    const hierarchyBtn = await page.waitForSelector('button:has-text("Project Hierarchy")', { timeout: 5000 }).catch(() => null);
    if (hierarchyBtn) {
      await hierarchyBtn.click();
      await page.waitForTimeout(1000);
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_02_project_hierarchy_view.png') });
    console.log('Captured aiq_v43_02_project_hierarchy_view.png');

    // Find any folder node
    const folderNode = await page.waitForSelector('[data-testid^="folder-node-"]', { timeout: 5000 });
    const folderId = (await folderNode.getAttribute('data-testid')).replace('folder-node-', '');
    console.log(`Found folder node: ${folderId}`);

    // 4. Test Move Folder Modal
    console.log('4. Testing Move Folder lifecycle dialog...');
    await folderNode.hover();
    await page.waitForTimeout(400);

    const moveBtn = await page.waitForSelector(`[data-testid="folder-move-btn-${folderId}"]`, { timeout: 3000 });
    await moveBtn.click();
    await page.waitForTimeout(1200);

    await page.waitForSelector('[data-testid="move-folder-modal"]', { timeout: 5000 });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_03_move_dialog_impact_analysis.png') });
    console.log('Captured aiq_v43_03_move_dialog_impact_analysis.png');

    const cancelMoveBtn = await page.waitForSelector('[data-testid="move-folder-modal"] button:has-text("Cancel")');
    await cancelMoveBtn.click();
    await page.waitForTimeout(600);

    // 5. Test Duplicate Folder Modal
    console.log('5. Testing Duplicate Folder lifecycle dialog...');
    await folderNode.hover();
    await page.waitForTimeout(400);

    const dupBtn = await page.waitForSelector(`[data-testid="folder-dup-btn-${folderId}"]`, { timeout: 3000 });
    await dupBtn.click();
    await page.waitForTimeout(1000);

    await page.waitForSelector('[data-testid="duplicate-folder-modal"]', { timeout: 5000 });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_04_duplicate_dialog.png') });
    console.log('Captured aiq_v43_04_duplicate_dialog.png');

    const cancelDupBtn = await page.waitForSelector('[data-testid="duplicate-folder-modal"] button:has-text("Cancel")');
    await cancelDupBtn.click();
    await page.waitForTimeout(600);

    // 6. Test Archive Folder Modal via Context Menu
    console.log('6. Testing Archive Folder lifecycle dialog...');
    await folderNode.hover();
    await page.waitForTimeout(400);

    const moreBtn = await page.waitForSelector(`[data-testid="folder-more-btn-${folderId}"]`, { timeout: 3000 });
    await moreBtn.click();
    await page.waitForTimeout(600);

    const archiveCtx = await page.waitForSelector('[data-testid="folder-ctx-archive"]', { timeout: 3000 });
    await archiveCtx.click();
    await page.waitForTimeout(1000);

    await page.waitForSelector('[data-testid="archive-folder-modal"]', { timeout: 5000 });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_05_archive_dialog.png') });
    console.log('Captured aiq_v43_05_archive_dialog.png');

    const cancelArchiveBtn = await page.waitForSelector('[data-testid="archive-folder-modal"] button:has-text("Cancel")');
    await cancelArchiveBtn.click();
    await page.waitForTimeout(600);

    // 7. Test Delete Folder Pre-Deletion Impact Dialog via Context Menu
    console.log('7. Testing Delete Folder pre-deletion impact analysis...');
    await folderNode.hover();
    await page.waitForTimeout(400);

    await moreBtn.click();
    await page.waitForTimeout(600);

    const deleteCtx = await page.waitForSelector('[data-testid="folder-ctx-delete"]', { timeout: 3000 });
    await deleteCtx.click();
    await page.waitForTimeout(1200);

    await page.waitForSelector('[data-testid="delete-folder-modal"]', { timeout: 5000 });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_06_delete_impact_dialog.png') });
    console.log('Captured aiq_v43_06_delete_impact_dialog.png');

    const cancelDeleteBtn = await page.waitForSelector('[data-testid="delete-folder-modal"] button:has-text("Cancel")');
    await cancelDeleteBtn.click();
    await page.waitForTimeout(600);

    // 8. Test Drag and Drop: Dragging folder shows valid drop targets
    console.log('8. Testing Drag and drop drop-target visualization...');
    const box = await folderNode.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 30, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + 30, box.y - 30);
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_07_drag_and_drop_active.png') });
      console.log('Captured aiq_v43_07_drag_and_drop_active.png');
      await page.mouse.up();
    }

    console.log('=== ALL LIFECYCLE TESTS COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Test execution failed:', err);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v43_error_state.png') });
  } finally {
    await browser.close();
  }
}

run();
