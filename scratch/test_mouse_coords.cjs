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

  const res = await page.evaluate(() => {
    const badges = Array.from(document.querySelectorAll('[data-testid^="connector-badge-"]'))
    return badges.map(b => ({
      testId: b.getAttribute('data-testid'),
      text: b.innerText,
      title: b.getAttribute('title'),
      className: b.className,
      rect: b.getBoundingClientRect()
    }))
  })
  console.log('Badges found:', res)

  if (res.length > 0) {
    // Hover using page.mouse.move to the exact center coordinates of the False badge!
    const falseB = res.find(b => b.text.includes('False'))
    if (falseB) {
      const centerX = falseB.rect.x + falseB.rect.width / 2
      const centerY = falseB.rect.y + falseB.rect.height / 2
      console.log(`Moving mouse to (${centerX}, ${centerY})...`)
      await page.mouse.move(centerX, centerY)
      await page.waitForTimeout(600)

      const tooltips = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('[data-testid^="connector-hover-tooltip-"]'))
        return els.map(el => el.innerText)
      })
      console.log('Tooltips found after mouse move:', tooltips)
    }
  }

  await browser.close()
}

run()
