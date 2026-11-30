const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

async function openFlow() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  await page.goto('http://localhost:5173')
  await page.waitForTimeout(1000)
  
  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  await page.locator('text="Universal Designer"').first().click()
  await page.waitForTimeout(2000)

  console.log('Clicking "Open Project" on Hello Message row...')
  const openProjBtn = page.locator('button:has-text("Open Project")').first()
  await openProjBtn.click()
  await page.waitForTimeout(2500)

  const nodes = page.locator('.react-flow__node')
  const nodeCount = await nodes.count()
  console.log(`ReactFlow Node count after opening: ${nodeCount}`)

  for (let i = 0; i < nodeCount; i++) {
    const text = await nodes.nth(i).innerText().catch(() => '')
    const id = await nodes.nth(i).getAttribute('data-id').catch(() => '')
    console.log(`  Node ${i} [${id}]:`, text.replace(/\n+/g, ' | ').slice(0, 80))
  }

  const edges = page.locator('.react-flow__edge')
  const edgeCount = await edges.count()
  console.log(`ReactFlow Edge count after opening: ${edgeCount}`)

  await browser.close()
}

openFlow().catch(console.error)
