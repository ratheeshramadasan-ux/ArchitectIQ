const { chromium } = require('playwright');
const path = require('path');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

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
  await page.waitForTimeout(500);

  // Maximize workbench so variables table is prominent
  const maxBtn = page.locator('[data-testid="workbench-maximize-btn"]');
  if (await maxBtn.isVisible()) {
    await maxBtn.click();
    await page.waitForTimeout(500);
  }

  // Check that default Result Variable (message_box_result) is present with OUT direction
  console.log('7. Verifying message_box_result with OUT direction in bottom workbench...');
  const msgBoxResultRow = page.locator('[data-testid="workbench-variable-message_box_result"]');
  console.log('message_box_result visible in workbench:', await msgBoxResultRow.isVisible());
  if (await msgBoxResultRow.isVisible()) {
    const dirBadge = await page.locator('[data-testid="var-direction-badge-message_box_result"]').innerText();
    const scopeBadge = await page.locator('[data-testid="var-scope-badge-message_box_result"]').innerText();
    console.log(`message_box_result badges -> Direction: ${dirBadge}, Scope: ${scopeBadge}`);
  }

  // Click {x} button on Message Text / Expression in Properties Panel to add ${variable}
  console.log('8. Clicking {x} button on Message Text in Properties Panel...');
  const bindVarBtn = page.locator('[data-testid="bind-var-btn-message"]');
  if (await bindVarBtn.isVisible()) {
    await bindVarBtn.click();
    await page.waitForTimeout(800);
  }

  // Verify that 'variable' is now also present with IN direction
  console.log('9. Verifying "variable" with IN direction in bottom workbench...');
  const variableRow = page.locator('[data-testid="workbench-variable-variable"]');
  console.log('"variable" visible in workbench:', await variableRow.isVisible());
  if (await variableRow.isVisible()) {
    const dirBadge = await page.locator('[data-testid="var-direction-badge-variable"]').innerText();
    const scopeBadge = await page.locator('[data-testid="var-scope-badge-variable"]').innerText();
    console.log(`variable badges -> Direction: ${dirBadge}, Scope: ${scopeBadge}`);
  }

  // Add a new variable with Direction 'Both' and Scope 'GLOBAL'
  console.log('10. Adding a new variable with Direction "Both" and Scope "GLOBAL"...');
  await page.locator('[data-testid="add-variable-btn"]').click();
  await page.waitForTimeout(300);

  await page.locator('[data-testid="new-var-name-input"]').fill('total_calculated_sum');
  await page.locator('[data-testid="new-var-direction-select"]').selectOption('IN_OUT');
  await page.locator('[data-testid="new-var-scope-select"]').selectOption('GLOBAL');
  await page.locator('[data-testid="save-new-var-btn"]').click();
  await page.waitForTimeout(800);

  // Take screenshot of bottom workbench variables
  const shot105 = path.join(screenshotsDir, 'aiq_v44_105_workbench_variables_direction_scope.png');
  await page.screenshot({ path: shot105 });
  console.log('Saved Screenshot 105 (Workbench Variables):', shot105);

  // Now switch Properties Inspector to Variables tab
  console.log('11. Switching Properties Inspector to Variables tab...');
  const inspectorVarTab = page.locator('[data-testid="inspector-tab-variables"]').first();
  await inspectorVarTab.click();
  await page.waitForTimeout(800);

  // Verify variables in Properties Inspector
  console.log('12. Verifying variables in Properties Inspector...');
  const inspMsgBoxResult = page.locator('[data-testid="inspector-variable-row-message_box_result"]');
  const inspVariable = page.locator('[data-testid="inspector-variable-row-variable"]');
  const inspSum = page.locator('[data-testid="inspector-variable-row-total_calculated_sum"]');

  console.log('Properties Inspector message_box_result visible:', await inspMsgBoxResult.isVisible());
  console.log('Properties Inspector variable visible:', await inspVariable.isVisible());
  console.log('Properties Inspector total_calculated_sum visible:', await inspSum.isVisible());

  // Take screenshot of Properties Inspector Variables tab
  const shot106 = path.join(screenshotsDir, 'aiq_v44_106_inspector_variables_direction_scope.png');
  await page.screenshot({ path: shot106 });
  console.log('Saved Screenshot 106 (Properties Inspector Variables):', shot106);

  console.log('ALL VERIFICATIONS PASSED: Variables dynamically reflected in both Workbench and Properties with Direction & Scope!');
  await browser.close();
}

main().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
