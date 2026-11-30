const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/');

  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
  if (emailInput) {
    await emailInput.fill('ratheesh.ramadasan@gmail.com');
    await page.fill('input[type="password"]', 'Sid6554*');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(3000);
  }

  const wfBtn = await page.waitForSelector('[data-testid="nav-workspaces-folders"]', { timeout: 8000 }).catch(async () => {
    return await page.waitForSelector('button:has-text("Workspaces")', { timeout: 4000 });
  });
  if (wfBtn) {
    await wfBtn.click();
    await page.waitForTimeout(2000);
  }

  // Switch to Citibank Global if needed
  const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 }).catch(() => null);
  if (orgSelect) {
    const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
    const citiOrg = orgOptions.find(o => o.text.includes('Citibank'));
    if (citiOrg) {
      await orgSelect.selectOption(citiOrg.value);
      await page.waitForTimeout(2000);
    }
  }

  // Select Trade Finance
  const tfNode = await page.waitForSelector('.v44-tree-node:has-text("Trade Finance")', { timeout: 5000 }).catch(() => null);
  if (tfNode) {
    await tfNode.click();
    await page.waitForTimeout(1000);
  }

  // Click Governance tab
  const govTab = await page.waitForSelector('button:has-text("Governance")', { timeout: 5000 }).catch(() => null);
  if (govTab) {
    await govTab.click();
    await page.waitForTimeout(1000);
  }

  // Click Audit Logs sub-tab
  const auditTab = await page.waitForSelector('button:has-text("Audit Logs")', { timeout: 5000 }).catch(() => null);
  if (auditTab) {
    await auditTab.click();
    await page.waitForTimeout(1500);
  }

  const evidencePath = path.join('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots', 'aiq_v44_41_clean_audit_logs_actor_and_details.png');
  await page.screenshot({ path: evidencePath });
  console.log('Saved screenshot to:', evidencePath);

  await browser.close();
})();
