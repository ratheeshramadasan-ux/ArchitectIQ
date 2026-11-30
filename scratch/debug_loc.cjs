const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

async function inspect() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(2000);
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2500);
  }
  const flowStudioBtn = await page.waitForSelector('button:has-text("Flow Studio"), a:has-text("Flow Studio")');
  await flowStudioBtn.click();
  await page.waitForTimeout(2500);

  const loc = await page.waitForSelector('text="Letter of Credit Issuance"');
  await loc.click();
  await page.waitForTimeout(2000);

  await page.screenshot({ path: 'scratch/loc_clicked.png' });
  const buttons = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map(b => ({
    text: b.innerText.trim(),
    testId: b.getAttribute('data-testid'),
    className: b.className
  })));
  console.log('ALL BUTTONS FOUND:', JSON.stringify(buttons, null, 2));

  await browser.close();
}
inspect().catch(console.error);
