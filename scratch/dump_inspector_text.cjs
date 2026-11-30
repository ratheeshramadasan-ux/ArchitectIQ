const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

async function run() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })

  await page.goto('http://localhost:8080/?studio=flow', { waitUntil: 'domcontentloaded' })
  const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null)
  if (emailInput) {
    await emailInput.fill('ratheesh.ramadasan@gmail.com')
    await page.fill('input[type="password"]', 'Sid6554*')
    await page.click('button:has-text("Sign in")')
    await page.waitForTimeout(3000)
  }

  const flowTab = page.locator('text=Hello Message-Flow').first()
  if (await flowTab.isVisible()) {
    await flowTab.click()
    await page.waitForTimeout(1500)
  }

  // Create folder
  await page.locator('.react-flow__node').filter({ hasText: 'Create Folder' }).first().click()
  await page.waitForTimeout(1000)
  const createFolderProps = await page.evaluate(() => {
    const inspector = document.querySelector('[data-testid="universal-properties-inspector"]')
    return inspector ? inspector.innerText : 'Not found'
  })
  console.log('=== CREATE FOLDER INSPECTOR ===')
  console.log(createFolderProps)

  // Folder exists
  await page.locator('.react-flow__node').filter({ hasText: 'Folder Exists' }).first().click()
  await page.waitForTimeout(1000)
  const folderExistsProps = await page.evaluate(() => {
    const inspector = document.querySelector('[data-testid="universal-properties-inspector"]')
    return inspector ? inspector.innerText : 'Not found'
  })
  console.log('=== FOLDER EXISTS INSPECTOR ===')
  console.log(folderExistsProps)

  await browser.close()
}

run()
