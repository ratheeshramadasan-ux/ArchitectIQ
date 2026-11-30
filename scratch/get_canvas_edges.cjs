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

  const canvasData = await page.evaluate(() => {
    // Try to get React Flow instance from window or DOM
    const nodes = Array.from(document.querySelectorAll('.react-flow__node')).map(el => {
      return {
        id: el.getAttribute('data-id'),
        label: el.innerText.split('\n')[0]
      }
    })
    const edges = Array.from(document.querySelectorAll('.react-flow__edge')).map(el => {
      return {
        id: el.getAttribute('data-id'),
        classes: el.getAttribute('class'),
      }
    })
    return { nodes, edges }
  })

  console.log('Canvas nodes:', canvasData.nodes)
  console.log('Canvas edge IDs:', canvasData.edges.map(e => e.id))

  await browser.close()
}

run()
