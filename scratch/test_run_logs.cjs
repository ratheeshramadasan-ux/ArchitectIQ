const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

async function run() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })

  // Listen to console and custom events
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()))

  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'domcontentloaded' })
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null)
  if (emailInput) {
    await emailInput.fill('ratheesh.ramadasan@gmail.com')
    await page.fill('input[type="password"]', 'Sid6554*')
    await page.click('button:has-text("Sign in")')
    await page.waitForTimeout(3000)
  }

  const flowTab = page.locator('text=Hello Message-Flow').first()
  if (await flowTab.isVisible()) {
    await flowTab.click()
    await page.waitForTimeout(1500)
  }

  // Get active tab definition nodes and edges from window.__DESIGNER_TABS__ or evaluate state
  const tabData = await page.evaluate(() => {
    // Collect all edges from React Flow DOM
    const edgeEls = Array.from(document.querySelectorAll('.react-flow__edge'))
    return edgeEls.map(el => ({
      id: el.getAttribute('data-id'),
      class: el.getAttribute('class'),
    }))
  })
  console.log('DOM Edges on canvas:', tabData)

  // Register listener for execution logs
  await page.evaluate(() => {
    window.__capturedLogs = [];
    window.addEventListener('architectiq:execution_log', (e) => {
      window.__capturedLogs.push(e.detail);
    });
  })

  // Click toolbar Run button
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first()
  console.log('Clicking toolbar Run button...')
  await runBtn.click()
  await page.waitForTimeout(3000)

  const captured = await page.evaluate(() => window.__capturedLogs || [])
  console.log('Captured Execution Logs count:', captured.length)
  captured.forEach((log) => console.log(`[${log.level}] ${log.message}`))

  await browser.close()
}

run()
