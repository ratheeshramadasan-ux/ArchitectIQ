const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');
  const localScreenshotsDir = path.join(__dirname, '..', 'screenshots');

  if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });
  if (!fs.existsSync(localScreenshotsDir)) fs.mkdirSync(localScreenshotsDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    console.log('Logging in...');
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Go to Flow Studio
  console.log('2. Navigating to Flow Studio...');
  await page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message project
  console.log('3. Opening Hello Message project...');
  await page.locator('button:has-text("Open Project")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message-Flow
  console.log('4. Opening Hello Message-Flow tab...');
  await page.locator('text="Hello Message-Flow"').first().click();
  await page.waitForTimeout(1500);

  // Select Message Box on Canvas
  console.log('5. Selecting Message Box on canvas...');
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  await msgBoxNode.click();
  await page.waitForTimeout(800);

  // Open Bottom Workbench Variables tab
  console.log('6. Switching bottom workbench to Variables & Arguments tab...');
  const varWorkbenchTab = page.locator('[data-testid="workbench-tab-variables"]').first();
  await varWorkbenchTab.click();
  await page.waitForTimeout(800);

  // Check Workbench table header
  const tableHeaderText = await page.locator('[data-testid="variables-table-header"]').innerText().catch(() => '');
  console.log('Workbench Table Header:', tableHeaderText.replace(/\n/g, ' | '));

  // Check variables rendered in workbench
  const varRows = await page.locator('[data-testid^="workbench-variable-"]').allInnerTexts();
  console.log('Workbench Variable Rows count:', varRows.length);
  varRows.forEach(r => console.log('  ->', r.replace(/\n/g, ' | ')));

  // Take Screenshot 1: Clean Variable Names without prefix and with dedicated Kind column
  const shot1Artifact = path.join(screenshotsDir, 'aiq_v44_113_clean_variables_kind_column.png');
  const shot1Local = path.join(localScreenshotsDir, 'aiq_v44_113_clean_variables_kind_column.png');
  await page.screenshot({ path: shot1Artifact, fullPage: false });
  fs.copyFileSync(shot1Artifact, shot1Local);
  console.log('Captured screenshot 1:', shot1Artifact);

  // Now in Inspector, ensure Properties tab is active
  console.log('7. Focusing Inspector Properties tab...');
  const propTab = page.locator('button:has-text("Properties")').first();
  if (await propTab.isVisible()) {
    await propTab.click();
    await page.waitForTimeout(500);
  }

  // Locate the Result Variable field
  console.log('8. Editing Result Variable in Properties Inspector...');
  const resultVarInput = page.locator('[data-testid="field-output_variable"]');
  
  if (await resultVarInput.isVisible()) {
    console.log('Found Result Variable input field! Current value:', await resultVarInput.inputValue());
    
    // Type a new variable name letter by letter to verify debounce & clean replacement
    await resultVarInput.click();
    await resultVarInput.fill(''); // clear
    await page.waitForTimeout(200);

    // Type "final_confirmation"
    await resultVarInput.pressSequentially('final_confirmation', { delay: 40 });
    console.log('Typed "final_confirmation" into Result Variable field.');

    // Blur / press Enter to commit immediately
    await resultVarInput.press('Enter');
    await page.waitForTimeout(800); // allow debounce and state sync
  } else {
    console.warn('Could not locate Result Variable input directly via [data-testid="field-output_variable"]');
  }

  // Verify workbench variables after replacement
  console.log('9. Checking workbench variables after replacement...');
  await page.waitForTimeout(800);
  const updatedRows = await page.locator('[data-testid^="workbench-variable-"]').allInnerTexts();
  console.log('Updated Workbench Variable Rows count:', updatedRows.length);
  updatedRows.forEach(r => console.log('  ->', r.replace(/\n/g, ' | ')));

  // Take Screenshot 2: Replaced variable and deleted old unused variable
  const shot2Artifact = path.join(screenshotsDir, 'aiq_v44_114_variable_replaced_and_old_deleted.png');
  const shot2Local = path.join(localScreenshotsDir, 'aiq_v44_114_variable_replaced_and_old_deleted.png');
  await page.screenshot({ path: shot2Artifact, fullPage: false });
  fs.copyFileSync(shot2Artifact, shot2Local);
  console.log('Captured screenshot 2:', shot2Artifact);

  // Switch to Variables tab in the Inspector to show the Component Variable Bindings view as well
  console.log('10. Switching Inspector to Variables tab...');
  const inspVarTab = page.locator('button:has-text("Variables")').nth(1); // the inspector tab
  if (await inspVarTab.isVisible()) {
    await inspVarTab.click();
    await page.waitForTimeout(600);
    const shot3Artifact = path.join(screenshotsDir, 'aiq_v44_115_inspector_variables_tab_clean.png');
    const shot3Local = path.join(localScreenshotsDir, 'aiq_v44_115_inspector_variables_tab_clean.png');
    await page.screenshot({ path: shot3Artifact, fullPage: false });
    fs.copyFileSync(shot3Artifact, shot3Local);
    console.log('Captured screenshot 3 (Inspector Variables tab):', shot3Artifact);
  }

  await browser.close();
  console.log('Verification script completed successfully.');
}

main().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
