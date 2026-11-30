const path = require('path')
const fs = require('fs')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots'

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
}

async function run() {
  console.log('--- Starting G11 Browser-Level Acceptance Script ---')
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  // Track console errors
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[Browser Console Error]:`, msg.text())
  })
  page.on('pageerror', err => {
    console.log(`[Browser Page Error]:`, err.message)
  })

  console.log('Step 1: Navigating to Web Studio at http://localhost:5173...')
  await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded', timeout: 15000 })
  await page.waitForTimeout(2000)

  // Login if required
  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    console.log('Logging in as admin@architectiq.io...')
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2500)
  }

  // Ensure Flow Studio is selected
  const flowTab = page.locator('button[role="tab"]:has-text("Flow Studio")').first()
  if (await flowTab.isVisible()) {
    await flowTab.click()
    await page.waitForTimeout(1000)
  }

  // Open Project Explorer or check open projects
  console.log('Checking open tabs and project inventory...')
  const helloProjectBtn = page.locator('button:has-text("Hello Message"), span:has-text("Hello Message")').first()
  if (await helloProjectBtn.isVisible()) {
    console.log('Found Hello Message project button, clicking...')
    await helloProjectBtn.click()
    await page.waitForTimeout(1500)
  }

  const openFlowBtn = page.locator('button:has-text("Open in Flow Studio"), button:has-text("Open Project")').first()
  if (await openFlowBtn.isVisible()) {
    console.log('Opening Flow in canvas...')
    await openFlowBtn.click()
    await page.waitForTimeout(2000)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_hello_flow_initial_state.png'), fullPage: false })
  console.log('Saved screenshot: 01_hello_flow_initial_state.png')

  // Let's inspect canvas nodes
  const reactFlowNodes = page.locator('.react-flow__node')
  const nodeCount = await reactFlowNodes.count()
  console.log(`Rendered React Flow Nodes count: ${nodeCount}`)

  for (let i = 0; i < Math.min(nodeCount, 7); i++) {
    const text = await reactFlowNodes.nth(i).innerText().catch(() => '')
    console.log(`  Node ${i}:`, text.replace(/\n+/g, ' | ').slice(0, 80))
  }

  await browser.close()
  console.log('--- Initial Browser Probe Complete ---')
}

run().catch(err => {
  console.error('Probe failed:', err)
  process.exit(1)
})
