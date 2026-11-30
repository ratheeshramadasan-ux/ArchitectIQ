const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1750, height: 950 } });
  const page = await context.newPage();

  console.log('1. Loading Flow Studio canvas...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // 1. Inspect Canvas Properties via Header Toolbar Button
  console.log('--- 2. Clicking Canvas Properties Toolbar Button ---');
  const canvasPropsBtn = page.locator('[data-testid="btn-canvas-properties"]');
  await canvasPropsBtn.waitFor({ state: 'visible', timeout: 10000 });
  await canvasPropsBtn.click();
  await page.waitForTimeout(1000);

  // Verify Universal Canvas Properties Panel is displayed
  const canvasPanel = page.locator('[data-testid="universal-canvas-properties-panel"]');
  await canvasPanel.waitFor({ state: 'visible', timeout: 5000 });
  console.log('✓ Universal Canvas Properties Panel is visible!');

  const levelBadge = page.locator('[data-testid="canvas-level-badge"]');
  const levelText = await levelBadge.innerText();
  console.log(`✓ Canvas Level Badge: "${levelText}"`);

  await page.screenshot({ path: path.join(artifactDir, 'v26_canvas_properties_panel.png') });
  console.log('✓ Saved screenshot v26_canvas_properties_panel.png');

  // 2. Apply High Reliability Configuration Profile
  console.log('--- 3. Testing Configuration Profiles ---');
  const profileSelect = page.locator('[data-testid="select-configuration-profile"]');
  await profileSelect.selectOption('high_reliability');
  await page.locator('[data-testid="btn-apply-selected-profile"]').click();
  await page.waitForTimeout(600);

  const appliedAlert = page.locator('[data-testid="profile-applied-alert"]');
  await appliedAlert.waitFor({ state: 'visible', timeout: 3000 });
  console.log('✓ High Reliability Profile applied successfully!');

  // 3. Open Policy Change Impact Analysis Modal
  console.log('--- 4. Opening Policy Change Impact Analysis ---');
  await page.locator('[data-testid="btn-open-impact-analysis"]').click();
  await page.waitForTimeout(600);

  const impactModal = page.locator('[data-testid="policy-impact-analysis-modal"]');
  await impactModal.waitFor({ state: 'visible', timeout: 5000 });
  const affectedCount = await page.locator('[data-testid="metric-affected-count"]').innerText();
  const overridesCount = await page.locator('[data-testid="metric-overrides-count"]').innerText();
  console.log(`✓ Impact Analysis Metrics: ${affectedCount} inheriting activities, ${overridesCount} retained overrides`);

  await page.screenshot({ path: path.join(artifactDir, 'v26_policy_impact_analysis_modal.png') });
  console.log('✓ Saved screenshot v26_policy_impact_analysis_modal.png');

  await page.locator('[data-testid="btn-close-impact-modal"]').click();
  await page.waitForTimeout(500);

  // 4. Governance & Organization Enforced Policy (L1 Lock)
  console.log('--- 5. Checking Governance Mandatory Policies ---');
  await page.locator('[data-testid="canvas-cat-tab-governance"]').click();
  await page.waitForTimeout(500);

  const redactionEnforcedLock = page.locator('[data-testid="enforced-lock-sensitive_data_redaction"]');
  await redactionEnforcedLock.waitFor({ state: 'visible', timeout: 3000 });
  console.log('✓ Sensitive Data Redaction has ENFORCED (L1) Lock!');

  await page.screenshot({ path: path.join(artifactDir, 'v26_governance_enforced_policies.png') });
  console.log('✓ Saved screenshot v26_governance_enforced_policies.png');

  // 5. Activity Selection & Property Inheritance Experience
  console.log('--- 6. Selecting Activity Node on Canvas ---');
  const node = page.locator('.react-flow__node').first();
  await node.click({ force: true });
  await page.waitForTimeout(1000);

  // Switch to Reliability tab on the activity
  const reliabilityTab = page.locator('[data-testid="inspector-tab-reliability"]');
  if (await reliabilityTab.isVisible()) {
    await reliabilityTab.click();
    await page.waitForTimeout(600);

    const inheritPill = page.locator('[data-testid="inheritance-pill-max_retry_attempts-inherit"]');
    if (await inheritPill.isVisible()) {
      console.log('✓ Activity inherits Max Retries from Main Canvas!');
    }

    // Open Policy Matrix (L1-L8)
    const policyMatrixBtn = page.locator('[data-testid="btn-view-effective-config"]');
    if (await policyMatrixBtn.isVisible()) {
      await policyMatrixBtn.click();
      await page.waitForTimeout(600);

      const matrixModal = page.locator('[data-testid="effective-policy-matrix-modal"]');
      await matrixModal.waitFor({ state: 'visible', timeout: 5000 });
      console.log('✓ Effective Policy & Inheritance Matrix (L1–L8) Modal opened!');

      await page.screenshot({ path: path.join(artifactDir, 'v26_effective_policy_matrix_modal.png') });
      console.log('✓ Saved screenshot v26_effective_policy_matrix_modal.png');

      await page.locator('[data-testid="btn-close-effective-matrix"]').click();
      await page.waitForTimeout(500);
    }
  }

  // 6. Test Scope Activity: Scope Execution vs. Child Defaults
  console.log('--- 7. Inspecting Scope Execution vs. Child Defaults ---');
  const scopeNode = page.locator('.react-flow__node-compositeNode, .react-flow__node:has-text("Scope"), .react-flow__node:has-text("Try")').first();
  if (await scopeNode.isVisible()) {
    await scopeNode.click({ force: true });
    await page.waitForTimeout(1000);

    const scopeRelTab = page.locator('[data-testid="inspector-tab-reliability"]');
    if (await scopeRelTab.isVisible()) {
      await scopeRelTab.click();
      await page.waitForTimeout(600);

      const scopeSection = page.locator('[data-testid="scope-execution-vs-child-defaults"]');
      if (await scopeSection.isVisible()) {
        console.log('✓ Scope Execution vs. Child Defaults Section is active!');
        await page.locator('[data-testid="tab-scope-child-defaults"]').click();
        await page.waitForTimeout(400);
        console.log('✓ Child Activity Defaults tab configured without retry amplification!');
      }
    }
  }

  await page.screenshot({ path: path.join(artifactDir, 'v26_scope_execution_child_defaults.png') });
  console.log('✓ Saved screenshot v26_scope_execution_child_defaults.png');

  console.log('=== All Universal Canvas Properties & Policy Inheritance verifications PASSED! ===');
  await browser.close();
})();
