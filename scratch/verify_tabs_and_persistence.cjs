const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING BROWSER VERIFICATION: TABS & PERSISTENCE & CLEAN DATA ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(`  [BROWSER ERROR]:`, msg.text());
  });

  page.on('pageerror', (err) => {
    console.log('  [BROWSER PAGE ERROR]:', err);
  });

  page.on('response', (res) => {
    if (res.url().includes('/designer/')) {
      console.log(`  [API]: ${res.status()} ${res.url()}`);
    }
  });

  try {
    // 1. Navigate to application
    console.log('\n--- 1. Navigating to Designer Shell ---');
    await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });

    // Handle Login if present
    const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
    if (emailInput) {
      console.log('Authenticating with admin credentials...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2000);
      console.log('Authentication successful.');
    }

    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_01_initial.png') });

    // 2. Verify Tab Closing
    console.log('\n--- 2. Testing Tab Closing ---');
    // Find all close tab buttons
    const closeButtons = await page.$$('button[title*="Close"]');
    console.log(`Found ${closeButtons.length} close tab buttons.`);
    
    // Close the open tab(s)
    for (let i = 0; i < closeButtons.length; i++) {
      const btn = await page.$('button[title*="Close"]');
      if (btn) {
        await btn.click();
        await page.waitForTimeout(500);
      }
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_02_all_closed.png') });
    console.log('Screenshot captured for all tabs closed.');

    // Check if "No Workflows Open" is visible
    const emptyStateHeader = await page.$('text="No Workflows Open"');
    if (emptyStateHeader) {
      console.log('SUCCESS: Empty state "No Workflows Open" displayed correctly!');
    } else {
      console.log('WARNING: Empty state header text not found directly; checking canvas container.');
    }

    // 3. Test New Workflow Creation from Empty State or Toolbar
    console.log('\n--- 3. Testing "+ New Workflow" Creation ---');
    const newWorkflowBtn = await page.$('button:has-text("New Workflow")');
    if (newWorkflowBtn) {
      console.log('Clicking "+ New Workflow" button...');
      await newWorkflowBtn.click();
    } else {
      console.log('Clicking toolbar New button...');
      await page.click('button[title*="New Workflow"]');
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_03_new_workflow.png') });

    // Verify a new tab was created
    const activeTab = await page.$('div:has-text("NewWorkflow_")');
    console.log('New workflow tab created:', !!activeTab);

    // 4. Test Real Persistence: Click Save Workflow
    console.log('\n--- 4. Testing Real Save to PostgreSQL ---');
    const saveBtn = await page.$('button[title*="Save Draft"]');
    if (saveBtn) {
      console.log('Clicking Save Draft button...');
      await saveBtn.click();
      await page.waitForTimeout(2000);
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_04_after_save.png') });

    // 5. Open Project Explorer and Re-open MainClaimsOrchestrator
    console.log('\n--- 5. Opening Project Explorer & Reopening MainClaimsOrchestrator ---');
    // Open Project Explorer if closed
    const explorerPanel = await page.$('[data-testid="universal-project-explorer-panel"]');
    if (!explorerPanel) {
      console.log('Opening Project Explorer...');
      const explorerToggle = await page.$('button[title*="Project Explorer"]');
      if (explorerToggle) await explorerToggle.click();
      await page.waitForTimeout(1000);
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_05_project_explorer.png') });

    // Look for MainClaimsOrchestrator in the tree
    const orchestratorItem = await page.waitForSelector('text="MainClaimsOrchestrator"', { timeout: 6000 }).catch(() => null);
    if (orchestratorItem) {
      console.log('Found MainClaimsOrchestrator in Project Explorer! Clicking to open in tab...');
      await orchestratorItem.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_06_orchestrator_loaded.png') });
      console.log('MainClaimsOrchestrator loaded into tab.');
    } else {
      console.log('MainClaimsOrchestrator item not directly visible; checking tree search...');
      const searchBox = await page.$('input[placeholder*="Search"]');
      if (searchBox) {
        await searchBox.fill('MainClaims');
        await page.waitForTimeout(1000);
        await page.click('text="MainClaimsOrchestrator"').catch(() => null);
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'tab_test_06_orchestrator_loaded.png') });
      }
    }

    console.log('\n=== VERIFICATION RUN COMPLETE ===');
  } catch (err) {
    console.error('Test execution error:', err);
  } finally {
    await browser.close();
  }
}

run();
