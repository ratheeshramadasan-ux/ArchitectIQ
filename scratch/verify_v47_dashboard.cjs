const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== STARTING PLAYWRIGHT VERIFICATION: ARCHITECTIQ V4.7 ENTERPRISE DASHBOARD & NAVIGATION ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2000);
    }

    const wfBtn = await page.waitForSelector('button:has-text("Workspaces & Folders"), a:has-text("Workspaces & Folders"), div:has-text("Workspaces & Folders")', { timeout: 6000 });
    if (wfBtn) {
      await wfBtn.click();
      await page.waitForTimeout(1500);
    }

    console.log('Step 1: Verifying All 6 Master Navigation Tabs');
    const masterTabs = [
      'master-tab-overview',
      'master-tab-dashboard',
      'master-tab-resources',
      'master-tab-execution-operations',
      'master-tab-observability-diagnostics',
      'master-tab-governance'
    ];

    for (const tabId of masterTabs) {
      const tabEl = await page.waitForSelector(`[data-testid="${tabId}"]`, { timeout: 5000 });
      const text = await tabEl.innerText();
      console.log(`  -> Found Master Tab: ${tabId} (${text.trim()})`);
    }

    // Step 2: Open Dashboard -> Executive View
    console.log('Step 2: Testing Dashboard -> Executive View');
    await page.click('[data-testid="master-tab-dashboard"]');
    await page.waitForTimeout(1500);

    const execCard = await page.waitForSelector('.v47-kpi-card', { timeout: 5000 });
    const kpiCount = await page.$$eval('.v47-kpi-card', els => els.length);
    console.log(`  -> Verified ${kpiCount} Glass KPI Cards rendered`);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_01_dashboard_executive.png') });
    console.log('  -> Saved screenshot: aiq_v47_01_dashboard_executive.png');

    // Step 3: Test Dashboard -> Execution Analytics
    console.log('Step 3: Testing Dashboard -> Execution Analytics');
    await page.click('button:has-text("Execution Analytics")');
    await page.waitForTimeout(1500);

    await page.waitForSelector('text=Service Level Agreement', { timeout: 8000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_02_dashboard_execution_analytics.png') });
    console.log('  -> Saved screenshot: aiq_v47_02_dashboard_execution_analytics.png');

    // Step 4: Test Dashboard -> Runtime & Capacity
    console.log('Step 4: Testing Dashboard -> Runtime & Capacity');
    await page.click('[data-testid="subnav-dashboard-runtime-capacity"]');
    await page.waitForTimeout(1500);

    await page.waitForSelector('text=Runtime Fleet & Capacity Management', { timeout: 8000 });
    const inspectBtn = await page.$('button:has-text("Inspect")');
    if (inspectBtn) {
      await inspectBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_03_dashboard_runtime_capacity.png') });
      console.log('  -> Saved screenshot with Worker Diagnostic Modal: aiq_v47_03_dashboard_runtime_capacity.png');
      const closeBtn = await page.$('button:has-text("Close Diagnostic")');
      if (closeBtn) await closeBtn.click();
    }

    // Step 5: Test Dashboard -> Process View
    console.log('Step 5: Testing Dashboard -> Process View');
    await page.click('[data-testid="subnav-dashboard-process-view"]');
    await page.waitForTimeout(1500);

    await page.waitForSelector('text=Business Process & Workflow Topology', { timeout: 8000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_04_dashboard_process_view.png') });
    console.log('  -> Saved screenshot: aiq_v47_04_dashboard_process_view.png');

    // Step 6: Test Dashboard -> Reports
    console.log('Step 6: Testing Dashboard -> Reporting Center');
    await page.click('[data-testid="subnav-dashboard-reports"]');
    await page.waitForTimeout(1500);

    await page.waitForSelector('.v47-reporting-container', { timeout: 8000 });
    const repItems = await page.$$eval('.v47-reporting-container table tr', els => els.length);
    console.log(`  -> Report preview data rows rendered: ${repItems}`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_05_dashboard_reports.png') });
    console.log('  -> Saved screenshot: aiq_v47_05_dashboard_reports.png');

    // Step 7: Test Execution & Operations -> Triggers
    console.log('Step 7: Testing Execution & Operations -> Triggers');
    await page.click('[data-testid="master-tab-execution-operations"]');
    await page.waitForTimeout(1000);
    await page.click('[data-testid="subnav-triggers"]');
    await page.waitForTimeout(1000);

    await page.waitForSelector('text=Trigger Management & Event Bindings', { timeout: 5000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_06_execution_operations_triggers.png') });
    console.log('  -> Saved screenshot: aiq_v47_06_execution_operations_triggers.png');

    // Step 8: Test Observability & Diagnostics -> Archive & Audit
    console.log('Step 8: Testing Observability & Diagnostics');
    await page.click('[data-testid="master-tab-observability-diagnostics"]');
    await page.waitForTimeout(1000);

    // Archive sub-view
    await page.click('[data-testid="subnav-archive"]');
    await page.waitForTimeout(1000);
    await page.waitForSelector('text=Retention & Lifecycle Archival Management', { timeout: 5000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_07_observability_archive.png') });
    console.log('  -> Saved screenshot: aiq_v47_07_observability_archive.png');

    // Audit sub-view
    await page.click('[data-testid="subnav-audit"]');
    await page.waitForTimeout(1000);
    await page.waitForSelector('text=Tamper-Evident Audit Ledger', { timeout: 5000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_08_observability_audit.png') });
    console.log('  -> Saved screenshot: aiq_v47_08_observability_audit.png');

    console.log('=== PLAYWRIGHT VERIFICATION SUITE COMPLETED 100% SUCCESSFULLY! ===');
  } catch (err) {
    console.error('Playwright verification error:', err);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v47_error_debug.png') });
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
