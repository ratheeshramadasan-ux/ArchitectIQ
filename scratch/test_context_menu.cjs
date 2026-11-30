const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(2000);
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2500);
  }
  const flowStudioBtn = await page.waitForSelector('text="Flow Studio"', { timeout: 10000 });
  await flowStudioBtn.click();
  await page.waitForTimeout(2000);

  const newWf = await page.$('button:has-text("New Workflow")');
  if (newWf && await newWf.isVisible()) {
    await newWf.click();
    await page.waitForTimeout(1500);
  }

  const collapsedPalette = await page.$('[data-testid="collapsed-palette-strip"]');
  if (collapsedPalette && await collapsedPalette.isVisible()) {
    await collapsedPalette.click();
    await page.waitForTimeout(600);
  }

  const startItem = await page.waitForSelector('text="Manual Start"', { timeout: 5000 });
  await startItem.click();
  await page.waitForTimeout(1500);

  const nodeEl = await page.waitForSelector('.react-flow__node', { timeout: 5000 });
  console.log('nodeEl found!');

  // Collapse workbench if open so it doesn't overlap canvas
  const closeWorkbenchBtn = await page.$('[data-testid="collapse-workbench-btn"]');
  if (closeWorkbenchBtn && await closeWorkbenchBtn.isVisible()) {
    await closeWorkbenchBtn.click();
    await page.waitForTimeout(500);
  } else {
    const wbToggle = await page.$('button:has-text("Workbench")');
    if (wbToggle) {
      // or toggle with Ctrl+J
      await page.keyboard.press('Control+j');
      await page.waitForTimeout(500);
    }
  }

  const box = await nodeEl.boundingBox();
  console.log('nodeEl boundingBox after collapsing workbench:', box);

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const elementAtPoint = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return {
      tagName: el ? el.tagName : null,
      className: el ? el.className : null,
      closestNode: el ? !!el.closest('.react-flow__node') : false,
      closestMinimap: el ? !!el.closest('.react-flow__minimap') : false,
    };
  }, { x: centerX, y: centerY });
  console.log('Element at center point now:', elementAtPoint);

  // Now trigger mouse right click at that point
  await page.mouse.click(centerX, centerY, { button: 'right' });
  await page.waitForTimeout(1000);

  const menu = await page.$('[data-testid^="context-menu-"]');
  console.log('Menu after page.mouse.click:', !!menu);

  // Also check if any element has contextmenu listener or what happens if we dispatch directly on the node
  const dispatchResult = await page.evaluate(el => {
    const evt = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: 200,
      clientY: 200
    });
    el.dispatchEvent(evt);
    return document.querySelector('[data-testid^="context-menu-"]') ? 'MENU_FOUND' : 'MENU_NOT_FOUND';
  }, nodeEl);
  console.log('Direct dispatch on nodeEl:', dispatchResult);

  await browser.close();
})();
