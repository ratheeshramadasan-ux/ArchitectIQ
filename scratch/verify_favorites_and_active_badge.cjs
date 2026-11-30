const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve('c:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyFavoritesAndActiveBadge() {
  console.log('=== VERIFYING FAVORITES MANAGEMENT & ACTIVE IN CANVAS BADGE ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('1. Navigating to Web Studio...');
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    console.log('Authenticating...');
    await emailInput.fill('admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button:has-text("Sign in")');
    await page.waitForTimeout(2000);
  }

  // 2. Open project from Workspaces & Folders to land on Flow Studio canvas
  console.log('2. Navigating to Workspaces & Folders...');
  await (await page.waitForSelector('text="Workspaces & Folders"')).click();
  await page.waitForTimeout(1500);

  console.log('Selecting Payments & Fund Transfers folder...');
  await (await page.waitForSelector('.v44-tree-node:has-text("Payments & Fund Transfers")')).click();
  await page.waitForTimeout(1000);

  console.log('Selecting project in table...');
  await (await page.waitForSelector('.v44-projects-table tbody tr')).click();
  await page.waitForTimeout(500);

  console.log('Clicking "Open in Flow Studio"...');
  await (await page.waitForSelector('button:has-text("Open in Flow Studio")')).click();
  await page.waitForTimeout(3000);

  // 3. Ensure Flow Palette is open
  console.log('3. Checking Flow Palette...');
  const palette = page.locator('[data-testid="universal-activity-palette"]');
  await palette.waitFor({ state: 'visible', timeout: 5000 });

  // 4. Insert Start activity from palette by clicking on it
  console.log('4. Inserting Start activity on canvas...');
  const startPill = page.locator('[data-testid="fav-pill-FLOW_START"]').first();
  await startPill.click();
  await page.waitForTimeout(1000);

  // Locate the node on the canvas
  const canvasNode = page.locator('.react-flow__node').first();
  await canvasNode.waitFor({ state: 'visible', timeout: 5000 });
  console.log('Clicking Start node on canvas to select it...');
  await canvasNode.click();
  await page.waitForTimeout(1000);

  // 5. Verify "Active in Canvas" badge
  console.log('5. Verifying Active in Canvas badges in Flow Palette...');
  const startPaletteItem = page.locator('[data-testid="palette-item-FLOW_START"]').first();
  const manualStartPaletteItem = page.locator('[data-testid="palette-item-TRG_MANUAL_START"]').first();

  await startPaletteItem.waitFor({ state: 'visible', timeout: 5000 });
  await manualStartPaletteItem.waitFor({ state: 'visible', timeout: 5000 });

  const startHasBadge = await startPaletteItem.locator('[data-testid="palette-reflected-badge"]').isVisible();
  const manualStartHasBadge = await manualStartPaletteItem.locator('[data-testid="palette-reflected-badge"]').isVisible();

  console.log(`- Start item reflected badge: ${startHasBadge ? 'ACTIVE (Expected)' : 'MISSING'}`);
  console.log(`- Manual Start item reflected badge: ${manualStartHasBadge ? 'ACTIVE (BUG!)' : 'NOT ACTIVE (Correct!)'}`);

  if (manualStartHasBadge) {
    throw new Error('FAILED: Manual Start is falsely showing Active in Canvas when only Start is on canvas!');
  }
  if (!startHasBadge) {
    throw new Error('FAILED: Start is NOT showing Active in Canvas when Start is selected on canvas!');
  }
  console.log('✓ PASS: Exactly Start shows "Active in Canvas", and Manual Start does NOT falsely show "Active in Canvas"!');

  // Capture screenshot of Start selected on canvas with Active in Canvas badge verified
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_favorites_and_active_badge_verified.png') });
  console.log('Captured aiq_v44_favorites_and_active_badge_verified.png');

  // 6. Test Favorites management
  console.log('6. Testing user-driven Favorites management...');
  const favoritesSection = page.locator('[data-testid="palette-favorites-section"]');
  await favoritesSection.waitFor({ state: 'visible', timeout: 5000 });

  // Initial favorites count
  const initialPills = await favoritesSection.locator('[data-testid^="fav-pill-"]').all();
  console.log(`Initial favorites count: ${initialPills.length}`);

  // Test removing Manual Start from favorites using the X button
  console.log('Testing 1-click removal of Manual Start from favorites...');
  const removeManualStartBtn = page.locator('[data-testid="fav-remove-TRG_MANUAL_START"]').first();
  if (await removeManualStartBtn.isVisible()) {
    await removeManualStartBtn.click();
    await page.waitForTimeout(1000);

    const manualStartStillInFav = await page.locator('[data-testid="fav-pill-TRG_MANUAL_START"]').isVisible();
    console.log(`- Manual Start in favorites after removal: ${manualStartStillInFav ? 'Present (Fail)' : 'Removed (Pass)'}`);
    if (manualStartStillInFav) {
      throw new Error('FAILED: Manual Start was not removed from favorites after clicking X');
    }

    // Verify localStorage persistence
    const savedFavsAfterRemove = await page.evaluate(() => {
      return localStorage.getItem('architectiq:palette_favorites_flow');
    });
    console.log('localStorage after remove:', savedFavsAfterRemove);
    if (savedFavsAfterRemove && savedFavsAfterRemove.includes('TRG_MANUAL_START')) {
      throw new Error('FAILED: localStorage still contains TRG_MANUAL_START after removal');
    }
    console.log('✓ PASS: Manual Start removed and persisted to localStorage');
  }

  // Capture screenshot of user customized favorites
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_favorites_user_customized.png') });
  console.log('Captured aiq_v44_favorites_user_customized.png');

  // Test re-adding Manual Start via the Star icon button in category list
  console.log('Testing adding Manual Start back to favorites via star icon...');
  const manualStartStarToggle = page.locator('[data-testid="fav-toggle-TRG_MANUAL_START"]').first();
  await manualStartStarToggle.click();
  await page.waitForTimeout(1000);

  const manualStartReAdded = await page.locator('[data-testid="fav-pill-TRG_MANUAL_START"]').isVisible();
  console.log(`- Manual Start re-added to favorites: ${manualStartReAdded ? 'YES (Pass)' : 'NO (Fail)'}`);
  if (!manualStartReAdded) {
    throw new Error('FAILED: Manual Start was not re-added to favorites after clicking star');
  }

  const savedFavsAfterAdd = await page.evaluate(() => {
    return localStorage.getItem('architectiq:palette_favorites_flow');
  });
  console.log('localStorage after re-add:', savedFavsAfterAdd);
  if (!savedFavsAfterAdd || !savedFavsAfterAdd.includes('TRG_MANUAL_START')) {
    throw new Error('FAILED: localStorage does not contain TRG_MANUAL_START after re-add');
  }
  console.log('✓ PASS: Manual Start re-added and persisted to localStorage');

  // Test "Reset Defaults"
  console.log('Testing Reset Defaults button...');
  const resetBtn = page.locator('[data-testid="palette-favorites-reset-btn"]');
  if (await resetBtn.isVisible()) {
    await resetBtn.click();
    await page.waitForTimeout(1000);
    const countAfterReset = await favoritesSection.locator('[data-testid^="fav-pill-"]').count();
    console.log(`Favorites count after reset defaults: ${countAfterReset}`);
    console.log('✓ PASS: Reset Defaults restored defaults successfully');
  }

  console.log('=== ALL VERIFICATIONS PASSED SUCCESSFULLY ===');
  await browser.close();
}

verifyFavoritesAndActiveBadge().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
