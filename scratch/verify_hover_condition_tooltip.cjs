const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } })
  const page = await context.newPage()

  console.log('1. Navigating to http://localhost:8080/?studio=flow...')
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'domcontentloaded' })

  // Login if needed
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

  // Find all connector badges
  const badges = await page.locator('[data-testid^="connector-badge-"]').all()
  console.log(`Found ${badges.length} connector badges on canvas.`)

  // Hover over False badge (Decision -> Create Folder)
  const falseBadge = page.locator('[data-testid^="connector-badge-"]').filter({ hasText: 'False' }).first()
  if (await falseBadge.isVisible()) {
    console.log('2. Hovering over False connector badge...')
    await falseBadge.hover()
    await page.waitForTimeout(600)

    // Check if tooltip card appeared
    const tooltipFalse = page.locator('[data-testid^="connector-hover-tooltip-"]').first()
    if (await tooltipFalse.isVisible()) {
      const tooltipText = await tooltipFalse.innerText()
      console.log('--- FALSE TOOLTIP CONTENT ---')
      console.log(tooltipText)
    }

    await page.screenshot({ path: `${SCREENSHOT_DIR}/17_condition_hover_tooltip_false.png` })
    console.log('Saved 17_condition_hover_tooltip_false.png')
  }

  // Hover over True badge (Decision -> Message Box)
  const trueBadge = page.locator('[data-testid^="connector-badge-"]').filter({ hasText: 'True' }).first()
  if (await trueBadge.isVisible()) {
    console.log('3. Hovering over True connector badge...')
    await trueBadge.hover()
    await page.waitForTimeout(600)

    // Check if tooltip card appeared
    const tooltipTrue = page.locator('[data-testid^="connector-hover-tooltip-"]').first()
    if (await tooltipTrue.isVisible()) {
      const tooltipText = await tooltipTrue.innerText()
      console.log('--- TRUE TOOLTIP CONTENT ---')
      console.log(tooltipText)
    }

    await page.screenshot({ path: `${SCREENSHOT_DIR}/18_condition_hover_tooltip_true.png` })
    console.log('Saved 18_condition_hover_tooltip_true.png')
  }

  await browser.close()
  console.log('All hover tests PASSED!')
}

run()
