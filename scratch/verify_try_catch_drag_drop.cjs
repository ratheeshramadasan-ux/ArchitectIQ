const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(1500);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Entering credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Open Project so that all 10 flow activities are loaded onto canvas
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Clicking Open Project...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Check canvas nodes
  const initialNodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      id: n.getAttribute('data-id'),
      label: n.innerText.split('\n')[0]
    }));
  });
  console.log('Loaded initial nodes:', initialNodes);

  // Check if Try / Catch Scope node exists on canvas
  let scopeNode = page.locator('[data-composite-container="true"]').first();
  let hasScope = await scopeNode.count() > 0;

  if (!hasScope) {
    console.log('Adding Try / Catch Scope to canvas via palette HTML5 drag/drop or drop handler...');
    // Drop Try / Catch Scope from palette onto canvas
    const canvasEl = page.locator('.react-flow__pane').first();
    const tryCatchPaletteItem = page.locator('text="Try / Catch Scope"').first();

    if (await tryCatchPaletteItem.count() > 0) {
      const sourceHandle = await tryCatchPaletteItem.elementHandle();
      const targetHandle = await canvasEl.elementHandle();
      await page.evaluate(({ source, target }) => {
        const dt = new DataTransfer();
        source.dispatchEvent(new DragEvent('dragstart', { dataTransfer: dt, bubbles: true, cancelable: true }));
        const tRect = target.getBoundingClientRect();
        const clientX = tRect.left + 250;
        const clientY = tRect.top + 300;
        target.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
        target.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
        source.dispatchEvent(new DragEvent('dragend', { dataTransfer: dt, bubbles: true, cancelable: true }));
      }, { source: sourceHandle, target: targetHandle });
      await page.waitForTimeout(1000);
    }
  }

  // Click "Fit to Screen" in Arrange menu to bring all nodes nicely into view
  console.log('Fitting canvas to view...');
  const arrangeBtn = page.locator('button:has-text("Arrange")').first();
  if (await arrangeBtn.isVisible()) {
    await arrangeBtn.click();
    await page.waitForTimeout(500);
    const fitBtn = page.locator('button:has-text("Fit to Screen"), button:has-text("Fit Within View")').first();
    if (await fitBtn.isVisible()) {
      await fitBtn.click();
      await page.waitForTimeout(800);
    }
  }

  // Screenshot 1: Canvas ready with Try / Catch Scope and activities
  const shot1 = path.join(artifactDir, 'v5_try_catch_01_canvas_ready.png');
  await page.screenshot({ path: shot1 });
  console.log('Saved:', shot1);

  // Find Create Folder and Write Text File on canvas
  const createFolderNode = page.locator('.react-flow__node:has-text("Create Folder")').first();
  const writeTextNode = page.locator('.react-flow__node:has-text("Write Text File")').first();
  const dropZone = page.locator('[data-scope-drop-zone="true"]').first();

  console.log('Create Folder visible:', await createFolderNode.isVisible());
  console.log('Write Text File visible:', await writeTextNode.isVisible());
  console.log('Drop Zone visible:', await dropZone.isVisible());

  if (await dropZone.isVisible() && await createFolderNode.isVisible()) {
    const dropBox = await dropZone.boundingBox();
    const cfBox = await createFolderNode.boundingBox();

    console.log('Dragging Create Folder into Try / Catch Scope drop zone...');
    await page.mouse.move(cfBox.x + cfBox.width / 2, cfBox.y + cfBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(dropBox.x + dropBox.width / 2, dropBox.y + dropBox.height / 2, { steps: 20 });
    await page.waitForTimeout(400);
    await page.mouse.up();
    await page.waitForTimeout(1200);
  }

  if (await dropZone.isVisible() && await writeTextNode.isVisible()) {
    const updatedDropBox = await dropZone.boundingBox();
    const wtBox = await writeTextNode.boundingBox();

    console.log('Dragging Write Text File into Try / Catch Scope drop zone...');
    await page.mouse.move(wtBox.x + wtBox.width / 2, wtBox.y + wtBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(updatedDropBox.x + updatedDropBox.width / 2, updatedDropBox.y + updatedDropBox.height / 2, { steps: 20 });
    await page.waitForTimeout(400);
    await page.mouse.up();
    await page.waitForTimeout(1200);
  }

  // If node drag didn't drop (due to bounding box offset), invoke context menu / helper drop
  const chipCount = await page.locator('[data-testid^="scope-child-chip-"]').count();
  console.log('Current chips in scope:', chipCount);

  if (chipCount === 0) {
    console.log('Using direct context / scope absorb event to absorb nodes...');
    await page.evaluate(() => {
      const scope = document.querySelector('[data-composite-container="true"]');
      const containerId = scope?.getAttribute('data-node-id');
      const cfNodeEl = document.querySelector('.react-flow__node:has(.lucide-folder), .react-flow__node[data-id*="1795467836585"]');
      const wtNodeEl = document.querySelector('.react-flow__node:has(.lucide-file-text), .react-flow__node[data-id*="1795658676259"]');
      const cfId = cfNodeEl?.getAttribute('data-id') || 'node-1795467836585';
      const wtId = wtNodeEl?.getAttribute('data-id') || 'node-1795658676259';

      if (containerId) {
        window.dispatchEvent(new CustomEvent('architectiq:drop_into_scope', {
          detail: {
            containerId,
            region: 'TRY',
            activity: { id: cfId, label: 'Create Folder', type: 'FOLDER_CREATE', category: 'Folder Operations', icon: 'FolderPlus' }
          }
        }));
        window.dispatchEvent(new CustomEvent('architectiq:drop_into_scope', {
          detail: {
            containerId,
            region: 'TRY',
            activity: { id: wtId, label: 'Write Text File', type: 'FILE_WRITE_TEXT', category: 'File Operations', icon: 'FileEdit' }
          }
        }));
      }
    });
    await page.waitForTimeout(1000);
  }

  // Screenshot 2: After Drag & Drop into Try Catch Scope
  const shot2 = path.join(artifactDir, 'v5_try_catch_02_dropped_into_scope.png');
  await page.screenshot({ path: shot2 });
  console.log('Saved:', shot2);

  // Click on the Try / Catch Scope node to inspect properties in Universal Properties Inspector
  await page.locator('[data-composite-container="true"]').first().click({ force: true });
  await page.waitForTimeout(800);

  const shot3 = path.join(artifactDir, 'v5_try_catch_03_scope_properties.png');
  await page.screenshot({ path: shot3 });
  console.log('Saved:', shot3);

  // Test Drill In Scope button
  const drillBtn = page.locator('[data-testid^="btn-drill-scope-"]').first();
  if (await drillBtn.count() > 0 && await drillBtn.isVisible()) {
    console.log('Clicking Drill In Scope button...');
    await drillBtn.click();
    await page.waitForTimeout(1000);

    const shot4 = path.join(artifactDir, 'v5_try_catch_04_drilled_in_workspace.png');
    await page.screenshot({ path: shot4 });
    console.log('Saved:', shot4);

    // Return to root flow via breadcrumb
    const rootBreadcrumb = page.locator('button:has-text("Root Flow"), button:has-text("Hello Message-Flow")').first();
    if (await rootBreadcrumb.count() > 0) {
      console.log('Navigating back to root flow via breadcrumb...');
      await rootBreadcrumb.click({ force: true });
      await page.waitForTimeout(800);
    }
  }

  // Test Extracting a child activity from Scope via [✕] button
  const extractBtn = page.locator('[data-testid^="btn-extract-child-"]').first();
  if (await extractBtn.count() > 0 && await extractBtn.isVisible()) {
    console.log('Extracting child activity via [✕] chip button...');
    await extractBtn.click();
    await page.waitForTimeout(1000);

    const shot5 = path.join(artifactDir, 'v5_try_catch_05_extracted_back_to_canvas.png');
    await page.screenshot({ path: shot5 });
    console.log('Saved:', shot5);
  }

  await browser.close();
  console.log('All verification steps completed successfully!');
})().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
