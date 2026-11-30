const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Drill into Try/Catch scope
  const collapsedScope = page.locator('[data-scope-collapsed="true"]').first();
  if (await collapsedScope.isVisible()) {
    const scopeId = await collapsedScope.getAttribute('data-node-id');
    await page.evaluate((id) => {
      window.dispatchEvent(new CustomEvent('architectiq:drill_into_scope', {
        detail: { containerId: id, label: 'Scope', region: 'BODY' },
      }));
    }, scopeId);
    await page.waitForTimeout(1500);
  }

  // Check for condition badges inside scope
  const decisionBadges = page.locator('[data-testid^="connector-badge-"]');
  const badgeCount = await decisionBadges.count();
  console.log('Badges inside scope:', badgeCount);

  if (badgeCount > 0) {
    const firstBadge = decisionBadges.first();
    await firstBadge.hover();
    await page.waitForTimeout(400);
  }

  await page.screenshot({
    path: path.join(artifactDir, 'v28_hardening_04_connector_condition_hover.png'),
    fullPage: false,
  });
  console.log('Captured v28_hardening_04_connector_condition_hover.png');
  await browser.close();
})();
