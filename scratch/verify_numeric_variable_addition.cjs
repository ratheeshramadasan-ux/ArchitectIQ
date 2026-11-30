const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function verify() {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1600, height: 950 }
  });

  const page = await context.newPage();

  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('Activity') || text.includes('Workflow') || text.includes('evaluated') || text.includes('assigned') || text.includes('prompt resolved') || text.includes('COMPLETED')) {
      console.log('BROWSER_LOG:', text);
    }
  });
  page.on('pageerror', (err) => console.log('PAGE_ERROR:', err.message));

  console.log('Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin@architectiq.io...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Switch to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Clicking Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open "Hello Message" project if inventory is showing
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project in Flow Studio...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node', { timeout: 15000 });
  console.log('Nodes detected on canvas!');

  // Open Variables & Scopes modal via bottom status bar button
  console.log('Opening Manage Variables & Scopes modal...');
  const manageVarsBtn = page.locator('button:has-text("Manage Variables & Scopes")').first();
  await manageVarsBtn.waitFor({ state: 'visible', timeout: 5000 });
  await manageVarsBtn.click();
  await page.waitForTimeout(1000);

  // Modal is now open
  const varModal = page.locator('[role="dialog"][aria-label="Workflow Variables & Scopes"]').first();
  await varModal.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Variables & Scopes modal open!');

  // Check if Val1 exists
  const hasVal1 = await varModal.locator('table tr:has-text("Val1")').count() > 0;
  if (!hasVal1) {
    console.log('Adding Val1 = 10...');
    const addBtn = varModal.locator('button:has-text("Add Variable")').first();
    await addBtn.click();
    await page.waitForTimeout(500);

    const defineDiv = varModal.locator('div:has-text("Define New Variable")').first();
    const nameInput = defineDiv.locator('input[placeholder="e.g. claimId"]').first();
    await nameInput.fill('Val1');

    const defInput = defineDiv.locator('input[placeholder="Default literal..."]').first();
    await defInput.fill('10');

    const confirmBtn = defineDiv.locator('button:has-text("Confirm Variable")').first();
    await confirmBtn.click();
    await page.waitForTimeout(600);
    console.log('Val1 confirmed!');
  }

  // Check if Val2 exists
  const hasVal2 = await varModal.locator('table tr:has-text("Val2")').count() > 0;
  if (!hasVal2) {
    console.log('Adding Val2 = 20...');
    const addBtn = varModal.locator('button:has-text("Add Variable")').first();
    await addBtn.click();
    await page.waitForTimeout(500);

    const defineDiv = varModal.locator('div:has-text("Define New Variable")').first();
    const nameInput = defineDiv.locator('input[placeholder="e.g. claimId"]').first();
    await nameInput.fill('Val2');

    const defInput = defineDiv.locator('input[placeholder="Default literal..."]').first();
    await defInput.fill('20');

    const confirmBtn = defineDiv.locator('button:has-text("Confirm Variable")').first();
    await confirmBtn.click();
    await page.waitForTimeout(600);
    console.log('Val2 confirmed!');
  }

  // Close Variables & Scopes modal
  console.log('Closing Variables modal...');
  const closeBtn = varModal.locator('button[aria-label="Close Dialog"]').first();
  await closeBtn.click();
  await page.waitForTimeout(800);

  // Drag "Set Variable" from palette onto canvas if not present
  const hasSetVarOnCanvas = await page.locator('.react-flow__node:has-text("Set Variable")').count() > 0;
  if (!hasSetVarOnCanvas) {
    console.log('Dragging Set Variable from palette...');
    const paletteSearch = page.locator('input[placeholder*="Search activities"], input[placeholder*="Search"]').first();
    if (await paletteSearch.isVisible()) {
      await paletteSearch.fill('Set Variable');
      await page.waitForTimeout(600);
    }
    const setVarItem = page.locator('text=Set Variable').first();
    const canvasPane = page.locator('.react-flow__pane');
    const canvasBounds = await canvasPane.boundingBox();
    const itemBounds = await setVarItem.boundingBox();
    if (canvasBounds && itemBounds) {
      await page.mouse.move(itemBounds.x + itemBounds.width / 2, itemBounds.y + itemBounds.height / 2);
      await page.mouse.down();
      // Drop it between Start (around x=100) and Message Box (around x=400)
      await page.mouse.move(canvasBounds.x + 250, canvasBounds.y + 150, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(1000);
    }
  }

  // Click Set Variable on canvas to configure
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    console.log('Configuring Set Variable activity...');
    await setVarNode.click();
    await page.waitForTimeout(800);

    const propTab = page.locator('[data-testid="inspector-tab-properties"], button:has-text("Properties")').first();
    if (await propTab.isVisible()) {
      await propTab.click();
      await page.waitForTimeout(500);
    }

    const targetInput = page.locator('[data-testid="field-variable_name"]').first();
    if (await targetInput.isVisible()) {
      console.log('Setting target variable: val2');
      await targetInput.fill('val2');
      await targetInput.press('Enter');
      await targetInput.blur();
    }

    const exprInput = page.locator('[data-testid="field-expression"]').first();
    if (await exprInput.isVisible()) {
      console.log('Setting expression: Val1 + Val2');
      await exprInput.fill('Val1 + Val2');
      await exprInput.press('Enter');
      await exprInput.blur();
    }
    await page.waitForTimeout(500);
  }

  // Click Message Box on canvas to configure
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    console.log('Configuring Message Box activity...');
    await msgBoxNode.click();
    await page.waitForTimeout(800);

    const propTab = page.locator('[data-testid="inspector-tab-properties"], button:has-text("Properties")').first();
    if (await propTab.isVisible()) {
      await propTab.click();
      await page.waitForTimeout(500);
    }

    // Set message to: Workflow execution step completed. ${val2}
    const msgTextarea = page.locator('[data-testid="field-message"]').first();
    if (await msgTextarea.isVisible()) {
      console.log('Setting Message Box message: Workflow execution step completed. ${val2}');
      await msgTextarea.fill('Workflow execution step completed. ${val2}');
      await msgTextarea.press('Enter');
      await msgTextarea.blur();
      await page.waitForTimeout(500);
    }
  }

  // Click toolbar Run button
  console.log('Running workflow...');
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
  await runBtn.waitFor({ state: 'visible', timeout: 10000 });
  await runBtn.click();

  // Wait for interactive Message Box modal
  console.log('Waiting for Message Box modal to appear...');
  const messageBoxModal = page.locator('[data-testid="messagebox-modal-backdrop"]').first();
  await messageBoxModal.waitFor({ state: 'visible', timeout: 15000 });
  console.log('Message Box modal popped up!');

  // Check the evaluated text inside the modal!
  const modalTextEl = page.locator('[data-testid="messagebox-modal-text"]').first();
  const actualText = await modalTextEl.textContent();
  console.log('==============================================');
  console.log('ACTUAL EVALUATED MESSAGE BOX CONTENT:');
  console.log(actualText);
  console.log('==============================================');

  // Verify that it contains numeric sum 30, NOT un-evaluated token ${val2}
  if (actualText.includes('${val2}')) {
    throw new Error(`FAILURE: Modal contains un-evaluated token: "${actualText}"`);
  }
  if (!actualText.includes('30')) {
    throw new Error(`FAILURE: Modal does not contain sum 30: "${actualText}"`);
  }
  console.log('SUCCESS: Evaluated text correctly contains numeric sum 30!');

  // Capture screenshot of Message Box modal displaying the evaluated numeric sum
  const screenshot1 = path.join(screenshotDir, 'aiq_v44_133_numeric_variable_sum_evaluated.png');
  await page.screenshot({ path: screenshot1, fullPage: false });
  console.log('Saved screenshot 1:', screenshot1);

  // Click OK on Message Box modal
  console.log('Clicking OK button on Message Box modal...');
  const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first();
  await okBtn.click();

  // Wait for modal to disappear
  await messageBoxModal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  console.log('Modal closed, waiting for execution to finalize...');
  await page.waitForTimeout(2000);

  // Switch to Console & Logs tab in workbench to verify execution log
  const logsTab = page.locator('[data-testid="workbench-tab-logs"], button:has-text("Console & Logs")').first();
  if (await logsTab.isVisible()) {
    await logsTab.click();
    await page.waitForTimeout(1000);
  }

  // Capture final screenshot showing logs and completed execution
  const screenshot2 = path.join(screenshotDir, 'aiq_v44_134_workflow_execution_completed_sum.png');
  await page.screenshot({ path: screenshot2, fullPage: false });
  console.log('Saved screenshot 2:', screenshot2);

  await browser.close();
  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
}

verify().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
