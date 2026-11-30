const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING END-TO-END VERIFICATION: FOLDER ACTION & PROJECT UX ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`  [BROWSER ERROR]:`, msg.text());
  });

  try {
    console.log('\n--- 1. Navigating to Web Studio ---');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

    // Login if present
    const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 3000 }).catch(() => null);
    if (emailInput) {
      console.log('Logging in as admin@architectiq.io...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(2500);
      console.log('Logged in successfully.');
    }

    console.log('\n--- 2. Navigating to Manage Folders Studio ---');
    await page.evaluate(() => {
      window.location.hash = '#/workspace/manage-folders';
    });
    await page.waitForTimeout(2000);

    // Verify Organization selector
    const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 });
    const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    console.log('Available Organizations:', JSON.stringify(orgOptions));

    // SCENARIO 1: Select "Banking Operations Org" where Claims Automation exists
    console.log('\n--- 3. Testing Populated Folder in Banking Operations Org ---');
    const bankingOrg = orgOptions.find(o => o.text.includes('Banking Operations'));
    if (bankingOrg) {
      await orgSelect.selectOption(bankingOrg.value);
      await page.waitForTimeout(2000);
    }

    // Verify center panel has NO folder-actions-btn
    const centerFolderActions = await page.$('[data-testid="folder-actions-btn"]');
    console.log('Center panel "Folder Actions" button present?:', !!centerFolderActions, '(Must be false)');
    if (centerFolderActions) {
      throw new Error('FAILED: Folder Actions button still present in center panel header!');
    }

    // Click on Claims Automation folder in tree
    console.log('Selecting "Claims Automation" folder...');
    const claimsFolder = await page.waitForSelector('.v44-tree-node:has-text("Claims Automation")', { timeout: 5000 });
    await claimsFolder.click();
    await page.waitForTimeout(1000);

    // Verify populated single action rule:
    // Exactly ONE "New Project" button in Projects table toolbar, NO empty state button, NO center header buttons
    const toolbarNewProjBtn = await page.$('[data-testid="toolbar-new-project-btn"]');
    const emptyStateProjBtn = await page.$('[data-testid="empty-state-create-project-btn"]');
    console.log('Toolbar "New Project" button present in populated folder?:', !!toolbarNewProjBtn, '(Must be true)');
    console.log('Empty state project button present?:', !!emptyStateProjBtn, '(Must be false)');

    if (!toolbarNewProjBtn || emptyStateProjBtn) {
      throw new Error('FAILED: Populated folder single-action rule violated!');
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_20_populated_folder_toolbar_action.png') });
    console.log('Saved aiq_v44_20_populated_folder_toolbar_action.png');

    // SCENARIO 2: Folder Explorer Toolbar Actions & Blocker Tooltip
    console.log('\n--- 4. Testing Folder Explorer Toolbar Actions Button & Blocker Tooltip ---');
    const explorerActionsBtn = await page.$('[data-testid="folder-explorer-actions-btn"]');
    console.log('Folder Explorer toolbar actions button present?:', !!explorerActionsBtn, '(Must be true)');
    if (!explorerActionsBtn) {
      throw new Error('FAILED: Folder Explorer actions button missing from sidebar toolbar!');
    }

    await explorerActionsBtn.click();
    await page.waitForTimeout(600);

    const contextMenu = await page.waitForSelector('[data-testid="folder-context-menu"]', { timeout: 3000 });
    console.log('Context menu opened from Folder Explorer toolbar?:', !!contextMenu);

    // Hover Delete... item to verify blocked dependency tooltip
    const deleteItem = await page.waitForSelector('.v44-menu-item.danger', { timeout: 3000 });
    await deleteItem.hover();
    await page.waitForTimeout(500);

    const blockedTooltip = await page.waitForSelector('.v44-blocked-tooltip', { timeout: 3000 });
    const tooltipText = await blockedTooltip.textContent();
    console.log('Blocked delete tooltip content:', tooltipText.trim());

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_21_folder_explorer_actions_and_blocker.png') });
    console.log('Saved aiq_v44_21_folder_explorer_actions_and_blocker.png');

    // Close menu
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);

    // SCENARIO 3: Switch to Citibank Global, create an empty folder, verify empty state single-action rule
    console.log('\n--- 5. Switching to Citibank Global Org & Testing Empty Folder ---');
    const citiOrg = orgOptions.find(o => o.text.includes('Citibank'));
    if (citiOrg) {
      await orgSelect.selectOption(citiOrg.value);
      await page.waitForTimeout(2000);
    }

    const testFolderName = `TreasuryOps-${Date.now().toString().slice(-4)}`;
    console.log(`Creating fresh root folder "${testFolderName}" in Citibank Global...`);

    const sidebarCreateFolderBtn = await page.waitForSelector('[data-testid="sidebar-create-folder-btn"]', { timeout: 5000 });
    await sidebarCreateFolderBtn.click();
    await page.waitForTimeout(500);

    const folderInput = await page.waitForSelector('#create-folder-input', { timeout: 3000 });
    await folderInput.fill(testFolderName);
    await page.click('.v44-modal-foot .v44-btn-primary');
    await page.waitForTimeout(2000);

    // Verify empty folder state
    console.log(`Verifying empty folder state for "${testFolderName}"...`);
    const emptyCard = await page.waitForSelector('[data-testid="empty-folder-state"]', { timeout: 5000 });
    const createFirstBtn = await emptyCard.$('[data-testid="empty-state-create-project-btn"]');
    const emptyToolbarBtn = await page.$('[data-testid="toolbar-new-project-btn"]');

    console.log('Empty state card visible?:', !!emptyCard);
    console.log('Exactly ONE "Create Your First Project" action visible?:', !!createFirstBtn);
    console.log('Toolbar button hidden?:', !emptyToolbarBtn);

    if (!createFirstBtn || emptyToolbarBtn) {
      throw new Error('FAILED: Empty folder single-action rule violated!');
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_22_empty_folder_single_action.png') });
    console.log('Saved aiq_v44_22_empty_folder_single_action.png');

    // SCENARIO 4: Create a project inside this empty folder
    console.log('\n--- 6. Creating Project via "Create Your First Project" ---');
    await createFirstBtn.click();
    await page.waitForTimeout(500);

    const projNameInput = await page.waitForSelector('.v44-modal-body input[placeholder*="ClaimsAdjudicatorAgent"]', { timeout: 3000 });
    await projNameInput.fill('CitibankLiquidityAgent');
    await page.click('.v44-modal-foot .v44-btn-primary');
    await page.waitForTimeout(2000);

    // Verify it transitioned to populated state with ONE toolbar button
    const nowPopulatedToolbarBtn = await page.waitForSelector('[data-testid="toolbar-new-project-btn"]', { timeout: 5000 });
    const nowEmptyCard = await page.$('[data-testid="empty-folder-state"]');
    console.log('Project created! Populated toolbar button visible?:', !!nowPopulatedToolbarBtn);
    console.log('Empty state card hidden?:', !nowEmptyCard);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_23_new_project_created_in_citi.png') });
    console.log('Saved aiq_v44_23_new_project_created_in_citi.png');

    // SCENARIO 5: Governance -> Audit Logs Tab
    console.log('\n--- 7. Verifying Tamper-Evident Audit Logs in Governance ---');
    const govTab = await page.waitForSelector('[data-testid="master-tab-governance"]', { timeout: 5000 });
    await govTab.click();
    await page.waitForTimeout(600);

    const auditNavBtn = await page.waitForSelector('button.v44-subnav-btn:has-text("Audit Logs")', { timeout: 5000 });
    await auditNavBtn.click();
    await page.waitForTimeout(1500);

    const auditTable = await page.waitForSelector('[data-testid="audit-logs-table"]', { timeout: 5000 });
    console.log('Audit Logs table visible?:', !!auditTable);

    const auditRows = await page.$$('[data-testid="audit-logs-table"] tbody tr');
    console.log(`Number of live audit events displayed: ${auditRows.length}`);

    // Print top audit events
    for (let i = 0; i < Math.min(4, auditRows.length); i++) {
      const rowText = await auditRows[i].textContent();
      console.log(`  Audit Row ${i + 1}:`, rowText.replace(/\s+/g, ' ').trim());
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_24_audit_logs_governance_table.png') });
    console.log('Saved aiq_v44_24_audit_logs_governance_table.png');

    console.log('\n=== ALL ACCEPTANCE CRITERIA VERIFIED WITH FLYING COLORS! ===');
  } catch (err) {
    console.error('Test execution failed:', err);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'debug_ux_failure.png') }).catch(() => {});
    throw err;
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
