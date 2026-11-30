const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);
  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }
  await page.locator('aside button:has-text("Flow Studio")').first().click();
  await page.waitForTimeout(1500);
  await page.locator('button:has-text("Open Project")').first().click();
  await page.waitForTimeout(1500);
  await page.locator('text="Hello Message-Flow"').first().click();
  await page.waitForTimeout(1500);

  // Press Ctrl+I to open right Inspector dock
  console.log('Pressing Control+i to toggle Inspector dock...');
  await page.keyboard.press('Control+i');
  await page.waitForTimeout(1000);

  // Click Message Box node on canvas
  console.log('Clicking Message Box node on canvas...');
  await page.locator('.react-flow__node:has-text("Message Box")').first().click();
  await page.waitForTimeout(1200);

  await page.screenshot({ path: 'scratch/inspector_expanded_with_msgbox.png' });
  console.log('Saved scratch/inspector_expanded_with_msgbox.png');

  // Verify properties
  const buttonsSelect = page.locator('select[name="buttons"]');
  console.log('Buttons select visible:', await buttonsSelect.isVisible());
  if (await buttonsSelect.isVisible()) {
    console.log('Buttons options:', await buttonsSelect.locator('option').allInnerTexts());
  }

  const iconSelect = page.locator('select[name="icon_type"]');
  console.log('Icon select visible:', await iconSelect.isVisible());

  const varBadge = page.locator('[data-testid="badge-variable-output_variable"]');
  console.log('Variable badge visible:', await varBadge.isVisible());

  await browser.close();
})().catch(err => {
  console.error(err);
  process.exit(1);
});
