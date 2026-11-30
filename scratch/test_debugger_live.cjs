const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);
  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }
  await page.locator('aside button:has-text("Flow Studio")').first().click();
  await page.waitForTimeout(1500);
  await page.locator('button:has-text("Open Project")').first().click();
  await page.waitForTimeout(1500);
  await page.locator('text="Hello Message-Flow"').first().click();
  await page.waitForTimeout(1500);

  // Click Debug button in toolbar
  console.log('Clicking toolbar Debug button...');
  const debugBtn = page.locator('[data-testid="toolbar-debug-btn"]').first();
  console.log('Debug button visible:', await debugBtn.isVisible());
  if (await debugBtn.isVisible()) {
    await debugBtn.click();
    await page.waitForTimeout(1500);
  }

  // Check FlowDebugControlBar
  const controlBar = page.locator('[data-testid="flow-debug-control-bar"]');
  console.log('FlowDebugControlBar visible:', await controlBar.isVisible());

  // Capture screenshot of Visual Debugger active
  const shotPath = path.join(screenshotsDir, 'aiq_v44_93_visual_debugger_active.png');
  await page.screenshot({ path: shotPath });
  console.log('Saved debugger screenshot to:', shotPath);

  // Click Step Over button
  const stepOverBtn = page.locator('[data-testid="btn-debug-step-over"]');
  if (await stepOverBtn.isVisible()) {
    console.log('Clicking Step Over...');
    await stepOverBtn.click();
    await page.waitForTimeout(1500);

    const stepShotPath = path.join(screenshotsDir, 'aiq_v44_94_visual_debugger_stepped.png');
    await page.screenshot({ path: stepShotPath });
    console.log('Saved stepped screenshot to:', stepShotPath);
  }

  await browser.close();
})().catch(err => {
  console.error(err);
  process.exit(1);
});
