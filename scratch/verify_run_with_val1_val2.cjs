const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080/ ...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate if on login screen
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Switch to Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open "Hello Message" project if inventory is showing
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node', { timeout: 15000 });

  // Ensure bottom workbench is open
  const workbenchToggleBtn = page.locator('button:has-text("Workbench (Ctrl+J)"), button[title*="Toggle Bottom Workbench"]').first();
  if (await workbenchToggleBtn.isVisible()) {
    await workbenchToggleBtn.click();
    await page.waitForTimeout(1000);
  }

  // Open Variables & Arguments tab
  const varsTabBtn = page.locator('button:has-text("Variables & Arguments")').first();
  await varsTabBtn.waitFor({ timeout: 10000 });
  await varsTabBtn.click();
  await page.waitForTimeout(1000);

  // Add Variable val1 if not present
  const addVarBtn = page.locator('button:has-text("+ Add Variable")').first();
  if (await addVarBtn.isVisible()) {
    console.log('Clicking + Add Variable...');
    await addVarBtn.click();
    await page.waitForTimeout(500);

    const nameInput = page.locator('input[placeholder*="Variable name"]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill('val1');
      await page.locator('select').filter({ hasText: /string|number/ }).first().selectOption('number');
      const valInput = page.locator('input[placeholder*="Default value"]').first();
      if (await valInput.isVisible()) await valInput.fill('200');
      await page.locator('button:has-text("Save Variable")').first().click();
      await page.waitForTimeout(1000);
    }
  }

  // Click Run Artifact
  const runBtn = page.locator('button:has-text("Run Artifact")').first();
  if (await runBtn.isVisible()) {
    console.log('Clicking Run Artifact...');
    await runBtn.click();
    await page.waitForTimeout(2500);

    // If Message Box modal appears, click OK
    const okBtn = page.locator('[data-testid="messagebox-modal-backdrop"] button:has-text("OK")').first();
    if (await okBtn.isVisible()) {
      console.log('Message Box modal displayed! Clicking OK...');
      await okBtn.click();
      await page.waitForTimeout(2000);
    }
  }

  // Check Variables & Arguments table
  await page.locator('button:has-text("Variables & Arguments")').first().click();
  await page.waitForTimeout(1000);

  const tableText = await page.locator('table').innerText();
  console.log('Final Variables Table Content:\n' + tableText);

  if (tableText.includes('val1)+200') || tableText.includes('val1+200') || tableText.includes('val1+val2') || tableText.includes('val1) +${val2}')) {
    console.error('ERROR: Expression variable was found in final table!');
    process.exit(1);
  }

  const ss = path.join(screenshotDir, 'aiq_v44_138_clean_variables_after_run.png');
  await page.screenshot({ path: ss });
  console.log('Saved screenshot: ' + ss);

  await browser.close();
  process.exit(0);
})().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
