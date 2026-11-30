const { chromium } = require('./apps/web-studio/node_modules/playwright');
const path = require('path');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const artifactDir = 'C:/Users/rathe/.gemini/antigravity/brain/306ac399-39a3-443d-b0b5-7717319eb441';

  console.log('Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 15000 });

  // 1. Login
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    console.log('Logging in as admin@architectiq.io...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  }
  await page.waitForTimeout(1500);

  // 2. Click Flow Studio in navigation
  console.log('Opening Flow Studio...');
  const flowStudioNav = page.locator('button:has-text("Flow Studio"), [data-testid="nav-dest-flow-studio"]').first();
  if (await flowStudioNav.isVisible({ timeout: 5000 }).catch(() => false)) {
    await flowStudioNav.click();
    await page.waitForTimeout(2000);
  }

  // 3. Open Hello Message project and flow
  console.log('Opening Flow Canvas...');
  const artLocator = page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first();
  if (await artLocator.isVisible({ timeout: 4000 }).catch(() => false)) {
    await artLocator.click();
    await page.waitForTimeout(2500);
  } else {
    const flowItem = page.locator('text="Hello Message - Flow", text="Hello Message-Flow", text="flow.json"').first();
    if (await flowItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await flowItem.click();
      await page.waitForTimeout(2000);
    }
  }

  // Helper to fit screen nicely
  const fitScreen = async () => {
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'fit_to_screen' } }));
    });
    await page.waitForTimeout(600);
  };

  await fitScreen();

  // Check how many nodes are present on the canvas
  const initialNodes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      className: n.className,
      id: n.getAttribute('data-id'),
      text: n.innerText.slice(0, 30).trim()
    }));
  });
  console.log(`Found ${initialNodes.length} nodes on canvas:`, initialNodes.map(n => n.text).join(' | '));

  // 4. Drop Try / Catch Scope onto canvas
  console.log('Dropping Try / Catch Scope onto canvas...');
  await page.evaluate(() => {
    const pane = document.querySelector('.react-flow__pane');
    if (!pane) return;
    const rect = pane.getBoundingClientRect();
    const clientX = rect.left + 150;
    const clientY = rect.top + 200;

    const payload = {
      type: 'TRY_CATCH_SCOPE',
      label: 'Try / Catch Scope',
      category: 'CONTROL_FLOW',
      icon: 'ShieldAlert',
      config: {
        children: [],
        try_activities: [],
        catch_activities: [],
        finally_activities: [],
        primary_region: 'TRY',
      },
    };

    const dt = new DataTransfer();
    dt.setData('application/architectiq-node', JSON.stringify(payload));
    const dropEvt = new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer: dt,
    });
    pane.dispatchEvent(dropEvt);
  });
  await page.waitForTimeout(1500);

  // 5. Select multiple activities (simulate multi-selection)
  console.log('Selecting multiple activities on canvas...');
  await page.evaluate(() => {
    // Click 6 non-composite nodes with ctrlKey to multi-select
    const regularNodes = Array.from(document.querySelectorAll('.react-flow__node:not(.react-flow__node-compositeNode)'));
    regularNodes.slice(0, 6).forEach((n) => {
      n.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
    });
  });
  await page.waitForTimeout(1200);

  // Capture multi-selection screenshot: verify only top selection toolbar is visible, NO overlapping toolbars
  await page.screenshot({ path: path.join(artifactDir, 'v8_multi_select_clean_toolbar.png') });
  console.log('Saved v8_multi_select_clean_toolbar.png');

  // 6. Test "Move to Try / Catch Scope" button
  const moveBtn = page.locator('[data-testid="btn-selection-move-to-try-catch"]').first();
  const isMoveBtnVisible = await moveBtn.isVisible();
  console.log('Move to Try / Catch button visible:', isMoveBtnVisible);

  if (isMoveBtnVisible) {
    console.log('Clicking Move to Try / Catch button...');
    await moveBtn.click();
    await page.waitForTimeout(2000);
    await fitScreen();
    await page.screenshot({ path: path.join(artifactDir, 'v8_moved_to_try_catch_verified.png') });
    console.log('Saved v8_moved_to_try_catch_verified.png');
  }

  // 7. Test dropping an activity (Message Box) directly into Try / Catch Scope container
  console.log('Testing drop of activity into Try / Catch Scope container...');
  await page.evaluate(() => {
    const compNode = document.querySelector('.react-flow__node-compositeNode');
    if (!compNode) {
      console.error('Composite node not found');
      return;
    }
    const rect = compNode.getBoundingClientRect();
    const clientX = rect.left + rect.width / 2;
    const clientY = rect.top + rect.height / 2;

    const payload = {
      type: 'MESSAGE_BOX',
      label: 'Message Box',
      category: 'SYSTEM',
      icon: 'MessageSquare',
      config: {
        message: 'Dropped directly into Try / Catch Scope',
        title: 'Info',
      },
    };

    const dt = new DataTransfer();
    dt.setData('application/architectiq-node', JSON.stringify(payload));
    const dropEvt = new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer: dt,
    });
    compNode.dispatchEvent(dropEvt);
  });
  await page.waitForTimeout(2000);

  await fitScreen();
  await page.screenshot({ path: path.join(artifactDir, 'v8_dropped_into_try_catch_verified.png') });
  console.log('Saved v8_dropped_into_try_catch_verified.png');

  await browser.close();
  console.log('All verifications finished!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
