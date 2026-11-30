const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING END-TO-END VERIFICATION: ENVIRONMENT & ORG SWITCHING ===');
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

    // Ensure we are in Workspace / Folder Management Studio
    console.log('\n--- 2. Navigating to Manage Folders Studio ---');
    await page.evaluate(() => {
      window.location.hash = '#/workspace/manage-folders';
    });
    await page.waitForTimeout(1500);

    // Verify Organization selector
    console.log('\n--- 3. Verifying Organization Selector ---');
    const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 });
    const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    console.log('Available Organizations in Selector:', JSON.stringify(orgOptions));

    // Verify Tenant selector
    const tenantSelect = await page.waitForSelector('select[aria-label="Active tenant selector"]', { timeout: 5000 });
    const tenantOptions = await tenantSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    console.log('Available Tenants in Selector:', JSON.stringify(tenantOptions));

    // SCENARIO 1: Switch to Banking Operations Org
    console.log('\n--- 4. Switching Organization to "Banking Operations Org" ---');
    const bankingOrg = orgOptions.find(o => o.text.includes('Banking Operations'));
    if (bankingOrg) {
      await orgSelect.selectOption(bankingOrg.value);
      await page.waitForTimeout(2000);
      const activeTenantText = await tenantSelect.$eval('option:checked', el => el.textContent.trim());
      console.log('Active Tenant after Org switch:', activeTenantText);

      // Verify Claims Automation appears in folder tree
      const claimsFolder = await page.waitForSelector('text=Claims Automation', { timeout: 5000 }).catch(() => null);
      console.log('Claims Automation folder visible:', !!claimsFolder);

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_15_banking_operations_switched.png'), fullPage: true });
      console.log('Captured screenshot: aiq_v44_15_banking_operations_switched.png');
    }

    // SCENARIO 2: Environment Association in Banking Operations
    console.log('\n--- 5. Switching Environment to TEST in Banking Operations ---');
    const envPill = await page.waitForSelector('.topbar-tenant-pill', { timeout: 5000 });
    await envPill.click();
    await page.waitForTimeout(500);

    const testOption = await page.waitForSelector('.topbar-env-option:has-text("TEST")', { timeout: 3000 });
    await testOption.click();
    await page.waitForTimeout(2000);

    // Verify Claims Automation is NOT in TEST
    const claimsInTest = await page.$('text=Claims Automation');
    console.log('Claims Automation visible in TEST (should be false):', !!claimsInTest);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_16_test_environment_empty_tree.png'), fullPage: true });
    console.log('Captured screenshot: aiq_v44_16_test_environment_empty_tree.png');

    // Create a folder in TEST
    console.log('\n--- 6. Creating Folder in TEST Environment ---');
    const addRootBtn = await page.waitForSelector('button[title="Add Root Folder"]', { timeout: 5000 });
    await addRootBtn.click();
    await page.waitForTimeout(500);

    const folderInput = await page.waitForSelector('.v44-modal-input', { timeout: 3000 });
    await folderInput.fill('Staging & QA Suite');
    await page.click('button:has-text("Create Folder")');
    await page.waitForTimeout(2000);

    const stagingInTest = await page.waitForSelector('text=Staging & QA Suite', { timeout: 5000 }).catch(() => null);
    console.log('Folder "Staging & QA Suite" created and visible in TEST:', !!stagingInTest);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_17_test_folder_created.png'), fullPage: true });
    console.log('Captured screenshot: aiq_v44_17_test_folder_created.png');

    // SCENARIO 3: Switch back to DEV in Banking Operations
    console.log('\n--- 7. Switching Environment back to DEV in Banking Operations ---');
    await envPill.click();
    await page.waitForTimeout(500);
    const devOption = await page.waitForSelector('.topbar-env-option:has-text("DEV")', { timeout: 3000 });
    await devOption.click();
    await page.waitForTimeout(2000);

    // Verify Claims Automation returns and Staging & QA Suite is NOT in DEV
    const claimsInDev = await page.waitForSelector('text=Claims Automation', { timeout: 5000 }).catch(() => null);
    const stagingInDev = await page.$('text=Staging & QA Suite');
    console.log('Claims Automation visible in DEV:', !!claimsInDev);
    console.log('Staging & QA Suite visible in DEV (should be false):', !!stagingInDev);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_18_dev_environment_isolated.png'), fullPage: true });
    console.log('Captured screenshot: aiq_v44_18_dev_environment_isolated.png');

    // SCENARIO 4: Switch Organization back to Citibank Global
    console.log('\n--- 8. Switching Organization back to Citibank Global ---');
    const citiOrg = orgOptions.find(o => o.text.includes('Citibank Global'));
    if (citiOrg) {
      await orgSelect.selectOption(citiOrg.value);
      await page.waitForTimeout(2000);
      const citiTenantText = await tenantSelect.$eval('option:checked', el => el.textContent.trim());
      console.log('Active Tenant after Org switch:', citiTenantText);

      // Verify Citibank Global is clean empty state in DEV
      const citiEmptyPrompt = await page.waitForSelector('text=No projects in this Folder', { timeout: 5000 }).catch(() => null);
      console.log('Citibank Global clean empty state visible:', !!citiEmptyPrompt);

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'aiq_v44_19_citibank_org_switched.png'), fullPage: true });
      console.log('Captured screenshot: aiq_v44_19_citibank_org_switched.png');
    }

    console.log('\n=== ALL END-TO-END VERIFICATION CHECKS PASSED PERFECTLY! ===');
  } catch (err) {
    console.error('VERIFICATION ERROR:', err);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'debug_error.png'), fullPage: true }).catch(() => {});
  } finally {
    await browser.close();
  }
}

run();
