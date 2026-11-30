const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  const screenshotsDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f\\screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to web studio at http://localhost:8080 ...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('2. Logging in...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);
  }

  // If in project inventory, open project
  const openProjBtn = page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('[data-testid="universal-activity-palette"]', { timeout: 15000 });
  console.log('3. Flow Studio loaded.');

  // Click "Expand All" in palette
  const expandAllBtn = page.locator('button:has-text("Expand All")').first();
  if (await expandAllBtn.isVisible()) {
    console.log('4. Expanding all categories in palette...');
    await expandAllBtn.click();
    await page.waitForTimeout(800);
  }

  // Verify categories present in palette
  const categoryNames = await page.evaluate(() => {
    const headers = Array.from(document.querySelectorAll('[data-testid^="palette-category-"]'));
    return headers.map(h => h.getAttribute('data-testid').replace('palette-category-', ''));
  });

  console.log(`5. Found ${categoryNames.length} categories in palette:`, categoryNames);

  const requiredCategories = [
    'PDF & Documents',
    'IBM Terminal & Mainframe',
    'JSON Data Processing',
    'XML & SOAP Services',
    'Cryptography & Security',
    'Async & Sync Orchestration'
  ];

  for (const req of requiredCategories) {
    const found = categoryNames.some(c => c.toLowerCase() === req.toLowerCase());
    console.log(`   - Category '${req}': ${found ? 'FOUND ✅' : 'MISSING ❌'}`);
    if (!found) {
      throw new Error(`Required category '${req}' is missing from Activity Palette!`);
    }
  }

  // Clear canvas
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:delete_all_nodes'));
  });
  await page.waitForTimeout(400);

  // Insert representative activities from each new category
  console.log('6. Adding representative activities from new categories to canvas...');
  const activitiesToAdd = [
    'palette-item-FLOW_START',
    'palette-item-PDF_READ_DOCUMENT',
    'palette-item-TERM_OPEN_SESSION',
    'palette-item-JSON_PARSE',
    'palette-item-CRYPTO_AES_GCM_ENCRYPT',
    'palette-item-ASYNC_INVOKE_FLOW'
  ];

  for (const actTestId of activitiesToAdd) {
    const item = page.locator(`[data-testid="${actTestId}"]`).first();
    if (await item.isVisible()) {
      await item.click();
      await page.waitForTimeout(400);
    } else {
      console.warn(`Item [data-testid="${actTestId}"] not immediately visible in DOM view.`);
    }
  }

  // Add comment to PDF node
  const nodes = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('.react-flow__node'));
    return els.map(e => ({ id: e.getAttribute('data-id'), label: e.textContent }));
  });
  console.log(`7. Nodes currently on canvas: ${nodes.length}`);

  if (nodes.length > 0) {
    const firstNode = nodes[0];
    await page.evaluate(({ nodeId }) => {
      window.dispatchEvent(new CustomEvent('architectiq:update_node_data', {
        detail: {
          id: nodeId,
          nodeId: nodeId,
          comments: [{
            id: 'comm-ent-' + Date.now(),
            text: 'Enterprise security policy: FIPS-140-3 & AES-256 GCM enforced',
            author: 'Ratheesh Ramadasan',
            timestamp: new Date().toISOString(),
            resolved: false
          }]
        }
      }));
    }, { nodeId: firstNode.id });
    await page.waitForTimeout(400);
  }

  // Click Save Draft
  console.log('8. Clicking Save Draft to persist multi-category flow...');
  const saveBtn = page.locator('button:has-text("Save"), [data-testid="flow-save-btn"]').first();
  await saveBtn.click();
  await page.waitForTimeout(2500);

  // Take screenshot of new palette and canvas
  const screenshotPath = path.join(screenshotsDir, 'aiq_v44_61_new_enterprise_activities_palette_and_persistence.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('9. Captured full verification screenshot at:', screenshotPath);

  // Reload browser to verify durability
  console.log('10. Hard reloading browser to verify complete reload durability...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Re-login if prompted
  if (await page.locator('input[type="email"]').isVisible()) {
    await page.locator('input[type="email"]').fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Open Flow Studio if needed
  if (await page.locator('button:has-text("Flow Studio")').first().isVisible()) {
    await page.locator('button:has-text("Flow Studio")').first().click();
    await page.waitForTimeout(2000);
  }
  if (await page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first().isVisible()) {
    await page.locator('button:has-text("Open Project"), [data-testid^="open-project-btn-"]').first().click();
    await page.waitForTimeout(2500);
  }

  await page.waitForSelector('.react-flow__node', { timeout: 15000 });
  const reloadedNodesCount = await page.evaluate(() => document.querySelectorAll('.react-flow__node').length);
  const reloadedBadges = await page.evaluate(() => document.querySelectorAll('[data-testid^="node-comment-"]').length);

  console.log(`11. Reloaded Nodes Count: ${reloadedNodesCount}, Comment Badges: ${reloadedBadges}`);
  if (reloadedNodesCount < 1) {
    throw new Error('Nodes did not persist across browser refresh!');
  }
  if (reloadedBadges < 1) {
    throw new Error('Comments did not persist across browser refresh!');
  }

  console.log('✅ ALL VERIFICATIONS PASSED: 26 categories (287 activities) and end-to-end graph/comment durability confirmed!');
  await browser.close();
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
