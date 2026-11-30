const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

async function run() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })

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

  // Get edge details with source and target
  const edgeDetails = await page.evaluate(() => {
    // Look into react flow internal store if available
    const rf = document.querySelector('.react-flow')
    // Or inspect svg edges
    const edges = Array.from(document.querySelectorAll('.react-flow__edge')).map(el => {
      const id = el.getAttribute('data-id')
      const classes = el.getAttribute('class')
      return { id, classes }
    })
    return edges
  })

  console.log('Edges count:', edgeDetails.length)
  console.log('Edges:', edgeDetails)

  // Click Run button
  const runBtn = page.locator('button:has-text("Run")').first()
  if (await runBtn.isVisible()) {
    console.log('Clicking Run button...')
    await runBtn.click()
    await page.waitForTimeout(2000)

    // Check logs in Console & Logs tab
    const logsTab = page.locator('text=Console & Logs').first()
    if (await logsTab.isVisible()) {
      await logsTab.click()
      await page.waitForTimeout(1000)
    }

    const consoleText = await page.evaluate(() => {
      const consolePane = document.querySelector('[data-testid="console-logs-panel"], .console-panel, [data-testid="execution-console"]') || document.body
      return consolePane.innerText
    })
    console.log('Console output after Run:')
    console.log(consoleText.slice(0, 2000))
  }

  await browser.close()
}

run()
