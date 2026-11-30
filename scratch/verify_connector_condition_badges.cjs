const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()

  console.log('1. Navigating to http://localhost:8080/?studio=flow...')
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'domcontentloaded' })

  // Login if required
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null)
  if (emailInput) {
    console.log('Logging in as ratheesh.ramadasan@gmail.com...')
    await emailInput.fill('ratheesh.ramadasan@gmail.com')
    await page.fill('input[type="password"]', 'Sid6554*')
    await page.click('button:has-text("Sign in")')
    await page.waitForTimeout(3000)
  }

  // Wait for canvas or flow
  await page.waitForSelector('.react-flow', { timeout: 10000 }).catch(() => null)
  await page.waitForTimeout(1000)

  // Open Hello Message-Flow tab if not active
  const flowTab = page.locator('text=Hello Message-Flow').first()
  if (await flowTab.isVisible()) {
    console.log('Clicking Hello Message-Flow tab...')
    await flowTab.click()
    await page.waitForTimeout(1500)
  }

  // Collapse Project Explorer and Palette to maximize canvas viewport
  const explorerToggle = page.locator('button:has-text("Explorer"), [data-testid="toggle-explorer"]').first()
  const paletteToggle = page.locator('button:has-text("Palette"), [data-testid="toggle-palette"]').first()
  if (await paletteToggle.isVisible()) {
    await paletteToggle.click()
    await page.waitForTimeout(300)
  }

  // Click Decision node to center/focus on it
  console.log('Finding and clicking Decision node...')
  const decNode = page.locator('.react-flow__node').filter({ hasText: 'Decision' }).first()
  if (await decNode.isVisible()) {
    await decNode.click({ force: true })
    await page.waitForTimeout(500)
  }

  // Click Zoom In button if enabled
  const zoomInBtn = page.locator('.react-flow__controls-zoomin, button[aria-label="zoom in"]').first()
  if (await zoomInBtn.isVisible() && await zoomInBtn.isEnabled()) {
    console.log('Zooming in...')
    for (let z = 0; z < 3; z++) {
      if (await zoomInBtn.isEnabled()) {
        await zoomInBtn.click().catch(() => null)
        await page.waitForTimeout(200)
      }
    }
    await page.waitForTimeout(500)
  }

  // Check all connector badges
  console.log('2. Inspecting all connector badges...')
  const badges = await page.locator('[data-testid^="connector-badge-"]').all()
  console.log(`Found ${badges.length} connector badges rendered on canvas:`)
  for (let i = 0; i < badges.length; i++) {
    const badge = badges[i]
    const testId = await badge.getAttribute('data-testid')
    const text = await badge.innerText()
    const box = await badge.boundingBox()
    console.log(`  - [${testId}]: "${text.replace(/\n/g, ' ')}" at`, box)
  }

  // Take full canvas screenshot
  console.log('3. Capturing full canvas screenshot...')
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_connector_condition_text_rendered.png') })
  console.log('Saved 10_connector_condition_text_rendered.png')

  // Find decision node or connector badge and take a focused closeup screenshot
  console.log('4. Capturing focused closeup of decision and connectors...')
  const trueBadge = page.locator('[data-testid="connector-badge-edge-decision-msgbox-true"]').first()
  if (await trueBadge.isVisible()) {
    const badgeBox = await trueBadge.boundingBox()
    if (badgeBox) {
      console.log('True badge bounding box:', badgeBox)
      const clipX = Math.max(0, badgeBox.x - 450)
      const clipY = Math.max(0, badgeBox.y - 150)
      const clipRegion = {
        x: clipX,
        y: clipY,
        width: Math.min(2560 - clipX, 900),
        height: Math.min(1440 - clipY, 500),
      }
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '11_decision_connectors_closeup.png'),
        clip: clipRegion,
      })
      console.log('Saved 11_decision_connectors_closeup.png')
    }
  }

  await browser.close()
  console.log('Done!')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
