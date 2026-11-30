const { chromium } = require('./apps/web-studio/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080');
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  }
  await page.waitForTimeout(1000);
  await page.locator('button:has-text("Flow Studio")').click();
  await page.waitForTimeout(1500);
  await page.locator('[data-testid="explorer-artifact-item"]').filter({ hasText: 'Hello Message-Flow' }).first().click();
  await page.waitForTimeout(2000);

  const dump = await page.evaluate(() => {
    // Look at react flow element fiber
    const el = document.querySelector('.react-flow');
    if (!el) return { error: 'No .react-flow element' };

    const key = Object.keys(el).find(k => k.startsWith('__reactFiber') || k.startsWith('__reactProps'));
    if (!key) return { error: 'No react key' };

    let fiber = el[key];
    let foundEdges = null;
    let foundNodes = null;

    let curr = fiber;
    for (let i = 0; i < 50 && curr; i++) {
      if (curr.memoizedProps?.edges) {
        foundEdges = curr.memoizedProps.edges;
        foundNodes = curr.memoizedProps.nodes;
        break;
      }
      curr = curr.return;
    }

    if (!foundEdges) {
      return { error: 'Could not find edges in fiber' };
    }

    return {
      nodes: foundNodes.map(n => ({ id: n.id, label: n.data?.label, type: n.type, x: Math.round(n.position?.x || 0), y: Math.round(n.position?.y || 0) })),
      edges: foundEdges.map(e => ({ id: e.id, source: e.source, target: e.target, label: e.label || e.data?.label }))
    };
  });

  console.log(JSON.stringify(dump, null, 2));

  await browser.close();
})();
