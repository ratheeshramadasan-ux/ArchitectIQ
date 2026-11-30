const { chromium } = require('playwright');
const path = require('path');

async function testSelect() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  const flowFile = page.locator('text=Hello Message-Flow').first();
  if (await flowFile.isVisible()) {
    await flowFile.click();
    await page.waitForTimeout(1500);
  }

  // Ensure Right Inspector Dock is open
  const isRightDockOpen = await page.locator('[data-testid="universal-properties-inspector-dock"]').isVisible();
  console.log('Is right dock open before dispatch:', isRightDockOpen);
  if (!isRightDockOpen) {
    const toggleBtn = page.locator('button[title*="Toggle Right Inspector (Ctrl+I)"]');
    if (await toggleBtn.isVisible()) {
      await toggleBtn.click();
      await page.waitForTimeout(500);
    }
  }

  // Dispatch select_component
  console.log('Dispatching architectiq:select_component for Message Box...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:select_component', {
      detail: {
        id: 'act-msgbox-01',
        type: 'MESSAGE_BOX',
        label: 'Message Box',
        activity_id: 'MESSAGE_BOX',
        config: {
          title: 'Notification',
          message: 'Workflow execution step completed.',
          buttons: 'OK',
          icon_type: 'INFO',
          output_variable: 'message_box_result',
          timeout_seconds: 0,
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  const inspector = page.locator('[data-testid="universal-properties-inspector"]');
  console.log('Inspector visible after dispatch:', await inspector.isVisible());
  if (await inspector.isVisible()) {
    console.log('Inspector content:\n', (await inspector.innerText()).slice(0, 500));
  }

  // Look for bind-expr-btn
  const exprBtns = await page.locator('[data-testid^="bind-expr-btn-"]').all();
  console.log('Count of bind-expr-btn:', exprBtns.length);
  for (const b of exprBtns) {
    console.log('Tid:', await b.getAttribute('data-testid'));
  }

  await page.screenshot({ path: 'screenshots/debug_dispatch_select.png' });
  await browser.close();
}

testSelect();
