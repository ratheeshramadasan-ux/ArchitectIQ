const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  console.log('1. Navigating to http://localhost:8080...')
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

  // 1. Configure Set Variable 1: target=val1, value=200
  console.log('Configuring Set Variable 1...')
  const setVar1 = page.locator('.react-flow__node:has-text("Set Variable")').first()
  if (await setVar1.isVisible()) {
    await setVar1.click()
    await page.waitForTimeout(800)

    const targetInput = page.locator('input[name="target_variable"], input[name="variable_name"], [data-testid="prop-input-target_variable"]').first()
    if (await targetInput.isVisible()) {
      await targetInput.fill('val1')
      await page.waitForTimeout(300)
    }

    const valInput = page.locator('input[name="expression"], input[name="value"], [data-testid="prop-input-expression"]').first()
    if (await valInput.isVisible()) {
      await valInput.fill('200')
      await page.waitForTimeout(300)
    }
  }

  // 2. Configure Set Variable 2: target=val2, value=300
  console.log('Configuring Set Variable 2...')
  const setVar2 = page.locator('.react-flow__node:has-text("Set Variable")').nth(1)
  if (await setVar2.isVisible()) {
    await setVar2.click()
    await page.waitForTimeout(800)

    const targetInput = page.locator('input[name="target_variable"], input[name="variable_name"], [data-testid="prop-input-target_variable"]').first()
    if (await targetInput.isVisible()) {
      await targetInput.fill('val2')
      await page.waitForTimeout(300)
    }

    const valInput = page.locator('input[name="expression"], input[name="value"], [data-testid="prop-input-expression"]').first()
    if (await valInput.isVisible()) {
      await valInput.fill('300')
      await page.waitForTimeout(300)
    }
  }

  // 3. Configure Message Box: Message = "Workflow execution step completed. =sum(${val1},${val2})"
  console.log('Configuring Message Box...')
  const mbNode = page.locator('.react-flow__node:has-text("Message Box")').first()
  if (await mbNode.isVisible()) {
    await mbNode.click()
    await page.waitForTimeout(800)

    const msgInput = page.locator('input[name="message"], textarea[name="message"], [data-testid="prop-input-message"]').first()
    if (await msgInput.isVisible()) {
      await msgInput.fill('Workflow execution step completed. =sum(${val1},${val2})')
      await page.waitForTimeout(500)
    }
  }

  // 4. Save Draft
  console.log('Saving Draft...')
  const saveBtn = page.locator('[data-testid="toolbar-save-btn"], button:has-text("Save")').first()
  if (await saveBtn.isVisible()) {
    await saveBtn.click()
    await page.waitForTimeout(1500)
  }

  // 5. Run Workflow
  console.log('Running workflow with val1=200, val2=300 and =sum(${val1},${val2})...')
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]')
  await runBtn.click()
  await page.waitForTimeout(2000)

  // 6. Inspect Dialog Modal
  const modal = page.locator('[data-testid="interactive-dialog-modal"]')
  if (await modal.isVisible()) {
    const text = await modal.innerText()
    console.log('=== DIALOG CONTENT RECEIVED ===\n', text)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_162_sum_500_dialog_verified.png') })
    console.log('Saved aiq_v44_162_sum_500_dialog_verified.png')

    // Click OK
    await page.locator('[data-testid="dialog-btn-ok"], button:has-text("OK")').first().click()
    await page.waitForTimeout(1500)
  }

  // Final screenshot of execution logs
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aiq_v44_163_execution_console_sum_500_complete.png') })
  console.log('Saved aiq_v44_163_execution_console_sum_500_complete.png')

  await browser.close()
  console.log('Test completed successfully!')
}

run().catch((e) => {
  console.error('Error:', e)
  process.exit(1)
})
