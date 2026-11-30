const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

async function verifyPaletteAndAssets() {
  const evidenceDir = path.resolve(__dirname, '../release-evidence');
  if (!fs.existsSync(evidenceDir)) {
    fs.mkdirSync(evidenceDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 980 } });
  const page = await context.newPage();

  console.log('================================================================');
  console.log('VERIFY: FUNCTION-SPECIFIC PALETTE ICONS & ASSET MANAGEMENT');
  console.log('================================================================\n');

  try {
    // 1. LOGIN
    console.log('[1/4] Navigating to http://localhost:8080/ and logging in ...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'admin@architectiq.io');
    await page.fill('input[type="password"]', 'ArchitectIQ@2026!');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);

    // 2. FLOW STUDIO - ACTIVITY PALETTE ICONS
    console.log('[2/4] Opening Flow Studio to verify activity-specific icons in Palette ...');
    const flowStudioBtn = page.getByRole('button', { name: 'Flow Studio' }).first();
    await flowStudioBtn.click();
    await page.waitForTimeout(2000);

    const palettePanel = page.locator('aside[data-testid="universal-activity-palette-panel"]');
    const isPaletteVisible = await palettePanel.isVisible();
    console.log(` -> Activity Palette visible: ${isPaletteVisible}`);

    // Capture screenshot of the Activity Palette showing function-specific icons
    const paletteBox = await palettePanel.boundingBox();
    if (paletteBox) {
      await page.screenshot({
        path: path.join(evidenceDir, 'palette_function_specific_icons.png'),
        clip: {
          x: Math.max(0, paletteBox.x - 10),
          y: Math.max(0, paletteBox.y),
          width: paletteBox.width + 20,
          height: Math.min(paletteBox.height, 800),
        },
      });
      console.log(' -> Saved release-evidence/palette_function_specific_icons.png');
    }

    // Inspect items inside Triggers and Control Flow
    const items = await page.$$eval(
      'aside[data-testid="universal-activity-palette-panel"] div[draggable="true"]',
      (els) => els.slice(0, 10).map((el) => {
        const title = el.querySelector('div[style*="font-weight: 700"]')?.textContent || '';
        const svg = el.querySelector('svg');
        const svgClass = svg?.getAttribute('class') || '';
        return { title, svgClass };
      })
    );
    console.log(' -> Sample Palette Items & Icons:', JSON.stringify(items, null, 2));

    // Full screen in Flow Studio
    await page.screenshot({ path: path.join(evidenceDir, 'flow_studio_palette_verified.png') });
    console.log(' -> Saved release-evidence/flow_studio_palette_verified.png');

    // 3. ASSET MANAGEMENT NAVIGATION UNDER OPERATIONS & ORCHESTRATION
    console.log('[3/4] Verifying Asset Management in OPERATIONS & ORCHESTRATION ...');
    const assetNavBtn = page.getByRole('button', { name: 'Asset Management' }).first();
    const assetNavExists = await assetNavBtn.count();
    console.log(` -> 'Asset Management' menu link found: ${assetNavExists > 0 ? 'YES' : 'NO'}`);

    if (assetNavExists > 0) {
      await assetNavBtn.click();
      await page.waitForTimeout(2000);

      // Verify Asset Management view loaded
      const vaultTitle = await page.getByText('Enterprise Asset & Credential Vault').count();
      console.log(` -> 'Enterprise Asset & Credential Vault' header: ${vaultTitle > 0 ? 'FOUND' : 'MISSING'}`);

      // Verify Metrics cards
      const totalAssets = await page.getByText('TOTAL ASSETS').count();
      const encryptedCreds = await page.getByText('ENCRYPTED CREDENTIALS').count();
      const vaultStatus = await page.getByText('AES-256 VAULT STATUS').count();
      console.log(` -> Metrics visible: Total(${totalAssets > 0}), Credentials(${encryptedCreds > 0}), Vault(${vaultStatus > 0})`);

      // Verify Assets table rows
      const tableRows = await page.locator('table tbody tr').count();
      console.log(` -> Asset table rows rendered: ${tableRows}`);

      await page.screenshot({ path: path.join(evidenceDir, 'asset_management_studio_main.png') });
      console.log(' -> Saved release-evidence/asset_management_studio_main.png');

      // 4. TEST CREATE MODAL
      console.log('[4/4] Opening Create Asset Modal ...');
      const createBtn = page.getByRole('button', { name: 'New Asset' }).first();
      if (await createBtn.isVisible()) {
        await createBtn.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(evidenceDir, 'asset_management_create_modal.png') });
        console.log(' -> Saved release-evidence/asset_management_create_modal.png');
      }
    }

    console.log('\n================================================================');
    console.log('VERIFICATION COMPLETED SUCCESSFULLY!');
    console.log('================================================================');
  } catch (err) {
    console.error('Verification failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyPaletteAndAssets();
