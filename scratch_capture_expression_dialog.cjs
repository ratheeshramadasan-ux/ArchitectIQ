const { chromium } = require('./apps/web-studio/node_modules/playwright');
const path = require('path');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const artifactDir = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441';

  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 15000 });

  // Login
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  }
  await page.waitForTimeout(1500);

  // Flow Studio
  const flowStudioNav = page.locator('button:has-text("Flow Studio"), [data-testid="nav-dest-flow-studio"]').first();
  if (await flowStudioNav.isVisible({ timeout: 5000 }).catch(() => false)) {
    await flowStudioNav.click();
    await page.waitForTimeout(2000);
  }

  // Open Hello Message-Flow
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible({ timeout: 4000 }).catch(() => false)) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  }

  // Click on Message Box node
  const msgBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  if (await msgBoxNode.isVisible({ timeout: 3000 }).catch(() => false)) {
    await msgBoxNode.click();
    await page.waitForTimeout(1000);
  }

  // Capture screenshot of the inspector property card
  await page.screenshot({ path: path.join(artifactDir, 'v9_clean_inspector_field.png') });
  console.log('Saved v9_clean_inspector_field.png');

  // Click Expression Pop-up button
  const popupBtn = page.locator('button:has-text("Expression Pop-up"), [data-testid="btn-insert-function"]').first();
  if (await popupBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    console.log('Clicking Expression Pop-up button...');
    await popupBtn.click();
    await page.waitForTimeout(1000);

    // Capture spacious 2-column modal
    await page.screenshot({ path: path.join(artifactDir, 'v9_spacious_expression_popup.png') });
    console.log('Saved v9_spacious_expression_popup.png');

    // Click Maximize
    const maxBtn = page.locator('[data-testid="expression-builder-maximize-btn"]');
    if (await maxBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await maxBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(artifactDir, 'v9_maximized_expression_popup.png') });
      console.log('Saved v9_maximized_expression_popup.png');
    }
  } else {
    console.log('Expression pop-up button not found');
  }

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
