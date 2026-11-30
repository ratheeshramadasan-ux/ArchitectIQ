const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('--- Navigating to http://localhost:8080 ---');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1500);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Navigate to Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // Open Project if available
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  await page.waitForTimeout(1500);

  // Screenshot 1: Overview of Flow Studio
  const shot1 = path.join(artifactDir, 'v5_flow_studio_overview.png');
  await page.screenshot({ path: shot1 });
  console.log('Saved:', shot1);

  // Select Set Variable on Canvas to inspect Properties Panel
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    await setVarNode.click();
    await page.waitForTimeout(1000);
  }

  // Screenshot 2: With Set Variable selected and Properties Panel open
  const shot2 = path.join(artifactDir, 'v5_set_variable_inspector.png');
  await page.screenshot({ path: shot2 });
  console.log('Saved:', shot2);

  // Toggle Palette Detail mode
  const detailBtn = page.locator('button[data-testid="palette-view-detailed-btn"]');
  if (await detailBtn.isVisible()) {
    await detailBtn.click();
    await page.waitForTimeout(800);
  }

  // Screenshot 3: With Palette in Detail mode
  const shot3 = path.join(artifactDir, 'v5_palette_detailed_mode.png');
  await page.screenshot({ path: shot3 });
  console.log('Saved:', shot3);

  // Toggle back to Compact mode
  const compactBtn = page.locator('button[data-testid="palette-view-compact-btn"]');
  if (await compactBtn.isVisible()) {
    await compactBtn.click();
    await page.waitForTimeout(800);
  }

  // Open Project Explorer to show flat tree
  const explorerToggle = page.locator('button[title*="Project Explorer"]').first();
  if (await explorerToggle.isVisible()) {
    await explorerToggle.click();
    await page.waitForTimeout(1000);
  }

  // Screenshot 4: With Project Explorer open (Flat tree)
  const shot4 = path.join(artifactDir, 'v5_project_explorer_flat_tree.png');
  await page.screenshot({ path: shot4 });
  console.log('Saved:', shot4);

  console.log('All screenshots captured successfully.');
  await browser.close();
})();
