const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)

  // Login
  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first()
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click()
    await page.waitForTimeout(2000)
  }

  // Open Project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first()
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click()
    await page.waitForTimeout(2000)
  }

  await page.waitForSelector('.react-flow__node', { timeout: 15000 })

  // Click Run Artifact
  console.log('Clicking Run Artifact...')
  const runBtn = page.locator('button:has-text("Run Artifact")').first()
  if (await runBtn.isVisible()) {
    await runBtn.click()
    await page.waitForTimeout(1500)
  }

  // Handle Message Box interactive modal
  const okBtn = page.locator('button:has-text("OK")').first()
  if (await okBtn.isVisible()) {
    console.log('Clicking OK on Message Box prompt...')
    await okBtn.click()
    await page.waitForTimeout(1200)
  }

  // Switch to Console & Logs
  const logsTab = page.locator('button:has-text("Console & Logs")').first()
  if (await logsTab.isVisible()) {
    await logsTab.click()
    await page.waitForTimeout(800)
  }

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'
  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_151_live_execution_logs_sum_500.png') })
  console.log('Captured aiq_v44_151_live_execution_logs_sum_500.png')

  // Check logs text
  const logEntries = await page.locator('body').innerText()
  console.log('Log snippet contains 500:', logEntries.includes('500') || logEntries.includes('assigned'))

  await browser.close()
})()
