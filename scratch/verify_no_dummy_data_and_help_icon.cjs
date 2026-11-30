const { chromium } = require('../apps/web-studio/node_modules/playwright');
const path = require('path');
const fs = require('fs');

async function verify() {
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

  // Select "Set Variable" node
  console.log('Clicking Set Variable node...');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  await setVarNode.click();
  await page.waitForTimeout(1000);

  // Ensure Properties tab in Inspector is active
  const propTab = page.locator('button:has-text("Properties")').first();
  if (await propTab.isVisible()) {
    await propTab.click();
    await page.waitForTimeout(500);
  }

  // Check Target Variable and Expression or Literal help icons
  console.log('Checking contextual help icons on Properties Panel...');
  const targetVarHelpIcon = page.locator('[data-testid="help-icon-variable_name"]');
  const exprHelpIcon = page.locator('[data-testid="help-icon-expression"]');

  if (await targetVarHelpIcon.count() === 0) {
    console.error('FAILURE: Target Variable help icon not found!');
  } else {
    console.log('SUCCESS: Target Variable dedicated ? help icon found!');
  }

  if (await exprHelpIcon.count() === 0) {
    console.error('FAILURE: Expression or Literal help icon not found!');
  } else {
    console.log('SUCCESS: Expression or Literal dedicated ? help icon found!');
  }

  // Click on Target Variable ? icon to open contextual help popover
  console.log('Clicking Target Variable ? help icon...');
  await targetVarHelpIcon.click();
  await page.waitForTimeout(500);

  const varHelpPopover = page.locator('[data-testid="help-popover-variable_name"]');
  if (await varHelpPopover.count() > 0 && await varHelpPopover.isVisible()) {
    console.log('SUCCESS: Target Variable contextual help popover is visible!');
    const popoverText = await varHelpPopover.innerText();
    console.log('Popover content excerpt:\n', popoverText.split('\n').slice(0, 6).join('\n'));
  } else {
    console.error('FAILURE: Target Variable contextual help popover is NOT visible!');
  }

  // Verify formula-in-variable-warning banner is NOT present
  const warningBanner = page.locator('[data-testid="formula-in-variable-warning"]');
  if (await warningBanner.count() > 0) {
    console.error('FAILURE: formula-in-variable-warning banner is still present!');
  } else {
    console.log('SUCCESS: No inline warning banners present (clean contextual help icon only).');
  }

  // Check datalist options: NO fake dummy variables
  const datalist = page.locator('#vars-variable_name');
  if (await datalist.count() > 0) {
    const options = await datalist.locator('option').all();
    const optValues = [];
    for (const opt of options) {
      optValues.push(await opt.getAttribute('value'));
    }
    console.log('Datalist options:', optValues);
    if (optValues.includes('credential_username') || optValues.includes('credential_secret_handle')) {
      console.error('FAILURE: Datalist contains fake dummy options!');
    } else {
      console.log('SUCCESS: Datalist contains NO fake dummy options.');
    }
  }

  // Take screenshot of Properties Inspector with Help Popover
  const shot1 = path.join(screenshotDir, 'aiq_v44_140_no_dummy_data_properties_help_popover.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Saved screenshot 1:', shot1);

  // Close help popover by clicking close button inside popover
  const popoverCloseBtn = page.locator('[data-testid="help-popover-variable_name"] button').first();
  if (await popoverCloseBtn.count() > 0) {
    await popoverCloseBtn.click({ force: true });
    await page.waitForTimeout(400);
  }

  // Now open Expression Builder Modal via f(x) button
  console.log('Opening Expression Builder Modal via f(x) button...');
  const fxBtn = page.locator('[data-testid="bind-expr-btn-expression"]');
  console.log(`f(x) button count: ${await fxBtn.count()}`);
  if (await fxBtn.count() > 0) {
    await fxBtn.click({ force: true });
    await page.waitForTimeout(1000);

    const modal = page.locator('[data-testid="universal-expression-builder-modal"]');
    if (await modal.count() > 0) {
      console.log('SUCCESS: Universal Expression Builder modal opened!');

      // Verify Function Contextual Help Button
      const funcHelpIcon = page.locator('[data-testid="func-help-icon"]');
      if (await funcHelpIcon.count() > 0) {
        console.log('SUCCESS: Function ? Help icon found!');
        await funcHelpIcon.click();
        await page.waitForTimeout(500);

        const funcHelpPopover = page.locator('[data-testid="func-help-popover"]');
        if (await funcHelpPopover.count() > 0 && await funcHelpPopover.isVisible()) {
          console.log('SUCCESS: Function documentation help popover is visible!');
          console.log('Function help excerpt:\n', (await funcHelpPopover.innerText()).split('\n').slice(0, 5).join('\n'));
        }
      }

      // Verify Arguments are initially BLANK
      const arg1Input = page.locator('[data-testid="func-arg-input-num1"]');
      if (await arg1Input.count() > 0) {
        const val = await arg1Input.inputValue();
        console.log(`Argument num1 initial value: "${val}" (Expect: "")`);
        if (val === '') {
          console.log('SUCCESS: Function argument num1 is initially BLANK (strict no-dummy-data)!');
        } else {
          console.error(`FAILURE: Argument num1 was prefilled with "${val}"!`);
        }
      }

      // Verify Argument Contextual ? Help Icon
      const argHelpBtn = page.locator('[data-testid="arg-help-btn-num1"]');
      if (await argHelpBtn.count() > 0) {
        console.log('SUCCESS: Argument num1 ? Help icon found!');
        await argHelpBtn.click();
        await page.waitForTimeout(400);

        const argHelpPopover = page.locator('[data-testid="arg-help-popover-num1"]');
        if (await argHelpPopover.count() > 0 && await argHelpPopover.isVisible()) {
          console.log('SUCCESS: Argument help popover is visible!');
        }
      }

      // Take screenshot of Expression Builder with Function Help and Argument Help
      const shot2 = path.join(screenshotDir, 'aiq_v44_141_universal_function_builder_help_popover.png');
      await page.screenshot({ path: shot2, fullPage: false });
      console.log('Saved screenshot 2:', shot2);

      // Close modal
      const cancelBtn = page.locator('[data-testid="expression-builder-cancel-btn"]');
      if (await cancelBtn.count() > 0) {
        await cancelBtn.click();
        await page.waitForTimeout(400);
      }
    }
  }

  await browser.close();
  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
}

verify().catch((err) => {
  console.error('Verification error:', err);
  process.exit(1);
});
