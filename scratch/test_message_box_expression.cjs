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

  // Test the evaluator in the page context
  const evalResults = await page.evaluate(() => {
    // We can evaluate directly or dispatch events
    return {
      title: document.title,
    }
  })
  console.log('Page loaded:', evalResults)

  // Click on Message Box activity
  console.log('Clicking Message Box node...')
  const mbNode = page.locator('.react-flow__node:has-text("Message Box")').first()
  if (await mbNode.isVisible()) {
    await mbNode.click()
    await page.waitForTimeout(1000)
  }

  // Inspect the Message property in Properties panel
  const msgInput = page.locator('[data-testid="prop-input-message"], input[name="message"], textarea[name="message"]').first()
  if (await msgInput.isVisible()) {
    console.log('Filling Message property with: Workflow execution step completed. =sum(${val1},${val2})')
    await msgInput.fill('Workflow execution step completed. =sum(${val1},${val2})')
    await page.waitForTimeout(800)
  }

  // Now trigger Run button in top toolbar
  console.log('Clicking top toolbar Run button...')
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]')
  await runBtn.click()
  await page.waitForTimeout(1500)

  // Check if interactive message box appeared
  const modal = page.locator('[data-testid="interactive-dialog-modal"]')
  if (await modal.isVisible()) {
    const text = await modal.innerText()
    console.log('=== MODAL DISPLAYED MESSAGE ===\n', text)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_160_message_box_sum_dialog.png') })
    console.log('Saved aiq_v44_160_message_box_sum_dialog.png')

    // Click OK
    await page.locator('[data-testid="dialog-btn-ok"], button:has-text("OK")').first().click()
    await page.waitForTimeout(1500)
  }

  // Capture execution console
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_161_execution_console_after_sum.png') })
  console.log('Saved aiq_v44_161_execution_console_after_sum.png')

  await browser.close()
}

run().catch((e) => {
  console.error('Error:', e)
  process.exit(1)
})
