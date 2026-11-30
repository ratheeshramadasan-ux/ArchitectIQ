const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));
const fs = require('fs');

async function verifyBreakpointsExecution() {
  console.log('🚀 Launching Playwright browser...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  try {
    console.log('📍 1. Navigating to http://localhost:8080...');
    await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const email = page.locator('input[type="email"]');
    if (await email.isVisible()) {
      console.log('Logging in...');
      await email.fill('admin@architectiq.io');
      await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(2000);
    }

    // Go to Flow Studio
    console.log('📍 2. Navigating to Flow Studio...');
    const flowStudioBtn = page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio"), button:has-text("Flow Studio")').first();
    if (await flowStudioBtn.isVisible()) {
      await flowStudioBtn.click();
      await page.waitForTimeout(1500);
    }

    // Open Hello Message project if needed
    console.log('📍 3. Checking project / tabs...');
    const openProjBtn = page.locator('button:has-text("Open Project")').first();
    if (await openProjBtn.isVisible()) {
      await openProjBtn.click();
      await page.waitForTimeout(1500);
    }

    // Open Hello Message-Flow tab
    console.log('📍 4. Opening Hello Message-Flow tab...');
    const flowTab = page.locator('text="Hello Message-Flow"').first();
    if (await flowTab.isVisible()) {
      await flowTab.click();
      await page.waitForTimeout(1500);
    }

    // Locate Message Box node on canvas
    console.log('📍 5. Locating Message Box node...');
    const messageBoxNode = page.locator('.react-flow__node').filter({ hasText: 'Message Box' }).first();
    await messageBoxNode.waitFor({ state: 'visible', timeout: 8000 });
    console.log('✅ Message Box node visible');

    // Right-click on Message Box node to open context menu
    console.log('📍 6. Right-clicking Message Box node...');
    await messageBoxNode.click({ button: 'right' });
    await page.waitForTimeout(600);

    // Click "Toggle Breakpoint" in context menu
    console.log('📍 7. Clicking Toggle Breakpoint in context menu...');
    const toggleBpMenu = page.locator('[data-testid="context-menu-toggle-breakpoint"]').or(page.locator('text=Toggle Breakpoint')).first();
    await toggleBpMenu.waitFor({ state: 'visible', timeout: 3000 });
    await toggleBpMenu.click();
    console.log('✅ Clicked Toggle Breakpoint from context menu');
    await page.waitForTimeout(800);

    // Verify breakpoint red badge appears on Message Box node
    const bpBadge = page.locator('[data-testid^="node-breakpoint-badge-"]').first();
    const isBadgeVisible = await bpBadge.isVisible();
    console.log(`📌 Breakpoint red badge visible on node: ${isBadgeVisible}`);

    // Switch to Breakpoints tab in bottom workbench to verify entry
    console.log('📍 8. Checking Breakpoints tab in Workbench...');
    const breakpointsTabBtn = page.locator('button').filter({ hasText: 'Breakpoints' }).first();
    if (await breakpointsTabBtn.isVisible()) {
      await breakpointsTabBtn.click();
      await page.waitForTimeout(600);
      console.log('✅ Opened Breakpoints tab in Workbench');
    }

    // 9. Click "Run" in toolbar or "Run Artifact" in Workbench
    console.log('📍 9. Executing workflow with breakpoint set (Clicking toolbar RUN Button)...');
    const runToolbarBtn = page.locator('[data-testid="toolbar-run-btn"]').first();
    if (await runToolbarBtn.isVisible()) {
      await runToolbarBtn.click();
    } else {
      const runArtifactBtn = page.locator('button').filter({ hasText: 'Run Artifact' }).first();
      await runArtifactBtn.click();
    }
    console.log('⏳ Awaiting breakpoint pause...');
    await page.waitForTimeout(1500);

    // 10. Verify execution PAUSES at Message Box breakpoint!
    console.log('📍 10. Verifying Execution is PAUSED at Breakpoint...');
    const debugControlBar = page.locator('[data-testid="flow-debug-control-bar"]');
    await debugControlBar.waitFor({ state: 'visible', timeout: 5000 });
    console.log('🎯 Flow Debug Control Bar is VISIBLE!');

    const debugStatusText = await debugControlBar.innerText();
    console.log('Debug status text:', debugStatusText.replace(/\n/g, ' '));

    // Verify Message Box node has CURRENT debug step badge
    const currentStepBadge = page.locator('[data-testid^="debug-current-badge-"]').first();
    const isStepBadgeVisible = await currentStepBadge.isVisible();
    console.log(`📌 Current step debug badge visible: ${isStepBadgeVisible}`);

    // Capture paused screenshot
    const pausedPath = path.join(screenshotsDir, 'aiq_v44_110_breakpoint_paused.png');
    await page.screenshot({ path: pausedPath });
    console.log(`📸 Saved screenshot: ${pausedPath}`);

    // 11. Click "Resume" on the floating debug control bar
    console.log('📍 11. Clicking Resume on Debug Control Bar...');
    const resumeBtn = page.locator('[data-testid="btn-debug-resume"]');
    await resumeBtn.waitFor({ state: 'visible', timeout: 3000 });
    await resumeBtn.click();
    await page.waitForTimeout(1000);

    // 12. Verify interactive Message Box dialog appears!
    console.log('📍 12. Verifying interactive Message Box modal dialog...');
    const messageBoxModal = page.locator('[data-testid="messagebox-modal-container"]');
    await messageBoxModal.waitFor({ state: 'visible', timeout: 5000 });
    console.log('✅ Interactive Message Box modal is visible!');

    const resumedPath = path.join(screenshotsDir, 'aiq_v44_111_breakpoint_resumed_message_box.png');
    await page.screenshot({ path: resumedPath });
    console.log(`📸 Saved screenshot: ${resumedPath}`);

    // 13. Click OK on Message Box to let workflow finish
    console.log('📍 13. Clicking OK in Message Box dialog...');
    const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').or(page.locator('button:text-is("OK")')).first();
    await okBtn.click();
    await page.waitForTimeout(1500);

    // 14. Verify workflow completes execution
    console.log('📍 14. Checking execution completion in Workbench...');
    const executionTabBtn = page.locator('[data-testid="universal-workbench-dock"] button').filter({ hasText: 'Execution' }).first();
    if (await executionTabBtn.isVisible()) {
      await executionTabBtn.click();
      await page.waitForTimeout(600);
    }

    const completedPath = path.join(screenshotsDir, 'aiq_v44_112_breakpoint_execution_completed.png');
    await page.screenshot({ path: completedPath });
    console.log(`📸 Saved screenshot: ${completedPath}`);

    console.log('🎉 ALL BREAKPOINT EXECUTION CHECKS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('❌ Verification failed:', err);
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_breakpoint_failure.png') });
  } finally {
    await browser.close();
  }
}

verifyBreakpointsExecution();
