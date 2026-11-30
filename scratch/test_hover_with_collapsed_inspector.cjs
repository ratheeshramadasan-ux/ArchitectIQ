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

  // Collapse inspector if open
  const collapseBtn = page.locator('[data-testid="inspector-collapse-btn"]').first()
  if (await collapseBtn.isVisible()) {
    console.log('Collapsing inspector...')
    await collapseBtn.click()
    await page.waitForTimeout(600)
  }

  // Also click zoom-to-fit
  const fitViewBtn = page.locator('.react-flow__controls-fitview').first()
  if (await fitViewBtn.isVisible()) {
    console.log('Fitting view...')
    await fitViewBtn.click()
    await page.waitForTimeout(600)
  }

  const falseB = page.locator('[data-testid="connector-badge-edge-decision-createfolder-false"]').first()
  console.log('False badge is visible:', await falseB.isVisible())
  if (await falseB.isVisible()) {
    console.log('Hovering over False badge...')
    await falseB.hover()
    await page.waitForTimeout(600)

    const tooltip = page.locator('[data-testid="connector-hover-tooltip-edge-decision-createfolder-false"]').first()
    console.log('Tooltip visible:', await tooltip.isVisible())
    if (await tooltip.isVisible()) {
      console.log('--- TOOLTIP CONTENT ---')
      console.log(await tooltip.innerText())
    }

    await page.screenshot({ path: 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots/19_hover_tooltip_card_verified.png' })
    console.log('Saved 19_hover_tooltip_card_verified.png')
  }

  await browser.close()
}

run()
