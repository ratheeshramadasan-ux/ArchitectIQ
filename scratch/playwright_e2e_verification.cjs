const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/');

  // 1. Sign in as ratheesh.ramadasan@gmail.com
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
  if (emailInput) {
    console.log('Logging in as ratheesh.ramadasan@gmail.com...');
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Sid6554*');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }

  // 2. Navigate to Workspaces & Folders
  const wfBtn = await page.waitForSelector('[data-testid="nav-workspaces-folders"]', { timeout: 8000 }).catch(async () => {
    return await page.waitForSelector('button:has-text("Workspaces")', { timeout: 4000 });
  });
  if (wfBtn) {
    await wfBtn.click();
    await page.waitForTimeout(2000);
  }

  // 3. Select Citibank Global tenant
  const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 }).catch(() => null);
  if (orgSelect) {
    const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    const citiOrg = orgOptions.find(o => o.text.includes('Citibank'));
    if (citiOrg) {
      await orgSelect.selectOption(citiOrg.value);
      await page.waitForTimeout(2000);
    }
  }

  console.log('1. Select Trade Finance folder...');
  const tfNode = await page.waitForSelector('.v44-tree-node:has-text("Trade Finance")', { timeout: 5000 });
  await tfNode.click();
  await page.waitForTimeout(1000);

  // 4. Open Operations master tab and capture segregated clusters
  console.log('2. Open Operations tab...');
  const opsTab = await page.waitForSelector('[data-testid="master-tab-operations"]', { timeout: 5000 });
  await opsTab.click();
  await page.waitForTimeout(1000);

  const opsNavScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_42_operations_segregated_navigation.png');
  await page.screenshot({ path: opsNavScreenshot });
  console.log('Saved:', opsNavScreenshot);

  // 5. Click Metrics & Health under Observe & Diagnose
  console.log('3. Open Metrics & Health...');
  const metricsBtn = await page.waitForSelector('[data-testid="subnav-metrics-health"]', { timeout: 5000 });
  await metricsBtn.click();
  await page.waitForTimeout(1000);

  const metricsScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_43_metrics_and_health_view.png');
  await page.screenshot({ path: metricsScreenshot });
  console.log('Saved:', metricsScreenshot);

  // 6. Click Cost & Capacity under Run & Manage
  console.log('4. Open Cost & Capacity...');
  const costBtn = await page.waitForSelector('[data-testid="subnav-cost-capacity"]', { timeout: 5000 });
  await costBtn.click();
  await page.waitForTimeout(1000);

  const costScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_44_cost_and_capacity_view.png');
  await page.screenshot({ path: costScreenshot });
  console.log('Saved:', costScreenshot);

  // 7. Click Governance -> Audit Logs
  console.log('5. Open Governance -> Audit Logs...');
  const govTab = await page.waitForSelector('[data-testid="master-tab-governance"]', { timeout: 5000 });
  await govTab.click();
  await page.waitForTimeout(1000);

  const auditBtn = await page.waitForSelector('[data-testid="subnav-audit-logs"]', { timeout: 5000 });
  await auditBtn.click();
  await page.waitForTimeout(1000);

  const auditScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_45_audit_logs_under_governance.png');
  await page.screenshot({ path: auditScreenshot });
  console.log('Saved:', auditScreenshot);

  // 8. Open Folder Settings for Trade Finance
  console.log('6. Open Folder Settings for Trade Finance...');
  const settingsBtn = await page.waitForSelector('[data-testid="middle-header-folder-settings-btn"]', { timeout: 5000 });
  await settingsBtn.click();
  await page.waitForTimeout(1500);

  const parentSettingsScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_46_parent_folder_settings_general.png');
  await page.screenshot({ path: parentSettingsScreenshot });
  console.log('Saved:', parentSettingsScreenshot);

  // 9. Inspect Inheritance tab in Folder Settings
  console.log('7. Open Inheritance Matrix Tab...');
  const inheritTab = await page.waitForSelector('[data-testid="settings-tab-inheritance"]', { timeout: 5000 });
  await inheritTab.click();
  await page.waitForTimeout(1200);

  const inheritanceScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_47_folder_settings_inheritance_matrix.png');
  await page.screenshot({ path: inheritanceScreenshot });
  console.log('Saved:', inheritanceScreenshot);

  // 10. Inspect Lifecycle & Protection tab with live impact analysis
  console.log('8. Open Lifecycle & Protection Tab...');
  const lifecycleTab = await page.waitForSelector('[data-testid="settings-tab-lifecycle"]', { timeout: 5000 });
  await lifecycleTab.click();
  await page.waitForTimeout(1200);

  const lifecycleScreenshot = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_48_folder_settings_lifecycle_impact.png');
  await page.screenshot({ path: lifecycleScreenshot });
  console.log('Saved:', lifecycleScreenshot);

  // Close Settings modal
  const closeSettingsBtn = await page.waitForSelector('[data-testid="close-folder-settings-btn"]', { timeout: 5000 });
  await closeSettingsBtn.click();
  await page.waitForTimeout(800);

  console.log('Playwright E2E verification completed successfully.');
  await browser.close();
})();
