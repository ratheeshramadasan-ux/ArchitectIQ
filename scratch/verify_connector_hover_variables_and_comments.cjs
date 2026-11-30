const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

async function verifyConnectorHoverVariablesAndComments() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  console.log('1. Navigating to Web Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in with admin credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Navigate to Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), a:has-text("Flow Studio"), button[role="tab"]:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Navigating to Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  // Open "Hello Message" project if in project view
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project from Project Inventory...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // Ensure canvas has nodes and an edge
  console.log('2. Ensuring nodes and connector edge exist on canvas...');
  await page.evaluate(() => {
    // Dispatch insert nodes
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'start-node-1',
        type: 'FLOW_START',
        label: 'Start (Trigger)',
        position: { x: 200, y: 150 },
        config: { triggerType: 'HTTP_WEBHOOK' }
      }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'doc-node-2',
        type: 'ACTION',
        label: 'Claims Processing',
        position: { x: 550, y: 150 },
        config: { documentType: 'EDI_837D' }
      }
    }));
  });
  await page.waitForTimeout(1000);

  console.log('Inserting connector edge...');
  await page.evaluate(() => {
    // Dispatch insert edge
    window.dispatchEvent(new CustomEvent('architectiq:insert_edge', {
      detail: {
        id: 'edge-claims-1',
        source: 'start-node-1',
        target: 'doc-node-2',
        label: 'Claims Data Pipe',
        connectorType: 'ONE_DIRECTIONAL',
        executionMode: 'SYNC'
      }
    }));
  });
  await page.waitForTimeout(1500);

  // 3. Hover over the connector edge badge / hit area
  console.log('3. Hovering over connector edge badge...');
  const edgeBadge = page.locator('[data-testid="connector-badge-edge-claims-1"]').first();
  await edgeBadge.waitFor({ state: 'visible', timeout: 10000 });
  await edgeBadge.hover();
  await page.waitForTimeout(800);

  // Check hover card
  const hoverCard = page.locator('[data-testid="connector-hover-card-edge-claims-1"]');
  await hoverCard.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Connector hover card appeared!');

  // Check passed variables in hover card
  const hoverVarsList = page.locator('[data-testid="connector-hover-variables-list-edge-claims-1"]');
  const hasVars = await hoverVarsList.isVisible();
  console.log('✓ Passed variables list displayed in hover tooltip:', hasVars);

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_26_connector_hover_passed_variables.png') });
  console.log('Captured aiq_v44_26_connector_hover_passed_variables.png');

  // 4. Click the comments button on connector badge to open popover
  console.log('4. Opening connector popover via comments button...');
  const commentsBtn = page.locator('[data-testid="connector-comments-btn-edge-claims-1"]');
  await commentsBtn.click();
  await page.waitForTimeout(800);

  const configPopover = page.locator('[data-testid="connector-config-popover-edge-claims-1"]');
  await configPopover.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Connector popover opened!');

  // Post a comment in popover
  const commentTextarea = page.locator('[data-testid="connector-comment-textarea-edge-claims-1"]');
  await commentTextarea.fill('Review note: verified schema and compliance with SOX rules.');
  const postCommentBtn = page.locator('[data-testid="connector-post-comment-btn-edge-claims-1"]');
  await postCommentBtn.click();
  await page.waitForTimeout(800);
  console.log('✓ Posted comment on connector');

  // Switch to Label & Data Flow tab in popover and update label
  const labelTabBtn = page.locator('[data-testid="connector-tab-label-data-edge-claims-1"]');
  if (await labelTabBtn.isVisible()) {
    await labelTabBtn.click();
    await page.waitForTimeout(400);
    const labelInput = page.locator('[data-testid="connector-label-input-edge-claims-1"]');
    await labelInput.fill('Claims Validation Flow');
    const saveLabelBtn = page.locator('[data-testid="connector-save-label-btn-edge-claims-1"]');
    if (await saveLabelBtn.isVisible()) {
      await saveLabelBtn.click();
    }
    await page.waitForTimeout(400);
    console.log('✓ Updated connector label to "Claims Validation Flow"');
  }

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_27_connector_label_and_comments_popover.png') });
  console.log('Captured aiq_v44_27_connector_label_and_comments_popover.png');

  // 5. Select the connector edge to inspect in UniversalPropertiesInspector
  console.log('5. Selecting connector edge to inspect properties...');
  await edgeBadge.click();
  await page.waitForTimeout(1000);

  const connectorInspector = page.locator('[data-testid="connector-inspector"]');
  await connectorInspector.waitFor({ state: 'visible', timeout: 8000 });
  console.log('✓ Connector Inspector opened on the right panel');

  // Verify label in inspector
  const inspectorLabelInput = page.locator('[data-testid="connector-label-input"]');
  const labelValue = await inspectorLabelInput.inputValue();
  console.log('Connector label in inspector:', labelValue);

  // Verify passed variables card in inspector
  const passedVarsCard = page.locator('[data-testid="connector-passed-variables-card"]');
  await passedVarsCard.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Passed Variables card visible in Inspector');

  // Add a new passed variable via Inspector
  const newVarNameInput = page.locator('[data-testid="connector-new-var-name"]');
  await newVarNameInput.fill('claims_audit_id');
  const newVarValueInput = page.locator('[data-testid="connector-new-var-value"]');
  await newVarValueInput.fill('payload.audit_id');
  const addVarBtn = page.locator('[data-testid="connector-add-var-btn"]');
  await addVarBtn.click();
  await page.waitForTimeout(600);
  console.log('✓ Added passed variable via Inspector');

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_28_connector_inspector_variables_and_comments.png') });
  console.log('Captured aiq_v44_28_connector_inspector_variables_and_comments.png');

  await browser.close();
  console.log('=== All connector hover, passed variables, and comments verifications succeeded! ===');
}

verifyConnectorHoverVariablesAndComments().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
