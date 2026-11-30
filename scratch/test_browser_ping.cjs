const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

async function testPing() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  
  try {
    console.log('Testing http://localhost:5173...')
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded', timeout: 8000 })
    console.log('5173 title:', await page.title(), 'url:', page.url())
  } catch (e) {
    console.error('5173 error:', e.message)
  }

  try {
    console.log('Testing http://localhost:8080...')
    await page.goto('http://localhost:8080', { waitUntil: 'domcontentloaded', timeout: 8000 })
    console.log('8080 title:', await page.title(), 'url:', page.url())
  } catch (e) {
    console.error('8080 error:', e.message)
  }

  await browser.close()
}

testPing()
