const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  await page.goto('http://localhost:8080', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)

  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  // Go to Flow Studio
  await page.locator('button:has-text("Flow Studio")').first().click()
  await page.waitForTimeout(1500)

  // Open Hello Message
  await page.locator('button:has-text("Open in Flow Studio"), button:has-text("Open Project")').first().click()
  await page.waitForTimeout(1500)

  await page.locator('text=Hello Message-Flow').first().click()
  await page.waitForTimeout(1500)

  // Click on Set Variable node to open properties
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first()
  if (await setVarNode.isVisible()) {
    await setVarNode.click({ force: true })
    await page.waitForTimeout(800)
  }

  // Open Expression Builder modal
  const fxBtns = page.locator('button:has-text("f(x)"), button[title*="Expression Builder"]')
  if ((await fxBtns.count()) > 1) {
    await fxBtns.nth(1).click()
  } else {
    await fxBtns.first().click()
  }
  await page.waitForTimeout(1000)

  // Switch to Expression f(x) tab
  const exprTab = page.locator('button:has-text("Expression f(x)")').first()
  if (await exprTab.isVisible()) {
    await exprTab.click()
    await page.waitForTimeout(500)
  }

  // Type "TO_INT" or "Conversion" in the Function search input
  const searchInput = page.locator('input[placeholder*="Search functions"]').first()
  if (await searchInput.isVisible()) {
    await searchInput.fill('TO_INTEGER')
    await page.waitForTimeout(500)
  }

  // Click on TO_INTEGER in the list
  const toIntItem = page.locator('div:has-text("TO_INTEGER"), button:has-text("TO_INTEGER")').last()
  if (await toIntItem.isVisible()) {
    await toIntItem.click()
    await page.waitForTimeout(500)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_166_to_integer_conversion_function.png') })
  console.log('Captured aiq_v44_166_to_integer_conversion_function.png')

  await browser.close()
}

run().catch((e) => {
  console.error('Error:', e)
  process.exit(1)
})
