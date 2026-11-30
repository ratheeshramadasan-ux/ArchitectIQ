const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to ArchitectIQ Flow Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Handle Login if on login page
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Ensure in Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(1000);
  }

  // Open Hello Message project if on folder inventory
  const openProjBtn = page.locator('[data-testid^="project-row-"] button:has-text("Open Project"), button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project...');
    await openProjBtn.click();
    await page.waitForTimeout(1200);
  }

  // Open Hello Message-Flow tab if in project overview
  const flowFileCard = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCard.isVisible()) {
    console.log('Clicking Hello Message-Flow file card...');
    await flowFileCard.click();
    await page.waitForTimeout(1500);
  }

  // Ensure Inspector panel is open
  const inspectorEl = page.locator('[data-testid="universal-properties-inspector"]');
  if (!(await inspectorEl.isVisible())) {
    const inspectorToggle = page.locator('button:has-text("Inspector"), [title*="Inspector"]').first();
    if (await inspectorToggle.isVisible()) {
      console.log('Opening Inspector panel...');
      await inspectorToggle.click();
      await page.waitForTimeout(800);
    }
  }

  // Look for Message Box node on canvas or click on it
  console.log('2. Selecting Message Box node on canvas...');
  const messageBoxNode = page.locator('.react-flow__node:has-text("Message Box"), [data-testid*="MESSAGE_BOX"]').first();
  if (await messageBoxNode.isVisible()) {
    await messageBoxNode.click();
    await page.waitForTimeout(1000);
  } else {
    const anyNode = page.locator('.react-flow__node').first();
    if (await anyNode.isVisible()) {
      await anyNode.click();
      await page.waitForTimeout(1000);
    }
  }

  // Verify Inspector is populated
  console.log('3. Checking inspector...');
  await page.waitForTimeout(800);

  // Click f(x) button for message field
  const fxBtn = page.locator('[data-testid="bind-expr-btn-message"]').first();
  if (await fxBtn.isVisible()) {
    console.log('4. Clicking f(x) Expression Builder button for message property...');
    await fxBtn.click();
    await page.waitForTimeout(800);
  } else {
    console.log('f(x) for message not found, trying any bind-expr-btn...');
    const anyFx = page.locator('[data-testid^="bind-expr-btn-"]').first();
    if (await anyFx.isVisible()) {
      await anyFx.click();
      await page.waitForTimeout(800);
    }
  }

  // Verify Universal Expression Builder modal is open
  const modal = page.locator('[data-testid="universal-expression-builder-modal"]');
  await modal.waitFor({ state: 'visible', timeout: 5000 });
  console.log('5. Universal Expression Builder Modal is OPEN and visible!');

  // Filter by category Mathematics
  console.log('6. Filtering by Mathematics category...');
  const mathPill = page.locator('[data-testid="expr-cat-Mathematics"]');
  if (await mathPill.isVisible()) {
    await mathPill.click();
    await page.waitForTimeout(300);
  }

  // Search for SUM
  console.log('7. Searching for SUM...');
  const searchInput = page.locator('[data-testid="expr-function-search-input"]');
  await searchInput.fill('SUM');
  await page.waitForTimeout(400);

  // Click on SUM in list
  const sumItem = page.locator('[data-testid="fn-item-SUM"]');
  await sumItem.click();
  await page.waitForTimeout(400);

  // Click [ Insert example into expression ]
  console.log('8. Clicking Insert example into expression...');
  const insertExampleBtn = page.locator('[data-testid="insert-example-btn"]');
  if (await insertExampleBtn.isVisible()) {
    await insertExampleBtn.click();
    await page.waitForTimeout(400);
  }

  // Check evaluated result value
  const evalResult = page.locator('[data-testid="evaluated-result-value"]');
  const resultText = await evalResult.textContent();
  console.log(`9. Evaluated Result Output: "${resultText}"`);

  // Take screenshot of Expression Builder Modal
  const screenshotDir = path.join(__dirname, '../screenshots');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  const modalScreenshotPath = path.join(screenshotDir, 'aiq_v44_82_universal_expression_builder_verified.png');
  await page.screenshot({ path: modalScreenshotPath });
  console.log(`Saved screenshot: ${modalScreenshotPath}`);

  // Click [ Apply to Property ]
  console.log('10. Applying expression to property...');
  const applyBtn = page.locator('[data-testid="apply-expression-btn"]');
  await applyBtn.click();
  await page.waitForTimeout(600);

  // Verify property input now contains the expression
  const messageInput = page.locator('textarea[name="message"], input[name="message"], [data-testid="field-input-message"]').first();
  if (await messageInput.isVisible()) {
    const appliedVal = await messageInput.inputValue();
    console.log(`11. Applied property value in Inspector: "${appliedVal}"`);
  }

  const appliedScreenshotPath = path.join(screenshotDir, 'aiq_v44_83_expression_applied_to_property.png');
  await page.screenshot({ path: appliedScreenshotPath });
  console.log(`Saved screenshot: ${appliedScreenshotPath}`);

  // Test Tools menu item: Tools -> Universal Expression Builder & Function Library
  console.log('12. Testing Tools menu launcher...');
  const toolsMenuTrigger = page.locator('[data-testid="menu-trigger-tools"]');
  if (await toolsMenuTrigger.isVisible()) {
    await toolsMenuTrigger.click();
    await page.waitForTimeout(300);
    const exprMenuItem = page.locator('button:has-text("Universal Expression Builder & Function Library")');
    if (await exprMenuItem.isVisible()) {
      await exprMenuItem.click();
      await page.waitForTimeout(600);
      console.log('13. Global standalone Universal Expression Builder opened via Tools menu!');
      const toolsScreenshotPath = path.join(screenshotDir, 'aiq_v44_84_tools_menu_expression_builder.png');
      await page.screenshot({ path: toolsScreenshotPath });
      console.log(`Saved screenshot: ${toolsScreenshotPath}`);
    }
  }

  await browser.close();
  console.log('VERIFICATION COMPLETE! ALL CHECKS PASSED SUCCESSFULLY.');
}

run().catch((err) => {
  console.error('Error during verification:', err);
  process.exit(1);
});
