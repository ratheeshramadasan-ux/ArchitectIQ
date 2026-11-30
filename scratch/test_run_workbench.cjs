const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

;(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

  await page.goto('http://localhost:8080/')
  await page.waitForTimeout(1000)

  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first()
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click()
    await page.waitForTimeout(1500)
  }

  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first()
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click()
    await page.waitForTimeout(2000)
  }

  await page.waitForSelector('.react-flow__node', { timeout: 15000 })

  console.log('Clicking toolbar debug / execute button [data-testid="toolbar-debug-btn"]...')
  const debugBtn = page.locator('[data-testid="toolbar-debug-btn"]')
  await debugBtn.click()
  await page.waitForTimeout(2000)

  // Resolve Message Box modal if it pops up
  const okBtn = page.locator('button:has-text("OK")').first()
  if (await okBtn.isVisible()) {
    console.log('Resolving Message Box prompt...')
    await okBtn.click()
    await page.waitForTimeout(1000)
  }

  // Switch to Console & Logs tab
  const logsTab = page.locator('button:has-text("Console & Logs")').first()
  if (await logsTab.isVisible()) {
    console.log('Switching to Console & Logs...')
    await logsTab.click()
    await page.waitForTimeout(800)
  }

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'
  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_152_execution_console_logs_verified.png') })
  console.log('Captured aiq_v44_152_execution_console_logs_verified.png')

  await browser.close()
  console.log('Done!')
})()
