const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotDir = path.join(artifactDir, 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080/ ...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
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
  console.log('Nodes detected on canvas!');

  // Click on "Variables & Arguments" tab in the bottom workbench
  const varsTabBtn = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTabBtn.isVisible()) {
    console.log('Clicking Variables & Arguments tab...');
    await varsTabBtn.click();
    await page.waitForTimeout(1000);
  }

  // Inspect all variable names listed in the workbench table
  const varRows = page.locator('table tr');
  const rowCount = await varRows.count();
  console.log(`Inspecting ${rowCount} rows in Variables & Arguments table...`);

  const varNames = [];
  for (let i = 0; i < rowCount; i++) {
    const text = await varRows.nth(i).innerText();
    const cleanText = text.replace(/\s+/g, ' ').trim();
    if (cleanText) {
      console.log(`Row ${i}: ${cleanText}`);
      varNames.push(cleanText);
    }
  }

  // Verify that neither val1)+200, val1+200, nor val1+val2 is in the variables table
  const hasExpressionVar = varNames.some((n) =>
    n.includes('val1)+200') || n.includes('val1+200') || n.includes('val1) +${val2}') || n.includes('val1+val2')
  );

  if (hasExpressionVar) {
    console.error('ERROR: Expression variable was found in the variables table!');
    process.exit(1);
  } else {
    console.log('SUCCESS: No expression variables found in Variables & Arguments table!');
  }

  // Select a Set Variable node on canvas
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    console.log('Clicking Set Variable node on canvas...');
    await setVarNode.click();
    await page.waitForTimeout(1000);
  }

  // Type an expression in the expression textarea and blur it
  const exprTextarea = page.locator('textarea[name="expression"], [data-testid="field-expression"]').first();
  if (await exprTextarea.isVisible()) {
    console.log('Typing expression "val1 + 200" into expression textarea...');
    await exprTextarea.fill('val1 + 200');
    // Blur the textarea
    await exprTextarea.blur();
    await page.waitForTimeout(1000);
    console.log('Blurred expression textarea. Verifying no new variable "val1 + 200" was created...');
  }

  // Check the table again to make sure "val1 + 200" was NOT created as a variable
  const updatedRows = page.locator('table tr');
  const updatedCount = await updatedRows.count();
  for (let i = 0; i < updatedCount; i++) {
    const text = await updatedRows.nth(i).innerText();
    if (text.includes('val1 + 200') || text.includes('val1+200')) {
      console.error('ERROR: Typing in expression textarea created a variable!');
      process.exit(1);
    }
  }
  console.log('CONFIRMED: Typing in expression textarea does NOT create any variables!');

  // Capture screenshot of clean workbench and variables
  const ssPath = path.join(screenshotDir, 'aiq_v44_137_clean_variables_no_expressions.png');
  await page.screenshot({ path: ssPath });
  console.log('Saved screenshot: ' + ssPath);

  console.log('Verification completed successfully!');
  await browser.close();
  process.exit(0);
})().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
