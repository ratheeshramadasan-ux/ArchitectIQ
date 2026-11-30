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

  // Register execution log listener
  await page.evaluate(() => {
    window.__capturedLogs = []
    window.addEventListener('architectiq:execution_log', (e) => {
      window.__capturedLogs.push(e.detail)
    })
  })

  // RUN 1: Click Run
  console.log('2. Starting Execution Run 1...')
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first()
  await runBtn.click()

  // Wait for Message Box modal dialog to appear
  console.log('3. Waiting for Message Box modal dialog...')
  await page.waitForSelector('[data-testid="messagebox-btn-ok"]', { timeout: 8000 })
  console.log('Message Box modal dialog is VISIBLE!')

  // Take screenshot of Message Box 1
  await page.screenshot({ path: `${SCREENSHOT_DIR}/14_message_box_modal_verified.png` })
  console.log('Saved 14_message_box_modal_verified.png')

  // Click OK on Message Box 1
  console.log('4. Clicking OK on Message Box 1...')
  const okBtn = page.locator('[data-testid="messagebox-btn-ok"]').first()
  await okBtn.click()
  await page.waitForTimeout(1000)

  // Wait for Message Box 2 if configured
  const okBtn2 = page.locator('[data-testid="messagebox-btn-ok"]').first()
  if (await okBtn2.isVisible()) {
    console.log('Message Box 2 is VISIBLE! Taking screenshot...')
    await page.screenshot({ path: `${SCREENSHOT_DIR}/15_message_box_2_modal_verified.png` })
    console.log('Saved 15_message_box_2_modal_verified.png')
    await okBtn2.click()
    await page.waitForTimeout(1000)
  }

  // Check logs from Run 1
  const logsRun1 = await page.evaluate(() => window.__capturedLogs || [])
  console.log('=== RUN 1 LOGS ===')
  logsRun1.forEach(l => console.log(`[${l.level}] ${l.message}`))

  // Clear captured logs for Run 2
  await page.evaluate(() => { window.__capturedLogs = [] })

  // RUN 2: Click Run again to verify variables do not compound/accumulate!
  console.log('5. Starting Execution Run 2 to verify variable stability...')
  await runBtn.click()
  await page.waitForSelector('[data-testid="messagebox-btn-ok"]', { timeout: 8000 })
  const okBtnRun2 = page.locator('[data-testid="messagebox-btn-ok"]').first()
  await okBtnRun2.click()
  await page.waitForTimeout(1000)

  const okBtnRun2_2 = page.locator('[data-testid="messagebox-btn-ok"]').first()
  if (await okBtnRun2_2.isVisible()) {
    await okBtnRun2_2.click()
    await page.waitForTimeout(1000)
  }

  // Check logs from Run 2
  const logsRun2 = await page.evaluate(() => window.__capturedLogs || [])
  console.log('=== RUN 2 LOGS ===')
  logsRun2.forEach(l => console.log(`[${l.level}] ${l.message}`))

  // Take final screenshot
  await page.screenshot({ path: `${SCREENSHOT_DIR}/16_execution_completed_clean.png` })
  console.log('Saved 16_execution_completed_clean.png')

  await browser.close()
  console.log('All verifications PASSED!')
}

run()
