const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('http://localhost:5173');
  await page.fill('input[type="email"]', 'admin@architectiq.io');
  await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const flowStudioBtn2 = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn2.click();
  await page.waitForTimeout(2000);

  console.log('Artifact items count:', await page.locator('[data-testid="explorer-artifact-item"]').count());
  const artifactTexts = await page.locator('[data-testid="explorer-artifact-item"]').allInnerTexts();
  console.log('Artifact texts:', artifactTexts);

  const projectNodes = await page.locator('[data-testid*="project-node"]').allInnerTexts();
  console.log('Project nodes:', projectNodes);

  const buttons = await page.locator('button').allInnerTexts();
  console.log('Some buttons in studio:', buttons.filter(b => b.length > 0 && b.length < 30).slice(0, 20));

  await browser.close();
})();
