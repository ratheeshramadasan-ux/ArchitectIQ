const { chromium } = require('playwright');

async function check() {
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

  // Open Hello Message project
  const openProjBtn = page.locator('button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1500);
  }

  // Click Hello Message-Flow
  const flowFile = page.locator('text=Hello Message-Flow').first();
  if (await flowFile.isVisible()) {
    await flowFile.click();
    await page.waitForTimeout(1500);
  }

  // Look for nodes
  const allNodes = page.locator('.react-flow__node');
  const nodeCount = await allNodes.count();
  console.log('ReactFlow nodes count:', nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    const text = await allNodes.nth(i).innerText();
    const dataTestId = await allNodes.nth(i).getAttribute('data-testid');
    console.log(`Node ${i}: text="${text.replace(/\n/g, ' ')}", testid="${dataTestId}"`);
  }

  // If nodeCount > 0, click each node and check Inspector
  if (nodeCount > 0) {
    console.log('Clicking second node...');
    await allNodes.nth(1).click();
    await page.waitForTimeout(1000);

    const inspector = page.locator('[data-testid="universal-properties-inspector"]');
    console.log('Inspector text after clicking node 1:\n', await inspector.innerText());
  }

  await browser.close();
}

check();
