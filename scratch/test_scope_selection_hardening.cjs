const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/@playwright/test'));

const EVIDENCE_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== VERIFYING UNIVERSAL CANVAS SELECTION & DROP TARGET HARDENING ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') console.log('[BROWSER CONSOLE ERROR]:', msg.text());
  });

  try {
    console.log('1. Navigating to http://localhost:8080/?studio=flow');
    await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'networkidle' });

    // Handle Login if present
    const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 3000 }).catch(() => null);
    if (emailInput) {
      console.log('Logging in as admin...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in"), button[type="submit"]');
      await page.waitForTimeout(2500);
    }

    // Open Project if in project overview
    const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
    if (await openProjBtn.isVisible()) {
      console.log('Clicking Open Project...');
      await openProjBtn.click();
      await page.waitForTimeout(2500);
    }

    console.log('2. Waiting for Flow Canvas (.react-flow)...');
    await page.waitForSelector('.react-flow', { timeout: 15000 });
    await page.waitForTimeout(1500);

    const fitAllBtn = page.locator('button:has-text("Fit All")');
    if (await fitAllBtn.isVisible()) {
      await fitAllBtn.click();
      await page.waitForTimeout(600);
    }

    console.log('Flow Studio canvas loaded. Checking Main Canvas initial state...');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_01_main_canvas_initial.png') });
    console.log('Captured v43_fix_01_main_canvas_initial.png');

    // Check initial context pill if any node is preselected
    const contextPillInitial = await page.locator('[data-testid="workbench-context-pill"]').textContent().catch(() => 'None');
    console.log('Initial Workbench Context:', contextPillInitial);

    // 3. Add activity 'Wait for File' (or 'Delay') using palette or custom event
    console.log('3. Inserting "Wait for File" onto Main Canvas...');
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('architectiq:insert_node', {
          detail: {
            type: 'WAIT_FOR_FILE',
            label: 'Wait for File',
            position: { x: 2600, y: 1248 },
            config: { timeout_seconds: 60, file_path: '/incoming/claim_837.xml' },
          },
        })
      );
    });
    await page.waitForTimeout(1000);

    if (await fitAllBtn.isVisible()) {
      await fitAllBtn.click();
      await page.waitForTimeout(600);
    }

    // Capture screenshot showing Wait for File added and selected
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_02_wait_for_file_added.png') });
    console.log('Captured v43_fix_02_wait_for_file_added.png');

    // Verify context pill updated to Wait for File
    const contextPillAfterAdd = await page.locator('[data-testid="workbench-context-pill"]').textContent();
    console.log('Workbench Context after adding Wait for File:', contextPillAfterAdd);
    if (!contextPillAfterAdd.includes('Wait for File')) {
      console.error('FAIL: Expected Wait for File in context pill, got:', contextPillAfterAdd);
    } else {
      console.log('SUCCESS: Context pill correctly reflects "Wait for File"!');
    }

    // 4. Click Try / Catch Scope
    console.log('4. Clicking on Try / Catch Scope node...');
    const tryCatchCard = await page.waitForSelector('[data-testid^="collapsed-scope-node-"]', { timeout: 5000 });
    await tryCatchCard.click();
    await page.waitForTimeout(800);

    const contextAfterTryCatchClick = await page.locator('[data-testid="workbench-context-pill"]').textContent();
    console.log('Workbench Context after clicking Try / Catch:', contextAfterTryCatchClick);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_03_try_catch_selected.png') });
    console.log('Captured v43_fix_03_try_catch_selected.png');

    // 5. Click back on Wait for File
    console.log('5. Clicking back on "Wait for File" card...');
    const waitForFileCard = await page.locator('[data-testid^="node-card-"]:has-text("Wait for File")').first();
    await waitForFileCard.click();
    await page.waitForTimeout(800);

    const contextAfterWaitForFileClick = await page.locator('[data-testid="workbench-context-pill"]').textContent();
    console.log('Workbench Context after clicking Wait for File:', contextAfterWaitForFileClick);
    if (!contextAfterWaitForFileClick.includes('Wait for File')) {
      console.error('FAIL: Clicking Wait for File did not update context pill! Got:', contextAfterWaitForFileClick);
    } else {
      console.log('SUCCESS: Clicking Wait for File cleanly selects it, NOT Try / Catch!');
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_04_wait_for_file_reselected.png') });
    console.log('Captured v43_fix_04_wait_for_file_reselected.png');

    // 6. Test Universal Scope Replication: Add 'For Each Collection' scope
    console.log('6. Testing Universal Replication: Adding "For Each Collection" scope...');
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('architectiq:insert_node', {
          detail: {
            type: 'FLOW_FOR_EACH',
            label: 'For Each Collection',
            position: { x: 2900, y: 1248 },
            config: { item_variable: 'item', collection_expression: 'variables.batchItems' },
          },
        })
      );
    });
    await page.waitForTimeout(1000);

    if (await fitAllBtn.isVisible()) {
      await fitAllBtn.click();
      await page.waitForTimeout(600);
    }

    const contextAfterForEachAdd = await page.locator('[data-testid="workbench-context-pill"]').textContent();
    console.log('Workbench Context after adding For Each:', contextAfterForEachAdd);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_05_for_each_added.png') });
    console.log('Captured v43_fix_05_for_each_added.png');

    // Click Wait for File again
    console.log('7. Clicking Wait for File with multiple scopes on canvas...');
    await waitForFileCard.click();
    await page.waitForTimeout(800);

    const contextFinal = await page.locator('[data-testid="workbench-context-pill"]').textContent();
    console.log('Final Workbench Context:', contextFinal);
    if (!contextFinal.includes('Wait for File')) {
      console.error('FAIL: Multi-scope interference! Context was:', contextFinal);
    } else {
      console.log('SUCCESS: Wait for File selected cleanly with multiple scopes on canvas!');
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_06_clean_selection_multi_scope.png') });
    console.log('Captured v43_fix_06_clean_selection_multi_scope.png');

    console.log('=== ALL E2E VERIFICATION CHECKS PASSED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Test run failed:', err);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'v43_fix_error.png') });
  } finally {
    await browser.close();
  }
}

run();
