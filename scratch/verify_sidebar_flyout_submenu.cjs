const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:8080 ...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1500);

  // Login if necessary
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Check if sidebar is expanded, and collapse it if so
  const aside = page.locator('aside.nextgen-sidebar');
  const isCollapsed = await aside.evaluate(el => el.classList.contains('collapsed'));
  console.log('Is sidebar initially collapsed:', isCollapsed);

  if (!isCollapsed) {
    const collapseBtn = page.locator('button[title="Collapse sidebar"]').first();
    await collapseBtn.click();
    await page.waitForTimeout(600);
  }

  // Find the Design & Development group button in collapsed mode
  const designDevBtn = page.locator('.collapsed-nav-group-btn[aria-label="DESIGN & DEVELOPMENT"]');
  await designDevBtn.waitFor({ state: 'visible', timeout: 5000 });
  const btnBox = await designDevBtn.boundingBox();
  console.log('DESIGN & DEVELOPMENT button bounding box:', btnBox);

  // 1. Hover over the button
  await page.mouse.move(btnBox.x + btnBox.width / 2, btnBox.y + btnBox.height / 2);
  await page.waitForTimeout(300);

  // Check popover is visible
  const popover = page.locator('.sidebar-collapsed-flyout-popover');
  await popover.waitFor({ state: 'visible', timeout: 3000 });
  const popoverBox = await popover.boundingBox();
  console.log('Popover bounding box:', popoverBox);

  // 2. Simulate user slowly moving the mouse across the gap towards the submenu item "Agent Studio"
  const startX = btnBox.x + btnBox.width / 2;
  const startY = btnBox.y + btnBox.height / 2;
  const targetX = popoverBox.x + 60;
  const targetY = popoverBox.y + 70; // Over one of the items

  console.log(`Moving mouse smoothly from (${startX}, ${startY}) to (${targetX}, ${targetY}) in 10 steps...`);
  for (let step = 1; step <= 10; step++) {
    const currX = startX + (targetX - startX) * (step / 10);
    const currY = startY + (targetY - startY) * (step / 10);
    await page.mouse.move(currX, currY);
    await page.waitForTimeout(30); // 30ms per step = 300ms transit
  }

  await page.waitForTimeout(400);

  // 3. Verify popover is STILL visible
  const isVisibleAfterMove = await popover.isVisible();
  console.log('Is popover visible after cursor transition:', isVisibleAfterMove);

  const screenshotPath1 = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441/v20_sidebar_submenu_hovered.png';
  await page.screenshot({ path: screenshotPath1 });
  console.log('Saved hover screenshot:', screenshotPath1);

  // 4. Click an item inside the popover, e.g. "Agent Studio"
  const agentStudioItem = popover.locator('.flyout-popover-item:has-text("Agent Studio")');
  console.log('Agent Studio item count:', await agentStudioItem.count());
  await agentStudioItem.click();
  await page.waitForTimeout(1000);

  // 5. Verify navigation occurred
  const screenshotPath2 = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441/v20_sidebar_submenu_clicked_navigation.png';
  await page.screenshot({ path: screenshotPath2 });
  console.log('Saved navigation screenshot:', screenshotPath2);

  // 6. Test click-to-pin behavior as well
  console.log('Testing click-to-pin behavior...');
  await designDevBtn.click();
  await page.waitForTimeout(400);
  console.log('Is popover visible after click (pinned):', await popover.isVisible());

  // Move mouse far away to center of screen (e.g. 500, 500)
  await page.mouse.move(500, 500);
  await page.waitForTimeout(500);
  console.log('Is popover still visible after moving mouse away while pinned:', await popover.isVisible());

  const screenshotPath3 = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441/v20_sidebar_submenu_pinned.png';
  await page.screenshot({ path: screenshotPath3 });
  console.log('Saved pinned screenshot:', screenshotPath3);

  // Click outside to unpin
  await page.mouse.click(500, 500);
  await page.waitForTimeout(500);
  console.log('Is popover visible after clicking outside:', await popover.isVisible());

  await browser.close();
  console.log('Verification completed successfully!');
})();
