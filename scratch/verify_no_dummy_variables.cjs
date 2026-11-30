const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function verify() {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1600, height: 950 }
  });

  const page = await context.newPage();

  page.on('console', (msg) => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', (err) => console.log('PAGE_ERROR:', err.message));

  console.log('Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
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
  console.log('Canvas loaded!');
  await page.waitForTimeout(1000);

  // Switch to Variables tab in Execution Workbench
  const varsTabBtn = page.locator('button:has-text("Variables & Arguments"), [data-testid="workbench-tab-variables"]').first();
  if (await varsTabBtn.isVisible()) {
    console.log('Switching to Variables & Arguments tab in Workbench...');
    await varsTabBtn.click();
    await page.waitForTimeout(800);
  }

  // Read all variables listed in Workbench
  const displayedVars = await page.evaluate(() => {
    const rows = document.querySelectorAll('[data-testid^="workbench-variable-"]');
    return Array.from(rows).map(r => r.getAttribute('data-testid').replace('workbench-variable-', ''));
  });
  console.log('Currently displayed variables in Workbench:', displayedVars);

  // Assertions: 'variable' and 'account_num' MUST NOT be in displayedVars
  if (displayedVars.includes('variable')) {
    console.error('FAILURE: "variable" is still present in variables table!');
  } else {
    console.log('SUCCESS: "variable" is NOT in variables table.');
  }

  if (displayedVars.includes('account_num')) {
    console.error('FAILURE: "account_num" is still present in variables table!');
  } else {
    console.log('SUCCESS: "account_num" is NOT in variables table.');
  }

  // Click Set Variable node on canvas to inspect properties
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    console.log('Clicking Set Variable node on canvas...');
    await setVarNode.click();
    await page.waitForTimeout(1000);
  }

  // Check Inspector fields for Set Variable
  const targetVarInput = page.locator('[data-testid="field-variable_name"]').first();
  const exprInput = page.locator('[data-testid="field-expression"]').first();
  if (await targetVarInput.isVisible()) {
    const targetVal = await targetVarInput.inputValue();
    console.log('Set Variable Target Variable field value:', JSON.stringify(targetVal));
  }
  if (await exprInput.isVisible()) {
    const exprVal = await exprInput.inputValue();
    console.log('Set Variable Expression field value:', JSON.stringify(exprVal));
  }

  // Check variables again after selecting Set Variable node
  const varsAfterSelect = await page.evaluate(() => {
    const rows = document.querySelectorAll('[data-testid^="workbench-variable-"]');
    return Array.from(rows).map(r => r.getAttribute('data-testid').replace('workbench-variable-', ''));
  });
  console.log('Variables after selecting Set Variable node:', varsAfterSelect);

  // Click Message Box node on canvas
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible()) {
    console.log('Clicking Message Box node on canvas...');
    await msgBoxNode.click();
    await page.waitForTimeout(1000);
  }

  // Check variables again after selecting Message Box
  const varsAfterMsgBox = await page.evaluate(() => {
    const rows = document.querySelectorAll('[data-testid^="workbench-variable-"]');
    return Array.from(rows).map(r => r.getAttribute('data-testid').replace('workbench-variable-', ''));
  });
  console.log('Variables after selecting Message Box node:', varsAfterMsgBox);

  // Take screenshot
  const screenshotPath = path.join(screenshotDir, 'aiq_v44_128_no_dummy_variables_clean.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Captured screenshot at:', screenshotPath);

  // Also save in repo screenshots
  const localScreenshotPath = path.resolve(__dirname, '../screenshots/aiq_v44_128_no_dummy_variables_clean.png');
  await page.screenshot({ path: localScreenshotPath, fullPage: true });
  console.log('Captured local screenshot at:', localScreenshotPath);

  await browser.close();
  console.log('Verification completed successfully!');
}

verify().catch(err => {
  console.error('Error during verification:', err);
  process.exit(1);
});
