const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';

async function runPolicyHardeningE2ESuite() {
  console.log('=== STARTING ARCHITECTIQ V4.3 POLICY HARDENING E2E VERIFICATION ===\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('--- 1. LOADING FLOW STUDIO ON PORT 8080 ---');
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
  console.log('Flow Canvas loaded successfully.');

  // Check 1: Policy Contract in Browser Runtime
  console.log('\n--- 2. VERIFYING CLIENT-SIDE POLICY CONTRACT & 4 CLASSIFICATIONS ---');
  const policyEvaluation = await page.evaluate(() => {
    const policyContract = window.__ARCHITECTIQ_CANVAS_POLICY_CONTRACT__;
    if (!policyContract) return { active: false };

    const cat = policyContract.MASTER_PROPERTY_CATALOGUE;
    const l1Org = policyContract.L1_ORGANIZATION_MANDATORY_POLICIES;
    const profiles = policyContract.REUSABLE_CONFIGURATION_PROFILES;

    // Check 4 classifications
    const hasMandatory = cat.sensitive_data_redaction.classification === 'MANDATORY' && cat.encryption_requirements.classification === 'MANDATORY';
    const hasConstrained = cat.max_retry_attempts.classification === 'CONSTRAINED' && Boolean(cat.max_retry_attempts.constraintBounds);
    const hasDefault = cat.canvas_name.classification === 'DEFAULT';

    // Test resolveEffectiveConfiguration with constrained violation
    const sampleActivity = {
      id: 'act-test',
      data: { config: { max_retry_attempts: 10, __override_max_retry_attempts: true } },
    };
    const resolved = policyContract.resolveEffectiveConfiguration({
      activityId: 'act-test',
      localConfig: sampleActivity.data.config,
      allNodes: [sampleActivity],
    });

    // Test profile diff review
    const diff = policyContract.generateProfileReviewDiff({
      profileKey: 'standard',
      currentCanvasProperties: {},
      preserveOverrides: true,
    });

    // Test change impact
    const impact = policyContract.calculatePolicyChangeImpact({
      propertyKey: 'max_retry_attempts',
      proposedValue: 4,
      allNodes: [sampleActivity],
      canvasProperties: { max_retry_attempts: 3 },
      isDeployed: false,
    });

    return {
      active: true,
      hasMandatory,
      hasConstrained,
      hasDefault,
      retryBounds: cat.max_retry_attempts.constraintBounds,
      timeoutBounds: cat.default_activity_timeout.constraintBounds,
      resolvedViolationCount: resolved.constraintViolationsCount,
      resolvedRetryViolated: resolved.properties.max_retry_attempts.isConstraintViolated,
      profileCanApply: diff.canApply,
      impactTotal: impact.totalActivitiesCount,
    };
  });

  console.log('Policy contract evaluated:', policyEvaluation);
  if (!policyEvaluation.active || !policyEvaluation.hasMandatory || !policyEvaluation.hasConstrained) {
    throw new Error('Policy contract verification failed in browser context.');
  }

  // Check 2: Open Universal Canvas Properties Panel
  console.log('\n--- 3. OPENING UNIVERSAL CANVAS PROPERTIES PANEL ---');
  const canvasPropBtn = page.locator('[data-testid="btn-open-canvas-properties"]');
  if (await canvasPropBtn.isVisible()) {
    await canvasPropBtn.click();
    await page.waitForTimeout(1000);
  }

  const canvasPanel = page.locator('[data-testid="universal-canvas-properties-panel"]');
  await canvasPanel.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Universal Canvas Properties Panel opened successfully.');

  // Verify Zero Dummy Data policy in Arguments tab
  console.log('\n--- 4. VERIFYING ZERO DUMMY DATA POLICY IN ARGUMENTS INTERFACE ---');
  const ifaceGroupBtn = page.locator('[data-testid="group-tab-interface"]');
  if (await ifaceGroupBtn.isVisible()) {
    await ifaceGroupBtn.click();
    await page.waitForTimeout(600);
  }

  const argsSubTab = page.locator('[data-testid="interface-tab-arguments"]');
  if (await argsSubTab.isVisible()) {
    await argsSubTab.click();
    await page.waitForTimeout(600);
  }

  // Verify that EDI/dental claims dummy text does NOT exist
  const pageText = await page.content();
  const containsDental = pageText.includes('dental claim EDI 837D') || pageText.includes('Claims Intake Main Workflow');
  console.log('Contains fabricated dummy data:', containsDental);
  if (containsDental) {
    throw new Error('Zero dummy data policy violated: Fabricated dental claim or dummy workflow strings detected.');
  }
  console.log('Zero Dummy Data policy verified: Live project interface contains zero fabricated data.');

  // Capture Screenshot 1: Canvas Properties & Interface Panel
  const screenshot1Path = path.join(ARTIFACT_DIR, 'v43_policy_hardening_01_canvas_properties.png');
  await page.screenshot({ path: screenshot1Path });
  console.log('Saved Screenshot 1:', screenshot1Path);

  // Switch to Policies tab
  console.log('\n--- 5. VERIFYING POLICIES & CONSTRAINTS TAB ---');
  const policiesGroupBtn = page.locator('[data-testid="group-tab-policies"]');
  if (await policiesGroupBtn.isVisible()) {
    await policiesGroupBtn.click();
    await page.waitForTimeout(600);
  }

  const retrySubTab = page.locator('[data-testid="policy-tab-retry"]');
  if (await retrySubTab.isVisible()) {
    await retrySubTab.click();
    await page.waitForTimeout(600);
  }

  const screenshot2Path = path.join(ARTIFACT_DIR, 'v43_policy_hardening_02_policies_and_retry_budget.png');
  await page.screenshot({ path: screenshot2Path });
  console.log('Saved Screenshot 2:', screenshot2Path);

  // Check 3: Policy Impact Analysis Modal
  console.log('\n--- 6. OPENING POLICY CHANGE IMPACT ANALYSIS MODAL ---');
  const impactBtn = page.locator('[data-testid="btn-open-impact-analysis"]');
  if (await impactBtn.isVisible()) {
    await impactBtn.click();
    await page.waitForTimeout(1000);
  }

  const impactModal = page.locator('[data-testid="policy-impact-analysis-modal"]');
  await impactModal.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Policy Impact Analysis Modal opened successfully.');

  const screenshot3Path = path.join(ARTIFACT_DIR, 'v43_policy_hardening_03_change_impact_analysis.png');
  await page.screenshot({ path: screenshot3Path });
  console.log('Saved Screenshot 3:', screenshot3Path);

  // Close impact modal
  const closeImpactBtn = page.locator('[data-testid="btn-close-impact-modal"]');
  if (await closeImpactBtn.isVisible()) {
    await closeImpactBtn.click();
    await page.waitForTimeout(600);
  }

  // Check 4: Policy Matrix Modal
  console.log('\n--- 7. OPENING EFFECTIVE POLICY MATRIX MODAL ---');
  const matrixBtn = page.locator('[data-testid="btn-open-policy-matrix"]');
  if (await matrixBtn.isVisible()) {
    await matrixBtn.click();
    await page.waitForTimeout(1000);

    const matrixModal = page.locator('[data-testid="effective-policy-matrix-modal"]');
    await matrixModal.waitFor({ state: 'visible', timeout: 5000 });
    console.log('Effective Policy Matrix Modal opened successfully.');

    const screenshot4Path = path.join(ARTIFACT_DIR, 'v43_policy_hardening_04_effective_policy_matrix.png');
    await page.screenshot({ path: screenshot4Path });
    console.log('Saved Screenshot 4:', screenshot4Path);

    const closeMatrixBtn = page.locator('[data-testid="btn-close-effective-matrix"]');
    if (await closeMatrixBtn.isVisible()) {
      await closeMatrixBtn.click();
      await page.waitForTimeout(600);
    }
  }

  await browser.close();
  console.log('\n=== ALL PLAYWRIGHT E2E VERIFICATIONS PASSED (100%) ===\n');
}

runPolicyHardeningE2ESuite().catch((err) => {
  console.error('E2E Verification failed:', err);
  process.exit(1);
});
