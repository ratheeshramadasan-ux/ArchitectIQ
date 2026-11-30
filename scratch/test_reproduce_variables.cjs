const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de';
  const screenshotDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  // Double click project node
  console.log('Double clicking Hello Message project...');
  await page.locator('[data-testid="project-node-4f1b6403-6934-4518-a378-1fa4fd6500ed"]').first().dblclick();
  await page.waitForTimeout(2500);

  // Open Bottom Workbench using Ctrl+J
  console.log('Pressing Control+J to open workbench...');
  await page.keyboard.press('Control+j');
  await page.waitForTimeout(1000);

  // Take screenshot of workbench
  await page.screenshot({ path: path.join(screenshotDir, 'repro_workbench_opened.png'), fullPage: true });

  // Check bottom dock tabs
  const bottomTabs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button'))
      .map(b => b.innerText.trim())
      .filter(t => t.includes('Variables') || t.includes('Execution') || t.includes('Watch') || t.includes('Output') || t.includes('Arguments'));
  });
  console.log('Bottom dock buttons found:', bottomTabs);

  // Click on "Variables & Arguments"
  const varsTab = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTab.isVisible()) {
    console.log('Clicking Variables & Arguments tab...');
    await varsTab.click();
    await page.waitForTimeout(1000);
  }

  // Check subtab text
  const subtabs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button'))
      .map(b => b.innerText.trim())
      .filter(t => t.startsWith('Variables (') || t.startsWith('Arguments (') || t.startsWith('Watch'));
  });
  console.log('Subtabs text:', subtabs);

  // Dump the rows of the variables table
  const varTableText = await page.evaluate(() => {
    const table = document.querySelector('table');
    if (!table) return 'NO TABLE FOUND';
    return Array.from(table.querySelectorAll('tr')).map(r => r.innerText.trim().replace(/\n+/g, ' | '));
  });
  console.log('Variables Table Content:\n', JSON.stringify(varTableText, null, 2));

  await page.screenshot({ path: path.join(screenshotDir, 'repro_variables_table.png'), fullPage: true });

  // Now click on "Set Variable" node on the canvas!
  console.log('Clicking on Set Variable node...');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    await setVarNode.click();
    await page.waitForTimeout(1500);

    // Re-check subtabs text and table content!
    const subtabsAfter = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button'))
        .map(b => b.innerText.trim())
        .filter(t => t.startsWith('Variables (') || t.startsWith('Arguments (') || t.startsWith('Watch'));
    });
    console.log('Subtabs text AFTER CLICKING NODE:', subtabsAfter);

    const varTableTextAfter = await page.evaluate(() => {
      const table = document.querySelector('table');
      if (!table) return 'NO TABLE FOUND';
      return Array.from(table.querySelectorAll('tr')).map(r => r.innerText.trim().replace(/\n+/g, ' | '));
    });
    console.log('Variables Table Content AFTER CLICKING NODE:\n', JSON.stringify(varTableTextAfter, null, 2));

    await page.screenshot({ path: path.join(screenshotDir, 'repro_after_node_click.png'), fullPage: true });
  }

  // Now click on canvas pane to deselect!
  console.log('Clicking canvas pane to deselect...');
  const pane = page.locator('.react-flow__pane').first();
  if (await pane.isVisible()) {
    await pane.click({ position: { x: 50, y: 50 } });
    await page.waitForTimeout(1500);

    const subtabsAfterDeselect = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button'))
        .map(b => b.innerText.trim())
        .filter(t => t.startsWith('Variables (') || t.startsWith('Arguments (') || t.startsWith('Watch'));
    });
    console.log('Subtabs text AFTER DESELECTING:', subtabsAfterDeselect);

    const varTableTextAfterDeselect = await page.evaluate(() => {
      const table = document.querySelector('table');
      if (!table) return 'NO TABLE FOUND';
      return Array.from(table.querySelectorAll('tr')).map(r => r.innerText.trim().replace(/\n+/g, ' | '));
    });
    console.log('Variables Table Content AFTER DESELECTING:\n', JSON.stringify(varTableTextAfterDeselect, null, 2));

    await page.screenshot({ path: path.join(screenshotDir, 'repro_after_deselect.png'), fullPage: true });
  }

  await browser.close();
  console.log('Done!');
})();
