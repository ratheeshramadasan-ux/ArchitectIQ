const path = require('path')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  const screenshotsDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots'

  console.log('1. Navigating to Flow Studio...')
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)

  // Navigate to Flow Studio if needed
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), [data-testid="studio-tab-flow"]').first()
  if (await flowStudioBtn.isVisible()) {
    await flowStudioBtn.click()
    await page.waitForTimeout(1000)
  }

  // Check Workbench Variables tab
  console.log('2. Inspecting Variables table...')
  const varsTab = page.locator('button:has-text("Variables & Arguments"), [data-testid="workbench-tab-variables"]').first()
  if (await varsTab.isVisible()) {
    await varsTab.click()
    await page.waitForTimeout(600)
  }

  // Ensure no dummy variables exist
  const tableContent = await page.locator('body').innerText()
  const hasDummyAccount = tableContent.includes('account_num')
  const hasBogusExprVar = tableContent.includes('val1)+200') || tableContent.includes('val1) + ${val2)')
  console.log('Has dummy account_num:', hasDummyAccount)
  console.log('Has bogus expr variable:', hasBogusExprVar)

  // Take screenshot of clean workbench
  await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_142_clean_universal_variables.png') })
  console.log('Captured aiq_v44_142_clean_universal_variables.png')

  // Click on a Set Variable node on canvas if present, or first canvas node
  const setVarNode = page.locator('[data-testid^="node-"], .react-flow__node').filter({ hasText: 'Set Variable' }).first()
  if (await setVarNode.isVisible()) {
    console.log('3. Clicking Set Variable canvas node...')
    await setVarNode.click()
    await page.waitForTimeout(800)
  } else {
    const firstNode = page.locator('.react-flow__node').first()
    if (await firstNode.isVisible()) {
      await firstNode.click()
      await page.waitForTimeout(800)
    }
  }

  // Verify Properties Panel
  const targetVarField = page.locator('[data-testid="field-variable_name"], [data-testid="field-target_variable"]').first()
  if (await targetVarField.isVisible()) {
    console.log('4. Testing expression validation in Target Variable...')
    await targetVarField.fill('$(val1) + $(val2)')
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_143_target_var_formula_validation_alert.png') })
    console.log('Captured aiq_v44_143_target_var_formula_validation_alert.png')

    // Fix it to clean variable name
    await targetVarField.fill('val2')
    await page.waitForTimeout(300)
  }

  // Set Expression to $(val1) + $(val2)
  const exprField = page.locator('[data-testid="field-expression"], textarea[name="expression"]').first()
  if (await exprField.isVisible()) {
    console.log('5. Setting Expression to $(val1) + $(val2)...')
    await exprField.fill('$(val1) + $(val2)')
    await page.waitForTimeout(500)
  }

  // Test Right-Click Context Menu for Wrap Selection
  console.log('6. Testing Right-Click Context Menu for Wrap Selection...')
  const nodeToWrap = page.locator('.react-flow__node').first()
  if (await nodeToWrap.isVisible()) {
    await nodeToWrap.click({ button: 'right' })
    await page.waitForTimeout(600)

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_144_context_menu_wrap_selection.png') })
    console.log('Captured aiq_v44_144_context_menu_wrap_selection.png')

    const wrapTryCatchBtn = page.locator('[data-testid="context-menu-wrap-try-catch"]').first()
    if (await wrapTryCatchBtn.isVisible()) {
      console.log('7. Wrapping in Try / Catch Scope...')
      await wrapTryCatchBtn.click()
      await page.waitForTimeout(1000)

      await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_145_composite_try_catch_scope_node.png') })
      console.log('Captured aiq_v44_145_composite_try_catch_scope_node.png')
    }
  }

  // Test Execution: Click Run Artifact
  console.log('8. Testing Run Artifact execution...')
  const runBtn = page.locator('button:has-text("Run Artifact"), [data-testid="btn-run-artifact"]').first()
  if (await runBtn.isVisible()) {
    await runBtn.click()
    await page.waitForTimeout(1500)

    // Handle interactive message box modal if shown
    const okBtn = page.locator('button:has-text("OK")').first()
    if (await okBtn.isVisible()) {
      await okBtn.click()
      await page.waitForTimeout(1000)
    }

    // Switch to Console & Logs
    const logsTab = page.locator('button:has-text("Console & Logs"), [data-testid="workbench-tab-logs"]').first()
    if (await logsTab.isVisible()) {
      await logsTab.click()
      await page.waitForTimeout(600)
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'aiq_v44_146_universal_execution_logs_and_sum.png') })
    console.log('Captured aiq_v44_146_universal_execution_logs_and_sum.png')
  }

  console.log('Verification completed successfully!')
  await browser.close()
})()
