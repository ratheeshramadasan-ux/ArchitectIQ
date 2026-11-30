const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\c26b2655-ad23-4281-88cb-380c2767a8de';
  const screenshotDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  page.on('console', (msg) => {
    console.log(`[BROWSER] ${msg.type()}: ${msg.text()}`);
  });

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

  // Directly click on "Hello Message-Flow" artifact item in Project Explorer!
  console.log('Clicking on Hello Message-Flow in explorer...');
  const helloFlowItem = page.locator('[data-testid="explorer-artifact-item"]:has-text("Hello Message-Flow"), div:has-text("Hello Message-Flow")').first();
  await helloFlowItem.click();
  await page.waitForTimeout(3000);

  // Open workbench with Ctrl+J
  console.log('Opening workbench with Ctrl+J...');
  await page.keyboard.press('Control+j');
  await page.waitForTimeout(1000);

  // Click on "Variables & Arguments" tab
  const varsTab = page.locator('button:has-text("Variables & Arguments")').first();
  if (await varsTab.isVisible()) {
    await varsTab.click();
    await page.waitForTimeout(1000);
  }

  const varBadge = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NOT FOUND');
  console.log(`Initial Variables Badge in Hello Message-Flow: "${varBadge}"`);

  // Dump visible variables
  const varTexts = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('*'))
      .filter(el => el.textContent && (el.textContent.includes('strMessageOutput') || el.textContent.includes('val1') || el.textContent.includes('var1')))
      .map(el => el.textContent.trim().slice(0, 40))
      .filter((v, i, a) => a.indexOf(v) === i);
  });
  console.log('DOM Variable mentions on open:', varTexts.slice(0, 15));

  await page.screenshot({ path: path.join(screenshotDir, 'hello_flow_01_opened.png'), fullPage: true });

  // Now click on "Set Variable" node!
  console.log('Clicking on Set Variable node...');
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    await setVarNode.click();
    await page.waitForTimeout(1500);

    const varBadgeAfterNode = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NOT FOUND');
    console.log(`Variables Badge AFTER Clicking Node: "${varBadgeAfterNode}"`);
    await page.screenshot({ path: path.join(screenshotDir, 'hello_flow_02_node_clicked.png'), fullPage: true });
  }

  // Deselect node
  console.log('Deselecting node...');
  const pane = page.locator('.react-flow__pane').first();
  if (await pane.isVisible()) {
    await pane.click({ position: { x: 50, y: 50 } });
    await page.waitForTimeout(1500);

    const varBadgeAfterDeselect = await page.locator('button:has-text("Variables (")').first().innerText().catch(() => 'NOT FOUND');
    console.log(`Variables Badge AFTER Deselect: "${varBadgeAfterDeselect}"`);
    await page.screenshot({ path: path.join(screenshotDir, 'hello_flow_03_deselected.png'), fullPage: true });
  }

  await browser.close();
  console.log('Done test!');
})();
