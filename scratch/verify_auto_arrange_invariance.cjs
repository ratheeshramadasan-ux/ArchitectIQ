const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } })
  const page = await context.newPage()

  console.log('1. Navigating to http://localhost:8080/?studio=flow...')
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'domcontentloaded' })

  // Login if required
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null)
  if (emailInput) {
    console.log('Logging in...')
    await emailInput.fill('ratheesh.ramadasan@gmail.com')
    await page.fill('input[type="password"]', 'Sid6554*')
    await page.click('button:has-text("Sign in")')
    await page.waitForTimeout(3000)
  }

  // Open Hello Message-Flow tab if not active
  const flowTab = page.locator('text=Hello Message-Flow').first()
  if (await flowTab.isVisible()) {
    console.log('Clicking Hello Message-Flow tab...')
    await flowTab.click()
    await page.waitForTimeout(1500)
  }

  // Helper to extract node and edge info from React Flow
  async function getGraphState() {
    return await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('.react-flow__node')).map(el => {
        const id = el.getAttribute('data-id')
        const label = el.innerText.split('\n')[0]
        return { id, label }
      })
      const badges = Array.from(document.querySelectorAll('[data-testid^="connector-badge-"]')).map(el => {
        const testId = el.getAttribute('data-testid')
        const text = el.innerText.replace(/\n/g, ' ')
        return { testId, text }
      })
      return { nodeCount: nodes.length, nodes, badgeCount: badges.length, badges }
    })
  }

  const initial = await getGraphState()
  console.log('Initial Canvas State:', initial)

  // 2. Click Horizontal Auto Arrange
  console.log('2. Triggering Horizontal Auto Arrange...')
  const arrangeHBtn = page.locator('[data-testid="toolbar-arrange-horizontal"]').first()
  if (await arrangeHBtn.isVisible()) {
    await arrangeHBtn.click()
    await page.waitForTimeout(1500)
  }

  // Fit view so all nodes are visible
  const fitViewBtn = page.locator('.react-flow__controls-fitview, button[aria-label="fit view"]').first()
  if (await fitViewBtn.isVisible()) {
    await fitViewBtn.click()
    await page.waitForTimeout(800)
  }

  const afterH = await getGraphState()
  console.log('After Horizontal Arrange State:', afterH)

  console.log('Verifying Invariance for Horizontal Arrange:')
  console.log(`  Nodes before: ${initial.nodeCount}, after: ${afterH.nodeCount} (Diff: ${afterH.nodeCount - initial.nodeCount})`)
  if (initial.nodeCount !== afterH.nodeCount) {
    console.error('ERROR: Node count changed during horizontal arrange!')
  } else {
    console.log('  SUCCESS: Node count perfectly preserved!')
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_arrange_horizontal_verified.png') })
  console.log('Saved 12_arrange_horizontal_verified.png')

  // 3. Click Vertical Auto Arrange
  console.log('3. Triggering Vertical Auto Arrange...')
  const arrangeVBtn = page.locator('[data-testid="toolbar-arrange-vertical"]').first()
  if (await arrangeVBtn.isVisible()) {
    await arrangeVBtn.click()
    await page.waitForTimeout(1500)
  }

  if (await fitViewBtn.isVisible()) {
    await fitViewBtn.click()
    await page.waitForTimeout(800)
  }

  const afterV = await getGraphState()
  console.log('After Vertical Arrange State:', afterV)

  console.log('Verifying Invariance for Vertical Arrange:')
  console.log(`  Nodes before: ${initial.nodeCount}, after: ${afterV.nodeCount} (Diff: ${afterV.nodeCount - initial.nodeCount})`)
  if (initial.nodeCount !== afterV.nodeCount) {
    console.error('ERROR: Node count changed during vertical arrange!')
  } else {
    console.log('  SUCCESS: Node count perfectly preserved!')
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_arrange_vertical_verified.png') })
  console.log('Saved 13_arrange_vertical_verified.png')

  // 4. Return to Horizontal Arrange as standard resting state
  if (await arrangeHBtn.isVisible()) {
    console.log('4. Returning to clean Horizontal layout...')
    await arrangeHBtn.click()
    await page.waitForTimeout(1500)
    if (await fitViewBtn.isVisible()) {
      await fitViewBtn.click()
      await page.waitForTimeout(800)
    }
  }

  await browser.close()
  console.log('Done!')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
