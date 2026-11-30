const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(2000);
  
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Logging in...');
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Sid6554*');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(4000);
  }

  // Click Flow Studio
  console.log('Navigating to Flow Studio...');
  await page.click('button.nextgen-nav-item:has-text("Flow Studio")');
  await page.waitForTimeout(3000);

  // Open the flow artifact from explorer
  console.log('Opening artifact...');
  await page.click('[data-testid="explorer-artifact-item"]');
  await page.waitForTimeout(3000);

  // Select Set Variable node
  console.log('Selecting Set Variable node...');
  await page.click('.react-flow__node:has-text("Set Variable")');
  await page.waitForTimeout(2000);

  const screenshotPath = 'scratch/verified_no_duplicate_top_menu.png';
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Saved screenshot:', screenshotPath);

  // Check that the duplicate header is gone
  const hasStudioSelector = await page.$('[aria-label="Studio Selector"]');
  console.log('Has duplicate top studio selector:', !!hasStudioSelector);

  await browser.close();
})();
