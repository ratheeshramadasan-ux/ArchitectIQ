const { chromium } = require('playwright');

async function debug() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080');
  
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Open Hello Message project
  const openProjBtn = page.locator('[data-testid^="project-row-"] button:has-text("Open Project"), button:has-text("Open Project")').first();
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click();
    await page.waitForTimeout(1200);
  }

  const flowFileCard = page.locator('text=Hello Message-Flow').first();
  if (await flowFileCard.isVisible()) {
    await flowFileCard.click();
    await page.waitForTimeout(1500);
  }

  // What nodes are on canvas?
  const nodes = await page.locator('.react-flow__node').allInnerTexts();
  console.log('Nodes on canvas:', nodes);

  // Click on Message Box node
  const mb = page.locator('.react-flow__node:has-text("Message Box")').first();
  console.log('Is MB visible:', await mb.isVisible());
  if (await mb.isVisible()) {
    await mb.click();
    await page.waitForTimeout(1000);
  }

  // What is the text of the right side / properties panel?
  const rightSide = page.locator('[data-testid="universal-properties-inspector"], .properties-panel, [data-testid*="inspector"]');
  console.log('Inspector count:', await rightSide.count());
  if (await rightSide.count() > 0) {
    console.log('Inspector text:\n', await rightSide.first().innerText());
  }

  await browser.close();
}

debug();
