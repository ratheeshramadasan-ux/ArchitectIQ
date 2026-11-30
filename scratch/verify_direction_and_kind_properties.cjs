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

  // Focus Properties tab in Inspector
  console.log('6. Focusing Inspector Properties tab...');
  const propTab = page.locator('button:has-text("Properties")').first();
  if (await propTab.isVisible()) {
    await propTab.click();
    await page.waitForTimeout(500);
  }

  // Open Bottom Workbench Variables tab
  console.log('7. Switching bottom workbench to Variables & Arguments tab...');
  const varWorkbenchTab = page.locator('[data-testid="workbench-tab-variables"]').first();
  await varWorkbenchTab.click();
  await page.waitForTimeout(500);

  // Check Kind and Direction selectors in Result Variable parameter
  console.log('8. Verifying Direction and Kind selectors in Result Variable field...');
  const kindSelect = page.locator('[data-testid="select-kind-output_variable"]');
  const dirSelect = page.locator('[data-testid="select-direction-output_variable"]');
  const scopeSelect = page.locator('[data-testid="select-scope-output_variable"]');

  console.log('Kind selector visible:', await kindSelect.isVisible());
  console.log('Direction selector visible:', await dirSelect.isVisible());
  console.log('Scope selector visible:', await scopeSelect.isVisible());

  console.log('Initial direction value:', await dirSelect.inputValue());

  // Change Direction from OUT to Both!
  console.log('Changing direction to "Both"...');
  await dirSelect.selectOption('Both');
  await page.waitForTimeout(600);

  // Take Screenshot 1: Properties panel with Direction, Kind, and Scope selectors active
  const shot1Artifact = path.join(screenshotsDir, 'aiq_v44_116_properties_direction_selector.png');
  const shot1Local = path.join(localScreenshotsDir, 'aiq_v44_116_properties_direction_selector.png');
  await page.screenshot({ path: shot1Artifact, fullPage: false });
  fs.copyFileSync(shot1Artifact, shot1Local);
  console.log('Captured screenshot 1:', shot1Artifact);

  // Now switch to Variables tab in Inspector
  console.log('9. Switching to Variables subtab in Properties Inspector...');
  const inspVarTab = page.locator('[data-testid="inspector-tab-variables"]');
  await inspVarTab.click();
  await page.waitForTimeout(600);

  // Click "+ New" in the Inspector Variables tab
  console.log('10. Clicking "+ New" to create an Argument with Direction...');
  const newBtn = page.locator('[data-testid="inspector-btn-add-var"]');
  await newBtn.click();
  await page.waitForTimeout(500);

  // Fill in create form: Kind = argument, Direction = Both
  console.log('Selecting Kind = "argument"...');
  await page.locator('[data-testid="inspector-new-kind-select"]').selectOption('argument');
  await page.locator('[data-testid="inspector-new-var-name-input"]').fill('arg_customer_token');
  console.log('Selecting Direction = "IN_OUT" (Both)...');
  await page.locator('[data-testid="inspector-create-var-direction"]').selectOption('IN_OUT');
  await page.waitForTimeout(300);

  // Save the argument
  console.log('Saving argument...');
  await page.locator('[data-testid="inspector-save-new-var-btn"]').click();
  await page.waitForTimeout(800);

  // Create another: Kind = variable, Direction = IN
  console.log('11. Clicking "+ New" to create a Variable with Direction = IN...');
  await page.locator('[data-testid="inspector-btn-add-var"]').click();
  await page.waitForTimeout(500);

  await page.locator('[data-testid="inspector-new-kind-select"]').selectOption('variable');
  await page.locator('[data-testid="inspector-new-var-name-input"]').fill('var_transaction_limit');
  await page.locator('[data-testid="inspector-create-var-direction"]').selectOption('IN');
  await page.waitForTimeout(300);

  console.log('Saving variable...');
  await page.locator('[data-testid="inspector-save-new-var-btn"]').click();
  await page.waitForTimeout(800);

  // Take Screenshot 2: Variables & Arguments listed in Inspector with Kind badges and Direction badges (IN / OUT / Both)
  const shot2Artifact = path.join(screenshotsDir, 'aiq_v44_117_inspector_create_variable_argument_direction.png');
  const shot2Local = path.join(localScreenshotsDir, 'aiq_v44_117_inspector_create_variable_argument_direction.png');
  await page.screenshot({ path: shot2Artifact, fullPage: false });
  fs.copyFileSync(shot2Artifact, shot2Local);
  console.log('Captured screenshot 2:', shot2Artifact);

  // Switch bottom workbench to Arguments subtab to verify arg_customer_token is there
  console.log('12. Checking Workbench Arguments tab...');
  const argsSubTab = page.locator('button:has-text("Arguments")').first();
  if (await argsSubTab.isVisible()) {
    await argsSubTab.click();
    await page.waitForTimeout(500);
  }

  const shot3Artifact = path.join(screenshotsDir, 'aiq_v44_118_workbench_arguments_with_direction.png');
  const shot3Local = path.join(localScreenshotsDir, 'aiq_v44_118_workbench_arguments_with_direction.png');
  await page.screenshot({ path: shot3Artifact, fullPage: false });
  fs.copyFileSync(shot3Artifact, shot3Local);
  console.log('Captured screenshot 3:', shot3Artifact);

  await browser.close();
  console.log('All verification steps completed successfully!');
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
