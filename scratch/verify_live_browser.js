const { chromium } = require('../apps/web-studio/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(2000);
  
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Logging in...');
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Sid6554*');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }
  
  const wfBtn = await page.waitForSelector('text="Workspaces & Folders"', { timeout: 5000 }).catch(() => null);
  if (wfBtn) {
    console.log('Navigating to Workspaces & Folders...');
    await wfBtn.click();
    await page.waitForTimeout(3000);
  }
  
  const screenshotPath = 'screenshots/live_verified_workspace_folders.png';
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Screenshot saved to:', screenshotPath);
  
  const folderNames = await page.$$eval('span, div', els => 
    els.map(e => e.innerText).filter(t => t && (t.includes('Trade Finance') || t.includes('Treasury') || t.includes('Payments') || t.includes('Claims') || t.includes('Hello Message')))
  );
  console.log('Visible elements matching keywords:', [...new Set(folderNames.slice(0, 15))]);
  
  await browser.close();
})();
