const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));
const path = require('path');
const fs = require('fs');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\306ac399-39a3-443d-b0b5-7717319eb441';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();

  console.log('1. Navigating to Flow Studio...');
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(1500);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Entering credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Open Project so that flow activities are loaded onto canvas
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProjBtn.isVisible()) {
    console.log('Clicking Open Project...');
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow', { timeout: 15000 });
  await page.waitForTimeout(1500);

  // Check canvas nodes
  const nodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      id: n.getAttribute('data-id'),
      label: n.innerText.split('\n')[0]
    }));
  });
  console.log('Canvas nodes found:', nodes.map(n => n.label));

  // Check if Read Text File is on canvas; if not, add it from palette
  let readTextNode = page.locator('.react-flow__node:has-text("Read Text File")').first();
  if (await readTextNode.count() === 0) {
    console.log('Read Text File not found on canvas, dropping from palette...');
    const paletteSearch = page.locator('input[placeholder*="Search"]').first();
    if (await paletteSearch.isVisible()) {
      await paletteSearch.fill('Read Text File');
      await page.waitForTimeout(500);
    }
    const readItem = page.locator('text="Read Text File"').first();
    const canvasEl = page.locator('.react-flow__pane').first();
    if (await readItem.count() > 0) {
      const sourceHandle = await readItem.elementHandle();
      const targetHandle = await canvasEl.elementHandle();
      await page.evaluate(({ source, target }) => {
        const dt = new DataTransfer();
        source.dispatchEvent(new DragEvent('dragstart', { dataTransfer: dt, bubbles: true, cancelable: true }));
        const tRect = target.getBoundingClientRect();
        const clientX = tRect.left + 500;
        const clientY = tRect.top + 300;
        target.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
        target.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
        source.dispatchEvent(new DragEvent('dragend', { dataTransfer: dt, bubbles: true, cancelable: true }));
      }, { source: sourceHandle, target: targetHandle });
      await page.waitForTimeout(1500);
    }
    readTextNode = page.locator('.react-flow__node:has-text("Read Text File")').first();
  }

  // Click on Read Text File to inspect its properties
  console.log('Clicking on Read Text File node...');
  if (await readTextNode.count() > 0) {
    await readTextNode.click();
    await page.waitForTimeout(1000);
    console.log('Read Text File selected.');
  }

  // Now click on Message Box node
  const messageBoxNode = page.locator('.react-flow__node:has-text("Message Box")').first();
  console.log('Clicking on Message Box node...');
  await messageBoxNode.click();
  await page.waitForTimeout(1000);

  // In properties inspector, locate the variable picker button for Message Text
  console.log('Looking for variable picker button in Properties Inspector...');
  const msgVarBtn = page.locator('[data-testid="bind-var-btn-message"]').first();
  if (await msgVarBtn.isVisible()) {
    console.log('Clicking [data-testid="bind-var-btn-message"] button...');
    await msgVarBtn.click();
  } else {
    console.log('Clicking button with text {x}...');
    const xBtn = page.locator('button:has-text("{x}")').first();
    if (await xBtn.isVisible()) {
      await xBtn.click();
    } else {
      console.log('Pressing F2 keyboard shortcut...');
      await page.keyboard.press('F2');
    }
  }
  await page.waitForTimeout(1000);

  // Check if Expression & Variable Picker (F2) modal is open
  const pickerModal = page.locator('[data-testid="f2-picker-search-input"]').first();
  await pickerModal.waitFor({ timeout: 5000 });
  console.log('Picker modal is visible!');

  // Check all items in the picker
  const pickerItems = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid^="f2-picker-item-"]')).map(el => el.innerText.split('\n')[0]);
  });
  console.log('Variables in picker:', pickerItems);

  // Check if strFileContent is visible in the modal
  const strFileContentItem = page.locator('[data-testid="f2-picker-item-strFileContent"]').first();
  const isStrFileContentVisible = await strFileContentItem.isVisible();
  console.log('Is strFileContent visible in picker?', isStrFileContentVisible);

  // Take screenshot of the picker modal showing all variables including strFileContent
  const screenshotPath = path.join(artifactDir, 'v7_message_box_strFileContent_visible.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Saved screenshot to:', screenshotPath);

  await browser.close();
  console.log('Done!');
})();
