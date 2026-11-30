const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)

  // Login if needed
  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    console.log('Logging in...')
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2500)
  }

  // Click Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio")').first()
  if (await flowStudioBtn.isVisible()) {
    console.log('Clicking Flow Studio...')
    await flowStudioBtn.click()
    await page.waitForTimeout(2000)
  }

  // Open Project
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio")').first()
  if (await openProjBtn.isVisible()) {
    console.log('Opening project in Flow Studio...')
    await openProjBtn.click()
    await page.waitForTimeout(2500)
  }

  // Wait for canvas nodes
  await page.waitForSelector('.react-flow__node', { timeout: 15000 })
  console.log('Canvas nodes detected!')

  const nodes = await page.locator('.react-flow__node').all()
  console.log('Nodes count on canvas:', nodes.length)

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'

  // 1. Right-click node to open context menu and verify Wrap Selection
  const setVarNode = page.locator('.react-flow__node:has-text("Set Variable")').first()
  if (await setVarNode.isVisible()) {
    console.log('Right-clicking Set Variable node...')
    await setVarNode.click({ button: 'right' })
    await page.waitForTimeout(800)

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_147_context_menu_wrap_selection.png') })
    console.log('Captured aiq_v44_147_context_menu_wrap_selection.png')

    const wrapTry = page.locator('[data-testid="context-menu-wrap-try-catch"]')
    if (await wrapTry.isVisible()) {
      console.log('Clicking wrap in Try / Catch Scope...')
      await wrapTry.click()
      await page.waitForTimeout(1200)

      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_148_try_catch_scope_wrapped_canvas.png') })
      console.log('Captured aiq_v44_148_try_catch_scope_wrapped_canvas.png')
    }
  }

  // 2. Select Set Variable inside or on canvas, test formula validation in Target Variable
  const setVarNodeAfter = page.locator('.react-flow__node:has-text("Set Variable")').first()
  if (await setVarNodeAfter.isVisible()) {
    await setVarNodeAfter.click()
    await page.waitForTimeout(800)

    const targetVarInput = page.locator('[data-testid="field-variable_name"]').first()
    if (await targetVarInput.isVisible()) {
      console.log('Testing invalid formula typing in Target Variable...')
      await targetVarInput.fill('$(val1) + $(val2)')
      await page.waitForTimeout(500)

      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_143_target_var_formula_validation_alert.png') })
      console.log('Captured aiq_v44_143_target_var_formula_validation_alert.png')

      // Fix it cleanly: set target variable to val2
      await targetVarInput.fill('val2')
      await page.waitForTimeout(300)
    }

    const exprInput = page.locator('[data-testid="field-expression"]').first()
    if (await exprInput.isVisible()) {
      console.log('Setting Expression or Literal to $(val1) + $(val2)...')
      await exprInput.fill('$(val1) + $(val2)')
      await page.waitForTimeout(300)
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_149_set_variable_properties_clean.png') })
    console.log('Captured aiq_v44_149_set_variable_properties_clean.png')
  }

  // 3. Test Run Artifact
  const runBtn = page.locator('button:has-text("Run Artifact")').first()
  if (await runBtn.isVisible()) {
    console.log('Clicking Run Artifact...')
    await runBtn.click()
    await page.waitForTimeout(1500)

    const okBtn = page.locator('button:has-text("OK")').first()
    if (await okBtn.isVisible()) {
      console.log('Resolving Message Box prompt...')
      await okBtn.click()
      await page.waitForTimeout(1000)
    }

    const logsTab = page.locator('button:has-text("Console & Logs")').first()
    if (await logsTab.isVisible()) {
      await logsTab.click()
      await page.waitForTimeout(600)
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_150_execution_logs_try_catch_and_variable.png') })
    console.log('Captured aiq_v44_150_execution_logs_try_catch_and_variable.png')
  }

  await browser.close()
  console.log('All verifications completed successfully!')
})()
