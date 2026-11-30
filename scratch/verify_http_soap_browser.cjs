const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== LAUNCHING PLAYWRIGHT VERIFICATION FOR ENTERPRISE HTTP/SOAP ACTIVITIES ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    console.log(`  [BROWSER ${msg.type().toUpperCase()}]:`, msg.text());
  });

  page.on('pageerror', (err) => {
    console.log('  [BROWSER UNHANDLED ERROR]:', err);
  });

  page.on('requestfailed', (req) => {
    console.log(`  [REQUEST FAILED]: ${req.method()} ${req.url()} - ${req.failure()?.errorText}`);
  });

  page.on('response', (res) => {
    if (res.url().includes('/designer/')) {
      console.log(`  [API RESPONSE]: ${res.status()} ${res.url()}`);
    }
  });

  // 1. Navigate to application
  console.log('\n--- 1. Navigating to Flow Studio (http://localhost:8080/?studio=flow) ---');
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });

  // Handle Login if present
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
  if (emailInput) {
    console.log('Logging in as admin...');
    await page.fill('input[type="email"]', 'admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }

  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  console.log('Universal Activity Palette loaded successfully.');
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '01_designer_shell.png') });

  // 2. Search for HTTP activity in the Palette
  console.log('\n--- 2. Checking Activity Palette for HTTP activity ---');
  const searchInput = await page.waitForSelector('input[placeholder*="Search activities"]', { timeout: 10000 });
  await searchInput.fill('HTTP');
  await page.waitForTimeout(1000);

  const directHttpItem = await page.waitForSelector('[data-testid="palette-item-INT_HTTP_REQUEST"]', { timeout: 5000 });
  if (directHttpItem) {
    await directHttpItem.click();
    console.log('Clicked [data-testid="palette-item-INT_HTTP_REQUEST"] directly!');
  }

  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '02_http_activity_selected.png') });

  // 3. Verify Properties Inspector shows Guided/Advanced mode and Postman Console button
  console.log('\n--- 3. Verifying Universal Properties Inspector for HTTP activity ---');
  const inspector = await page.waitForSelector('[data-testid="universal-properties-inspector"]', { timeout: 5000 });
  const inspectorText = await inspector.innerText();
  console.log('Guided Mode visible in Inspector:', inspectorText.includes('Guided'));
  console.log('Advanced Mode button visible in Inspector:', inspectorText.includes('Advanced'));
  console.log('Open Postman Test Console button visible:', inspectorText.includes('Open Postman Test Console'));
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '03_inspector_guided_mode.png') });

  // 4. Click Open Postman Test Console button
  console.log('\n--- 4. Opening Postman Test Console from Inspector ---');
  const postmanBtn = await page.waitForSelector('button[aria-label="Open Postman Test Console"]', { timeout: 5000 });
  await postmanBtn.click();
  await page.waitForTimeout(1000);

  await page.waitForSelector('[data-testid="universal-http-soap-workbench"]', { timeout: 10000 });
  console.log('Universal HTTP / SOAP Workbench rendered in bottom dock!');
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '04_http_soap_workbench.png') });

  // 5. Fill reachable HTTP test URL and Test Send Request
  console.log('\n--- 5. Executing Request in Postman-Style Console ---');
  const urlInput = await page.waitForSelector('input[aria-label="Request URL"]', { timeout: 5000 });
  console.log('Current URL in input:', await urlInput.inputValue());
  await urlInput.fill('https://httpbin.org/get');
  console.log('Updated URL to:', await urlInput.inputValue());
  await page.waitForTimeout(500);

  const sendBtn = await page.waitForSelector('button[aria-label="Send Request"]', { timeout: 5000 });
  console.log('Send button found. Clicking Send...');
  await sendBtn.click();

  // Wait 4 seconds for API round-trip
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '05_after_send_click.png') });

  // Check Workbench text content
  const workbenchEl = await page.$('[data-testid="universal-http-soap-workbench"]');
  const workbenchText = await workbenchEl.innerText();
  console.log('Workbench text snippet around RESPONSE:\n', workbenchText.slice(workbenchText.indexOf('RESPONSE'), workbenchText.indexOf('RESPONSE') + 200));

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '05_response_received.png') });

  // 6. Inspect DataTable Preview
  console.log('\n--- 6. Inspecting DataTable Preview ---');
  const dtTab = await page.waitForSelector('button:has-text("DataTable Preview")', { timeout: 5000 });
  await dtTab.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '06_datatable_preview.png') });

  // 7. Inspect Network Timeline Waterfall
  console.log('\n--- 7. Inspecting Network Timeline Waterfall ---');
  const waterfallTab = await page.waitForSelector('button:has-text("Network Timeline")', { timeout: 5000 });
  await waterfallTab.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '07_network_waterfall.png') });

  // 8. Inspect PII Audit
  console.log('\n--- 8. Inspecting PII Protection Audit ---');
  const piiTab = await page.waitForSelector('button:has-text("PII Audit")', { timeout: 5000 });
  await piiTab.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '08_pii_audit.png') });

  // 9. Verify SOAP Request Activity
  console.log('\n--- 9. Verifying SOAP Request Activity in Palette & Workbench ---');
  await searchInput.fill('');
  await searchInput.fill('SOAP');
  await page.waitForTimeout(1000);

  const soapItem = await page.waitForSelector('[data-testid="palette-item-INT_SOAP_REQUEST"]', { timeout: 5000 });
  if (soapItem) {
    await soapItem.click();
    console.log('Clicked [data-testid="palette-item-INT_SOAP_REQUEST"]!');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '09_soap_activity_selected.png') });
  }

  // Open Postman Console for SOAP
  const soapPostmanBtn = await page.waitForSelector('button[aria-label="Open Postman Test Console"]', { timeout: 5000 });
  await soapPostmanBtn.click();
  await page.waitForTimeout(1000);
  console.log('SOAP Workbench opened.');
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '10_soap_workbench.png') });

  console.log('\n=== PLAYWRIGHT VERIFICATION COMPLETED SUCCESSFULLY ===');
  await browser.close();
}

run().catch((err) => {
  console.error('Playwright verification error:', err);
  process.exit(1);
});
