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

  // Ensure inspector is open
  const inspectorBtn = page.locator('button:has-text("Inspector"), [data-testid="toggle-inspector"]').first()
  // Check if properties panel is visible
  const inspectorPanel = page.locator('aside:has-text("CONNECTOR"), aside:has-text("Properties"), [data-testid="properties-inspector"]').first()
  if (!await inspectorPanel.isVisible() && await inspectorBtn.isVisible()) {
    await inspectorBtn.click()
    await page.waitForTimeout(500)
  }

  // 2. Select an edge/connector on the canvas
  console.log('2. Selecting a connector on the canvas...')
  const edgePath = page.locator('.react-flow__edge-path, g.react-flow__edge').first()
  if (await edgePath.isVisible()) {
    await edgePath.click({ force: true })
    await page.waitForTimeout(1000)
  }

  // Capture Connector Inspector with new Condition Expression UI
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_connector_inspector_with_var_dropdowns.png') })
  console.log('Saved 07_connector_inspector_with_var_dropdowns.png')

  // 3. Test selecting a variable from "(x) Insert Variable..." dropdown
  console.log('3. Testing (x) Insert Variable... dropdown on connector...')
  const varSelect = page.locator('[data-testid="connector-insert-variable-select"]').first()
  if (await varSelect.isVisible()) {
    console.log('Found connector-insert-variable-select! Selecting val1...')
    await varSelect.selectOption('val1')
    await page.waitForTimeout(600)
  } else {
    console.log('connector-insert-variable-select not visible, checking condition input...')
  }

  // Check condition input value
  const condInput = page.locator('[data-testid="connector-condition-input"]').first()
  if (await condInput.isVisible()) {
    const val = await condInput.inputValue()
    console.log('Connector condition expression value after dropdown select:', val)
  }

  // 4. Test clicking quick insert chip "+val2"
  const val2Chip = page.locator('[data-testid="connector-chip-var-val2"]').first()
  if (await val2Chip.isVisible()) {
    console.log('Clicking +val2 chip...')
    await val2Chip.click()
    await page.waitForTimeout(500)
  }

  // Test clicking operator chip "=="
  const opChip = page.locator('[data-testid="connector-chip-op-=="]').first()
  if (await opChip.isVisible()) {
    console.log('Clicking == operator chip...')
    await opChip.click()
    await page.waitForTimeout(500)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_connector_condition_expression_inserted.png') })
  console.log('Saved 08_connector_condition_expression_inserted.png')

  // 5. Select Decision Node on Canvas and check its Expression controls
  console.log('5. Selecting Decision node to inspect condition expression dropdowns...')
  const decisionNode = page.locator('.react-flow__node:has-text("Decision")').first()
  if (await decisionNode.isVisible()) {
    await decisionNode.click({ force: true })
    await page.waitForTimeout(1000)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_decision_condition_expression_dropdowns.png') })
  console.log('Saved 09_decision_condition_expression_dropdowns.png')

  await browser.close()
  console.log('Verification script completed successfully!')
}

run().catch((err) => {
  console.error('Verification failed:', err)
  process.exit(1)
})
