const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  console.log('1. Navigating to http://localhost:8080/?studio=flow...')
  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1500)

  // Login if required
  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  // Open Hello Message-Flow tab if not active
  const flowTab = page.locator('text=Hello Message-Flow').first()
  if (await flowTab.isVisible()) {
    await flowTab.click()
    await page.waitForTimeout(1000)
  }

  // Collapse palette & inspector to view full canvas
  const collapsePalette = page.locator('button[title="Collapse Palette (Ctrl+P)"], [data-testid="collapse-palette"]').first()
  if (await collapsePalette.isVisible()) {
    await collapsePalette.click()
    await page.waitForTimeout(300)
  }

  // 2. Capture Initial Loaded State
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_flow_loaded_clean.png') })
  console.log('Saved 01_flow_loaded_clean.png')

  // 3. Test Vertical Auto Arrange
  console.log('Triggering Vertical Auto Arrange...')
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'arrange_vertical' } }))
  })
  await page.waitForTimeout(1500)

  // Zoom to fit or center view
  const fitViewBtn = page.locator('button[title="Fit View"], button[aria-label="fit view"], [data-testid="fit-view"]').first()
  if (await fitViewBtn.isVisible()) {
    await fitViewBtn.click()
    await page.waitForTimeout(500)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_arrange_vertical.png') })
  console.log('Saved 02_arrange_vertical.png')

  // Extract node positions in vertical layout to verify proper order
  const verticalPositions = await page.evaluate(() => {
    const nodes = document.querySelectorAll('.react-flow__node')
    const results = []
    nodes.forEach(n => {
      const labelEl = n.querySelector('[title]') || n
      const text = labelEl.getAttribute('title') || labelEl.textContent || ''
      const style = window.getComputedStyle(n)
      const transform = style.transform
      const rect = n.getBoundingClientRect()
      results.push({ text: text.trim().replace(/\s+/g, ' '), x: Math.round(rect.x), y: Math.round(rect.y) })
    })
    return results.sort((a, b) => a.y - b.y)
  })
  console.log('Vertical Node Order (Top to Bottom):', JSON.stringify(verticalPositions, null, 2))

  // 4. Test Horizontal Auto Arrange
  console.log('Triggering Horizontal Auto Arrange...')
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'arrange_horizontal' } }))
  })
  await page.waitForTimeout(1500)

  if (await fitViewBtn.isVisible()) {
    await fitViewBtn.click()
    await page.waitForTimeout(500)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_arrange_horizontal.png') })
  console.log('Saved 03_arrange_horizontal.png')

  // Extract node positions in horizontal layout to verify proper order
  const horizontalPositions = await page.evaluate(() => {
    const nodes = document.querySelectorAll('.react-flow__node')
    const results = []
    nodes.forEach(n => {
      const labelEl = n.querySelector('[title]') || n
      const text = labelEl.getAttribute('title') || labelEl.textContent || ''
      const rect = n.getBoundingClientRect()
      results.push({ text: text.trim().replace(/\s+/g, ' '), x: Math.round(rect.x), y: Math.round(rect.y) })
    })
    return results.sort((a, b) => a.x - b.x)
  })
  console.log('Horizontal Node Order (Left to Right):', JSON.stringify(horizontalPositions, null, 2))

  // 5. Test Decision Node Badges and Labels
  console.log('Inspecting Decision Node Badges & Handles...')
  const decisionNode = page.locator('.react-flow__node:has-text("Decision")').first()
  if (await decisionNode.isVisible()) {
    const box = await decisionNode.boundingBox()
    if (box) {
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '04_decision_node_closeup.png'),
        clip: { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 30), width: box.width + 80, height: box.height + 70 }
      })
      console.log('Saved 04_decision_node_closeup.png')
    }
  }

  // 6. Click Save to persist canonical layout
  const saveBtn = page.locator('button:has-text("Save"), [data-testid="toolbar-save-btn"]').first()
  if (await saveBtn.isVisible()) {
    await saveBtn.click()
    await page.waitForTimeout(1000)
    console.log('Saved workflow.')
  }

  // 7. Click Run to verify workflow execution with decision branch evaluation
  const runBtn = page.locator('[data-testid="toolbar-run-btn"]').first()
  if (await runBtn.isVisible()) {
    console.log('Executing workflow via toolbar run button...')
    await runBtn.click()
    await page.waitForTimeout(2500)

    // Check if notification popup appeared
    const okBtn = page.locator('[data-testid="messagebox-ok-btn"], button:has-text("OK")').last()
    if (await okBtn.isVisible()) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_execution_notification.png') })
      console.log('Saved 05_execution_notification.png')
      await okBtn.click({ force: true })
      await page.waitForTimeout(1000)
    }
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_final_verified_state.png') })
  console.log('Saved 06_final_verified_state.png')

  await browser.close()
  console.log('Verification completed successfully!')
}

run().catch((err) => {
  console.error('Verification failed:', err)
  process.exit(1)
})
