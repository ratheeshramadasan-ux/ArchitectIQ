const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function verify() {
  const screenshotDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1600, height: 950 }
  });

  const page = await context.newPage();

  page.on('console', (msg) => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', (err) => console.log('PAGE_ERROR:', err.message));

  console.log('Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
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
  console.log('Canvas loaded!');

  // Ensure Palette is visible
  const paletteToggle = page.locator('button:has-text("Palette"), [data-testid="toggle-palette-btn"]').first();
  const paletteSearchInput = page.locator('input[placeholder*="Search activities"]').first();
  if (!(await paletteSearchInput.isVisible()) && (await paletteToggle.isVisible())) {
    console.log('Opening palette...');
    await paletteToggle.click();
    await page.waitForTimeout(600);
  }

  // Search "Set Variable" in Palette
  if (await paletteSearchInput.isVisible()) {
    console.log('Searching "Set Variable" in palette...');
    await paletteSearchInput.fill('Set Variable');
    await page.waitForTimeout(1000);
  }

  // Find Set Variable in Palette
  const setVarItem = page.locator('text=Set Variable').first();
  console.log('Set Variable in palette visible:', await setVarItem.isVisible());

  // Drag or double click "Set Variable" onto canvas
  if (await setVarItem.isVisible()) {
    console.log('Adding Set Variable to canvas...');
    const canvasPane = page.locator('.react-flow__pane');
    const canvasBounds = await canvasPane.boundingBox();
    if (canvasBounds) {
      const setVarBounds = await setVarItem.boundingBox();
      if (setVarBounds) {
        await page.mouse.move(setVarBounds.x + setVarBounds.width / 2, setVarBounds.y + setVarBounds.height / 2);
        await page.mouse.down();
        await page.mouse.move(canvasBounds.x + canvasBounds.width / 2 + 100, canvasBounds.y + canvasBounds.height / 2 + 50, { steps: 10 });
        await page.mouse.up();
        await page.waitForTimeout(1200);
      }
    }
  }

  // Inspect all canvas nodes and their icons
  const canvasNodes = await page.evaluate(() => {
    const results = [];
    document.querySelectorAll('.react-flow__node').forEach(node => {
      const labelEl = node.querySelector('.font-semibold, .text-xs, span');
      const label = labelEl ? labelEl.textContent.trim() : node.textContent.trim();
      const svg = node.querySelector('svg');
      const paths = svg ? Array.from(svg.querySelectorAll('path, polygon, rect, circle, line')).map(p => ({
        tag: p.tagName,
        d: p.getAttribute('d'),
        points: p.getAttribute('points')
      })) : [];
      results.push({
        id: node.getAttribute('data-id'),
        text: label.slice(0, 40),
        svgPaths: paths
      });
    });
    return results;
  });
  console.log('Canvas nodes found:', JSON.stringify(canvasNodes, null, 2));

  // Select Set Variable node on canvas if present
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first();
  if (await setVarNode.isVisible()) {
    console.log('Selecting Set Variable node on canvas...');
    await setVarNode.click();
    await page.waitForTimeout(1000);
  }

  // Take screenshot
  const screenshotPath = path.join(screenshotDir, 'aiq_v44_127_set_variable_distinct_icon.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Captured screenshot at:', screenshotPath);

  await browser.close();
  console.log('Verification script completed!');
}

verify().catch(err => {
  console.error('Error during verification:', err);
  process.exit(1);
});
