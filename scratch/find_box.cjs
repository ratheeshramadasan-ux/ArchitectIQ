const { chromium } = require(require.resolve('@playwright/test', { paths: ['./apps/web-studio'] }));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8080/?studio=flow');
  await page.waitForTimeout(2000);

  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);
  }

  // Go to Flow Studio if not already there
  const flowBtn = page.locator('button:has-text("Flow Studio")').first();
  if (await flowBtn.isVisible()) {
    await flowBtn.click();
    await page.waitForTimeout(2000);
  }

  // Check if open project needed
  const openProj = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first();
  if (await openProj.isVisible()) {
    await openProj.click();
    await page.waitForTimeout(2000);
  }

  await page.waitForTimeout(2000);

  // Take screenshot to see where we are
  await page.screenshot({ path: 'scratch/current_screen.png' });

  // Now search for all elements near the start node or with white background on canvas
  const results = await page.evaluate(() => {
    // find react-flow pane or canvas
    const pane = document.querySelector('.react-flow__pane') || document.querySelector('.react-flow');
    if (!pane) return { error: 'no react-flow' };

    const nodes = Array.from(document.querySelectorAll('.react-flow__node')).map(n => ({
      id: n.getAttribute('data-id'),
      className: n.className,
      rect: n.getBoundingClientRect(),
      text: n.innerText.slice(0, 30),
      html: n.outerHTML.slice(0, 150)
    }));

    // Find any element inside react-flow or canvas container that has a white background or card styling
    const allInFlow = Array.from(document.querySelectorAll('.react-flow *'));
    const boxes = [];
    for (const el of allInFlow) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const bg = style.backgroundColor;
      if (rect.width > 80 && rect.height > 40 && (bg.includes('255, 255, 255') || bg.includes('rgb(255') || bg === '#fff' || bg === '#ffffff' || style.borderRadius !== '0px')) {
        // filter out small things
        if (rect.width > 120 && rect.height > 60) {
          boxes.push({
            tag: el.tagName,
            class: el.className,
            id: el.id,
            rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            bg: style.backgroundColor,
            boxShadow: style.boxShadow,
            borderRadius: style.borderRadius,
            parentClass: el.parentElement?.className,
            parentId: el.parentElement?.id,
            outerHTML: el.outerHTML.slice(0, 200)
          });
        }
      }
    }

    return { nodes, boxes };
  });

  console.log('Results:');
  console.log(JSON.stringify(results, null, 2));

  await browser.close();
})();
