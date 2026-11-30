const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING DELETE OPTION IN PROJECT ACTION MENU & VERSION HISTORY ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    // 1. Navigate & Authenticate
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(2000);

    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      console.log('Authenticating...');
      await emailInput.fill('admin@architectiq.io');
      await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(3000);
    }

    // 2. Open Flow Studio
    console.log('Opening Flow Studio...');
    const flowStudioBtn = await page.waitForSelector('text="Flow Studio"');
    await flowStudioBtn.click();
    await page.waitForTimeout(2500);

    // 3. Locate and click Bank Guarantees folder in Project Explorer
    console.log('Clicking "Bank Guarantees" folder in Project Explorer...');
    const bgFolder = await page.waitForSelector('text="Bank Guarantees"', { timeout: 8000 });
    await bgFolder.click();
    await page.waitForTimeout(1500);

    // 4. Verify Project View is visible
    await page.waitForSelector('[data-testid="folder-project-inventory-view"]', { timeout: 6000 });
    console.log('✓ Project View visible in center panel.');

    // 5. Click the "..." more actions button on the project row
    console.log('Opening project row action menu...');
    const moreBtn = await page.waitForSelector('button[title="More Project Actions"]', { timeout: 5000 });
    await moreBtn.click();
    await page.waitForTimeout(600);

    // 6. Verify Delete option is visible and available
    console.log('Verifying Delete option in action menu...');
    const deleteBtn = await page.waitForSelector('button:has-text("Delete")', { timeout: 3000 });
    const deleteText = await deleteBtn.innerText();
    console.log('✓ Delete action found in menu:', deleteText.trim());

    // Capture screenshot of action menu with Delete option visible!
    const shotPath = path.join(SCREENSHOT_DIR, 'aiq_v44_project_action_menu_delete_option.png');
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log('✓ Captured screenshot of action menu with Delete option:', shotPath);

    // 7. Click Version History from action menu
    console.log('Opening Version History modal...');
    const versionHistoryBtn = await page.waitForSelector('button:has-text("Version History")');
    await versionHistoryBtn.click();
    await page.waitForTimeout(1000);

    // 8. Verify Version History modal
    await page.waitForSelector('h3:has-text("Version History")', { timeout: 4000 });
    console.log('✓ Version History modal opened.');

    // Verify Delete button exists for non-live snapshot
    const verDeleteBtn = await page.waitForSelector('button:has-text("Delete")', { timeout: 3000 });
    console.log('✓ Delete button found in Version History snapshot.');

    const versionHistoryShotPath = path.join(SCREENSHOT_DIR, 'aiq_v44_version_history_delete_option.png');
    await page.screenshot({ path: versionHistoryShotPath, fullPage: false });
    console.log('✓ Captured screenshot of Version History modal:', versionHistoryShotPath);

    console.log('\n=== VERIFICATION FINISHED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Verification failed:', err);
    const errPath = path.join(SCREENSHOT_DIR, 'aiq_delete_opt_err.png');
    await page.screenshot({ path: errPath, fullPage: false }).catch(() => {});
  } finally {
    await browser.close();
  }
}

run();
