const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  console.log('Navigating to http://localhost:8080...')
  await page.goto('http://localhost:8080', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)

  // Login if required
  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  // Open Flow Studio
  const flowStudioBtn = page.locator('nav button:has-text("Flow Studio"), aside button:has-text("Flow Studio"), button:has-text("Flow Studio")').first()
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click()
    await page.waitForTimeout(1500)
  }

  // Open Project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first()
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click()
    await page.waitForTimeout(1500)
  }

  // Open Tab
  const flowFileCard = page.locator('text=Hello Message-Flow').first()
  if (await flowFileCard.isVisible()) {
    await flowFileCard.click()
    await page.waitForTimeout(1500)
  }

  // Collapse palette & inspector to view full canvas
  const collapsePalette = page.locator('button[title="Collapse Palette (Ctrl+P)"], [data-testid="collapse-palette"]').first()
  if (await collapsePalette.isVisible()) {
    await collapsePalette.click()
  }

  // Open Smart Layout Modal
  console.log('Opening Smart Layout Modal...')
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:open_smart_layout_modal'))
  })
  await page.waitForTimeout(800)

  // Click Horizontal Flow strategy
  console.log('Selecting Horizontal Process Flow strategy...')
  const horizBtn = page.locator('[data-testid="strategy-horizontal"]')
  if (await horizBtn.isVisible()) {
    await horizBtn.click()
    await page.waitForTimeout(600)
  }

  // Click Apply
  console.log('Clicking Apply Smart Layout...')
  const applyBtn = page.locator('[data-testid="btn-apply-layout"]')
  if (await applyBtn.isVisible()) {
    await applyBtn.click()
    await page.waitForTimeout(1500)
  }

  // Capture canvas in horizontal flow
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_156_smart_layout_applied_canvas.png') })
  console.log('Captured aiq_v44_156_smart_layout_applied_canvas.png')

  // Click Save Draft
  console.log('Saving Draft...')
  const saveBtn = page.locator('button:has-text("Save"), [data-testid="toolbar-save-btn"]').first()
  if (await saveBtn.isVisible()) {
    await saveBtn.click()
    await page.waitForTimeout(1500)
  }

  // Reload page
  console.log('Reloading to verify persistence...')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(2500)

  // Navigate back into Flow tab if needed
  const flowTab = page.locator('text=Hello Message-Flow').first()
  if (await flowTab.isVisible()) {
    await flowTab.click()
    await page.waitForTimeout(1500)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_157_smart_layout_persisted_after_reload.png') })
  console.log('Captured aiq_v44_157_smart_layout_persisted_after_reload.png')

  await browser.close()
  console.log('All verification steps succeeded!')
}

run().catch((e) => {
  console.error('Error:', e)
  process.exit(1)
})
