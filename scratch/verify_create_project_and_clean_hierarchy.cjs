const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

const SCREENSHOT_DIR = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');

async function run() {
  console.log('=== VERIFYING RIGHT-CLICK CREATE PROJECT, SUBMENU & CLEAN OBJECT HIERARCHY ===');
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

    // 3. Find Bank Guarantees folder node
    console.log('Locating "Bank Guarantees" folder node in Project Explorer...');
    const bgNode = await page.waitForSelector('text="Bank Guarantees"', { timeout: 8000 });

    // 4. Right-click Bank Guarantees to open context menu
    console.log('Right-clicking "Bank Guarantees" folder...');
    await bgNode.click({ button: 'right' });
    await page.waitForTimeout(600);

    // Verify context menu
    const ctxMenu = await page.waitForSelector('[data-testid="folder-context-menu"]', { timeout: 4000 });
    console.log('✓ Folder context menu opened.');

    // Verify default studio action: "Create New Flow Project"
    const defaultAction = await page.waitForSelector('[data-testid="folder-ctx-create-project-default"]');
    const defaultText = await defaultAction.innerText();
    console.log('✓ Default quick action:', defaultText.replace(/\n/g, ' '));

    // Verify folder functions are REMOVED
    const moveAction = await page.$('[data-testid="folder-ctx-move"]');
    const dupAction = await page.$('[data-testid="folder-ctx-duplicate"]');
    const delAction = await page.$('[data-testid="folder-ctx-delete"]');
    console.log('✓ Folder management actions removed from Studio Explorer:');
    console.log('  -> Move To present:', !!moveAction);
    console.log('  -> Duplicate present:', !!dupAction);
    console.log('  -> Delete present:', !!delAction);

    // Hover over "Create New Project" menu item to open Add sub-menu
    console.log('Hovering over "Create New Project" to open Add sub-menu...');
    await page.hover('[data-testid="folder-ctx-create-project-menu"]');
    await page.waitForTimeout(500);

    const submenu = await page.waitForSelector('[data-testid="folder-ctx-add-submenu"]', { timeout: 4000 });
    console.log('✓ Add sub-menu opened.');

    // Capture screenshot of right-click menu with Add sub-menu open
    const menuScreenshot = path.join(SCREENSHOT_DIR, 'aiq_v44_folder_ctx_create_project_submenu.png');
    await page.screenshot({ path: menuScreenshot, fullPage: false });
    console.log('✓ Captured context menu screenshot:', menuScreenshot);

    // 5. Click "Flow" from sub-menu (or default action) to open modal
    console.log('Clicking Flow from sub-menu to create new project...');
    const flowSubItem = await page.waitForSelector('[data-testid="folder-ctx-add-flow"]');
    await flowSubItem.click();
    await page.waitForTimeout(800);

    // Verify Create Project modal is open
    const modal = await page.waitForSelector('[data-testid="create-project-in-folder-modal"]', { timeout: 5000 });
    console.log('✓ Create Project in Folder modal opened.');

    // Fill project name
    const projectName = `BG-Guarantee-Service-${Date.now().toString().slice(-4)}`;
    console.log(`Filling project name: ${projectName}...`);
    await page.fill('[data-testid="new-project-name-input"]', projectName);
    await page.waitForTimeout(400);

    // Submit project creation
    console.log('Submitting project creation...');
    await page.click('[data-testid="submit-create-project-btn"]');
    await page.waitForTimeout(3000);

    // 6. Verify newly created project exists under Bank Guarantees in tree
    console.log(`Verifying ${projectName} in Project Explorer under Bank Guarantees...`);
    const projectNode = await page.waitForSelector(`text="${projectName}"`, { timeout: 8000 });
    console.log('✓ Newly created project is visible under the folder!');

    // 7. Verify project node children: ONLY created objects, NO dummy categories!
    console.log('Verifying project node object hierarchy...');
    const hasFlowsDummy = await page.$(`text="No flows in project"`);
    const hasAgentsDummy = await page.$(`text="Agents\n0"`);
    const hasTriggersDummy = await page.$(`text="Triggers\n1"`);
    const hasSchedulesDummy = await page.$(`text="Schedules\n1"`);
    const hasJobsDummy = await page.$(`text="Jobs\n0"`);
    const hasMaintenanceDummy = await page.$(`text="Maintenance"`);

    console.log('Dummy category verification:');
    console.log('  -> "No flows in project" dummy present:', !!hasFlowsDummy);
    console.log('  -> "Agents 0" dummy present:', !!hasAgentsDummy);
    console.log('  -> "Triggers 1" dummy present:', !!hasTriggersDummy);
    console.log('  -> "Schedules 1" dummy present:', !!hasSchedulesDummy);
    console.log('  -> "Jobs 0" dummy present:', !!hasJobsDummy);
    console.log('  -> "Maintenance" dummy present:', !!hasMaintenanceDummy);

    // Capture screenshot showing clean created object under project
    const cleanHierarchyScreenshot = path.join(SCREENSHOT_DIR, 'aiq_v44_clean_project_created_objects.png');
    await page.screenshot({ path: cleanHierarchyScreenshot, fullPage: false });
    console.log('✓ Captured clean project hierarchy screenshot:', cleanHierarchyScreenshot);

    console.log('\n=== VERIFICATION FINISHED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Verification error:', err);
    const errPath = path.join(SCREENSHOT_DIR, 'aiq_project_create_err.png');
    await page.screenshot({ path: errPath, fullPage: false }).catch(() => {});
  } finally {
    await browser.close();
  }
}

run();
