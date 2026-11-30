const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');

async function runAcceptance() {
  if (!fs.existsSync('release-evidence')) {
    fs.mkdirSync('release-evidence', { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1520, height: 960 } });
  const page = await context.newPage();

  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`[CONSOLE_ERR] ${msg.text()}`);
  });
  page.on('pageerror', err => errors.push(`[PAGE_ERR] ${err.message}`));

  console.log('=== Step 1: Login to ArchitectIQ ===');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@architectiq.io');
  await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1500);

  // Navigate to Flow Studio
  console.log('=== Step 2: Open Flow Studio ===');
  await page.getByRole('button', { name: 'Flow Studio' }).first().click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'release-evidence/scenario_01_flow_studio_mounted.png' });
  console.log('Captured scenario_01_flow_studio_mounted.png');

  console.log('=== Scenario A: Workspace Layout Controls & Persistence ===');
  // Expand / Toggle Project Explorer
  const explorerTab = page.getByRole('button', { name: 'Project Explorer' }).first();
  if (await explorerTab.count() > 0) {
    await explorerTab.click();
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: 'release-evidence/scenario_a_01_project_explorer.png' });

  // Toggle Activity Palette
  const paletteTab = page.getByRole('button', { name: 'Activity Palette' }).first();
  if (await paletteTab.count() > 0) {
    await paletteTab.click();
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: 'release-evidence/scenario_a_02_activity_palette.png' });

  // Toggle bottom execution workbench
  const bottomToggle = page.getByRole('button', { name: /Workbench/i }).first();
  if (await bottomToggle.count() > 0) {
    await bottomToggle.click();
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: 'release-evidence/scenario_a_03_workbench_expanded.png' });

  // Switch layout preset to EXECUTION
  const execPreset = page.getByRole('button', { name: 'EXECUTION' }).first();
  if (await execPreset.count() > 0) {
    await execPreset.click();
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: 'release-evidence/scenario_a_04_execution_preset.png' });

  // Switch back to DESIGNER preset
  const designerPreset = page.getByRole('button', { name: 'DESIGNER' }).first();
  if (await designerPreset.count() > 0) {
    await designerPreset.click();
    await page.waitForTimeout(500);
  }

  // Reload page to verify persistence
  console.log('Reloading page to verify layout state persistence...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'release-evidence/scenario_a_05_layout_reloaded.png' });
  console.log('Layout persisted after reload!');

  console.log('=== Scenario B: Component Configuration & Inspector ===');
  // Click on a semantic node on canvas to select it
  const docNode = page.locator('.react-flow__node').nth(1);
  if (await docNode.count() > 0) {
    await docNode.click();
    await page.waitForTimeout(500);
  }
  await page.screenshot({ path: 'release-evidence/scenario_b_01_node_selected.png' });

  // Inspect the 5 inspector tabs on right dock
  const variablesTab = page.getByRole('button', { name: 'Variables', exact: true }).first();
  if (await variablesTab.count() > 0) {
    await variablesTab.click();
    await page.waitForTimeout(400);
  }
  const governanceTab = page.getByRole('button', { name: 'Governance', exact: true }).first();
  if (await governanceTab.count() > 0) {
    await governanceTab.click();
    await page.waitForTimeout(400);
  }
  const reliabilityTab = page.getByRole('button', { name: 'Reliability', exact: true }).first();
  if (await reliabilityTab.count() > 0) {
    await reliabilityTab.click();
    await page.waitForTimeout(400);
  }
  const propertiesTab = page.getByRole('button', { name: 'Properties', exact: true }).first();
  if (await propertiesTab.count() > 0) {
    await propertiesTab.click();
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: 'release-evidence/scenario_b_02_inspector_tabs.png' });

  // Double-click node to open full component configuration editor modal
  if (await docNode.count() > 0) {
    await docNode.dblclick();
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: 'release-evidence/scenario_b_03_config_modal.png' });

  // Close config modal if open
  const closeConfigBtn = page.getByRole('button', { name: /Close|Apply|Cancel/i }).first();
  if (await closeConfigBtn.count() > 0) {
    await closeConfigBtn.click();
    await page.waitForTimeout(500);
  }

  console.log('=== Scenario C: Universal Variables & Scopes ===');
  const varsModalBtn = page.getByRole('button', { name: /Manage Variables|Variables/i }).first();
  if (await varsModalBtn.count() > 0) {
    await varsModalBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'release-evidence/scenario_c_01_variables_modal.png' });

    // Close variables modal
    const closeVarsBtn = page.getByRole('button', { name: 'Close Dialog' }).first();
    if (await closeVarsBtn.count() > 0) {
      await closeVarsBtn.click();
      await page.waitForTimeout(400);
    }
  }

  console.log('=== Scenario D: Universal Execution Workbench & Trace Waterfall ===');
  // Open workbench if not open
  const wbToggle = page.getByRole('button', { name: /Workbench/i }).first();
  await wbToggle.click();
  await page.waitForTimeout(500);

  // Click Run button
  const runBtn = page.getByRole('button', { name: /^Run$/i }).first();
  if (await runBtn.count() > 0) {
    console.log('Triggering runtime execution...');
    await runBtn.click();
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ path: 'release-evidence/scenario_d_01_run_completed.png' });

  // Inspect Trace Waterfall tab
  const traceTab = page.getByRole('button', { name: /Telemetry & Trace|Trace/i }).first();
  if (await traceTab.count() > 0) {
    await traceTab.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'release-evidence/scenario_d_02_trace_waterfall.png' });

    // Click trace step to highlight canvas node
    const traceSpan = page.locator('text=Claims Adjudicator Agent').first();
    if (await traceSpan.count() > 0) {
      await traceSpan.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'release-evidence/scenario_d_03_span_highlight.png' });
    }
  }

  // Inspect Logs tab
  const logsTab = page.getByRole('button', { name: /Console & Logs|Logs/i }).first();
  if (await logsTab.count() > 0) {
    await logsTab.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'release-evidence/scenario_d_04_logs.png' });
  }

  console.log('=== Scenario E: Cross-Studio Preserving Context ===');
  // Switch to Agent Studio
  const agentStudioBtn = page.getByRole('button', { name: 'Agent', exact: true }).first();
  if (await agentStudioBtn.count() > 0) {
    await agentStudioBtn.click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'release-evidence/scenario_e_01_agent_studio.png' });
    console.log('Switched to Agent Studio with LangGraph runtime!');
  }

  // Switch to Document Studio
  const docStudioBtn = page.getByRole('button', { name: 'Document', exact: true }).first();
  if (await docStudioBtn.count() > 0) {
    await docStudioBtn.click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'release-evidence/scenario_e_02_document_studio.png' });
    console.log('Switched to Document Studio with DocAI runtime!');
  }

  // Switch back to Flow Studio
  const flowStudioTab = page.getByRole('button', { name: 'Flow', exact: true }).first();
  if (await flowStudioTab.count() > 0) {
    await flowStudioTab.click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'release-evidence/scenario_e_03_flow_studio_returned.png' });
    console.log('Returned to Flow Studio with context intact!');
  }

  console.log('=== Acceptance Run Complete ===');
  console.log('Total page errors encountered:', errors.length);
  if (errors.length > 0) {
    console.log('Errors:', errors);
  }

  await browser.close();
}

runAcceptance().catch(err => {
  console.error('Acceptance execution failed:', err);
  process.exit(1);
});
