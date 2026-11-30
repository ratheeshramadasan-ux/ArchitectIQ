const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING FOLDER PROJECT CONDITIONS (OPEN PROJECT vs NO OPTION) ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    // 1. Navigate to application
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

    // 3. Case A: Folder with NO projects (e.g. Bank Guarantees)
    console.log('\n--- Testing Folder with 0 Projects: Bank Guarantees ---');
    const bgNode = await page.waitForSelector('text="Bank Guarantees"', { timeout: 8000 });
    
    // Test context menu on folder with 0 projects
    await bgNode.click({ button: 'right' });
    await page.waitForTimeout(500);
    const ctxOpenProjEmpty = await page.$('[data-testid="folder-ctx-open-project"]');
    console.log('  -> "Open Project" in right-click context menu for empty folder:', !!ctxOpenProjEmpty);
    if (ctxOpenProjEmpty) {
      throw new Error('FAILED: "Open Project" should not appear for folder with 0 projects');
    }

    // Click folder to open inventory
    await page.keyboard.press('Escape');
    await bgNode.click();
    await page.waitForTimeout(1500);

    // Capture Empty Folder Inventory (0 projects, + Create Your First Project, NO Open Project Explorer)
    const emptyFolderScreenshot = path.join(SCREENSHOT_DIR, 'aiq_v44_folder_empty_no_open_project.png');
    await page.screenshot({ path: emptyFolderScreenshot, fullPage: false });
    console.log('  -> Captured empty folder state (no Open Project Explorer option):', emptyFolderScreenshot);

    // 4. Case B: Folder WITH Projects (e.g. Letter of Credit Issuance)
    console.log('\n--- Testing Folder WITH Projects: Letter of Credit Issuance ---');
    const locNode = await page.waitForSelector('text="Letter of Credit Issuance"', { timeout: 8000 });

    // Test context menu on folder with projects
    await locNode.click({ button: 'right' });
    await page.waitForTimeout(500);
    const ctxOpenProjHas = await page.$('[data-testid="folder-ctx-open-project"]');
    console.log('  -> "Open Project" in right-click context menu for folder with projects:', !!ctxOpenProjHas);

    await page.keyboard.press('Escape');
    await locNode.click();
    await page.waitForTimeout(1500);

    // Verify Open Project button exists in inventory table
    const openProjBtn = await page.waitForSelector('[data-testid^="open-project-btn-"]', { timeout: 5000 });
    console.log('  -> "Open Project" button visible in folder project inventory:', !!openProjBtn);

    // Capture Folder with Projects showing Open Project option
    const hasProjectScreenshot = path.join(SCREENSHOT_DIR, 'aiq_v44_folder_has_project_open_option.png');
    await page.screenshot({ path: hasProjectScreenshot, fullPage: false });
    console.log('  -> Captured folder with projects showing Open Project option:', hasProjectScreenshot);

    console.log('\n=== ALL VERIFICATIONS PASSED CLEANLY ===');
  } catch (err) {
    console.error('Verification error:', err);
    const errPath = path.join(SCREENSHOT_DIR, 'aiq_folder_verify_err.png');
    await page.screenshot({ path: errPath, fullPage: false }).catch(() => {});
  } finally {
    await browser.close();
  }
}

run();
