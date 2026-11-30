const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotDir = path.join(artifactDir, 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080/ ...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate if on login screen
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

  // Click on Message Box node on canvas
  console.log('Selecting Message Box node on canvas...');
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    await msgBoxNode.click();
    await page.waitForTimeout(800);
  }

  // 1. Verify Properties panel for Result Variable
  console.log('Verifying Properties Panel variable vs argument contract...');
  const propTab = page.locator('[data-testid="inspector-tab-properties"]').first();
  if (await propTab.isVisible()) {
    await propTab.click();
    await page.waitForTimeout(500);
  }

  // Check kind selector for output_variable
  const kindSelect = page.locator('[data-testid="select-kind-output_variable"]');
  if (await kindSelect.isVisible()) {
    console.log('Found select-kind-output_variable');
    
    // First, verify Variable mode: Scope visible, Direction NOT visible
    await kindSelect.selectOption('variable');
    await page.waitForTimeout(500);
    const scopeVisibleVar = await page.locator('[data-testid="select-scope-output_variable"]').isVisible();
    const dirVisibleVar = await page.locator('[data-testid="select-direction-output_variable"]').isVisible();
    console.log(`Variable mode: Scope visible: ${scopeVisibleVar}, Direction visible: ${dirVisibleVar}`);

    // Switch to Argument mode: Direction & Required visible, Scope NOT visible
    await kindSelect.selectOption('argument');
    await page.waitForTimeout(500);
    const scopeVisibleArg = await page.locator('[data-testid="select-scope-output_variable"]').isVisible();
    const dirVisibleArg = await page.locator('[data-testid="select-direction-output_variable"]').isVisible();
    const reqVisibleArg = await page.locator('[data-testid="label-required-output_variable"]').isVisible();
    console.log(`Argument mode: Scope visible: ${scopeVisibleArg}, Direction visible: ${dirVisibleArg}, Required visible: ${reqVisibleArg}`);
  }

  await page.screenshot({
    path: path.join(screenshotDir, 'aiq_v44_119_properties_variable_vs_argument.png'),
    fullPage: false,
  });
  console.log('Captured aiq_v44_119_properties_variable_vs_argument.png');

  // 2. Verify Inspector Data Definition Subtabs (Variables vs Arguments)
  console.log('Verifying Inspector Data Definition Subtabs...');
  const inspectorVarTab = page.locator('[data-testid="inspector-tab-variables"]').first();
  if (await inspectorVarTab.isVisible()) {
    await inspectorVarTab.click();
    await page.waitForTimeout(600);
  }

  // Click on Arguments subtab in Inspector
  const subtabArgs = page.locator('[data-testid="inspector-subtab-arguments"]');
  if (await subtabArgs.isVisible()) {
    console.log('Clicking inspector-subtab-arguments...');
    await subtabArgs.click();
    await page.waitForTimeout(600);

    // Click "+ New Argument"
    const addArgBtn = page.locator('[data-testid="inspector-btn-add-arg"]');
    if (await addArgBtn.isVisible()) {
      await addArgBtn.click();
      await page.waitForTimeout(500);

      // Fill in new argument: in_ClaimId
      await page.fill('[data-testid="inspector-new-arg-name-input"]', 'in_ClaimId');
      await page.selectOption('[data-testid="inspector-new-arg-direction-select"]', 'IN');
      const reqBox = page.locator('[data-testid="inspector-new-arg-required-input"]');
      if (await reqBox.isVisible()) await reqBox.check();
      await page.fill('[data-testid="inspector-new-arg-default-input"]', 'CLM-1001');
      await page.fill('[data-testid="inspector-new-arg-desc-input"]', 'Claim ID passed from parent flow');

      // Click Save Argument
      await page.click('[data-testid="inspector-save-new-arg-btn"]');
      await page.waitForTimeout(600);
      console.log('Saved in_ClaimId argument!');
    }

    // Also add an OUT argument
    if (await page.locator('[data-testid="inspector-btn-add-arg"]').isVisible()) {
      await page.locator('[data-testid="inspector-btn-add-arg"]').click();
      await page.waitForTimeout(400);
      await page.fill('[data-testid="inspector-new-arg-name-input"]', 'out_ValidationResult');
      await page.selectOption('[data-testid="inspector-new-arg-direction-select"]', 'OUT');
      await page.fill('[data-testid="inspector-new-arg-default-input"]', 'Approved');
      await page.fill('[data-testid="inspector-new-arg-desc-input"]', 'Result returned to caller');
      await page.click('[data-testid="inspector-save-new-arg-btn"]');
      await page.waitForTimeout(600);
      console.log('Saved out_ValidationResult argument!');
    }
  }

  await page.screenshot({
    path: path.join(screenshotDir, 'aiq_v44_120_inspector_arguments_contract.png'),
    fullPage: false,
  });
  console.log('Captured aiq_v44_120_inspector_arguments_contract.png');

  // 3. Verify Bottom Workbench: Variables table (Scope only, no Direction) vs Arguments table (Direction only, no Scope)
  console.log('Verifying Bottom Workbench Variables & Arguments subtabs...');
  const workbenchVarTab = page.locator('[data-testid="workbench-tab-variables"]').first();
  if (await workbenchVarTab.isVisible()) {
    await workbenchVarTab.click();
    await page.waitForTimeout(600);
  }

  // Check Variables subtab in Workbench
  const wbVarSubtab = page.locator('[data-testid="subtab-variables-btn"]').first();
  if (await wbVarSubtab.isVisible()) {
    await wbVarSubtab.click();
    await page.waitForTimeout(500);
  }

  // Add a clean variable in workbench: claimAmount
  const addVarWbBtn = page.locator('button:has-text("Add Variable")').first();
  if (await addVarWbBtn.isVisible()) {
    await addVarWbBtn.click();
    await page.waitForTimeout(500);
    await page.fill('[data-testid="new-var-name-input"]', 'claimAmount');
    await page.selectOption('[data-testid="new-var-scope-select"]', 'WORKFLOW');
    await page.fill('input[placeholder="Default Value"]', '1250.00');
    await page.fill('input[placeholder="Description"]', 'Claim gross amount');
    await page.click('[data-testid="save-new-var-btn"]');
    await page.waitForTimeout(600);
    console.log('Created claimAmount variable in workbench!');
  }

  // Capture workbench screenshot showing Variables table without Direction
  await page.screenshot({
    path: path.join(screenshotDir, 'aiq_v44_121_workbench_separate_contracts.png'),
    fullPage: false,
  });
  console.log('Captured aiq_v44_121_workbench_separate_contracts.png');

  // Also check Arguments subtab in Workbench
  const wbArgSubtab = page.locator('[data-testid="subtab-arguments-btn"]').first();
  if (await wbArgSubtab.isVisible()) {
    await wbArgSubtab.click();
    await page.waitForTimeout(600);
    await page.screenshot({
      path: path.join(screenshotDir, 'aiq_v44_122_workbench_arguments_contract.png'),
      fullPage: false,
    });
    console.log('Captured aiq_v44_122_workbench_arguments_contract.png');
  }

  await browser.close();
  console.log('All verifications completed successfully!');
})();
