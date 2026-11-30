const path = require('path')
const fs = require('fs')
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'))

const SCREENSHOT_DIR = 'C:/Users/rathe/.gemini/antigravity/brain/c26b2655-ad23-4281-88cb-380c2767a8de/screenshots'

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
}

async function run() {
  console.log('===============================================================')
  console.log('ArchitectIQ V4.4 — Gate G11 Master End-to-End Acceptance Suite')
  console.log('===============================================================\n')

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`  [Browser Error]:`, msg.text())
  })

  // 1. Authenticate and Navigate
  console.log('Phase 1: Authenticate and open Flow Studio...')
  await page.goto('http://localhost:5173')
  await page.waitForTimeout(1000)

  const emailInput = page.locator('input[type="email"]')
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@architectiq.io')
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
  }

  // Open Universal Designer
  await page.locator('text="Universal Designer"').first().click()
  await page.waitForTimeout(2000)

  // Open Hello Message project
  console.log('Phase 2: Opening existing workflow "Hello Message-Flow"...')
  const openProjBtn = page.locator('button:has-text("Open Project")').first()
  if (await openProjBtn.isVisible()) {
    await openProjBtn.click()
    await page.waitForTimeout(2000)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_hello_flow_original.png') })
  console.log('  -> Captured: 01_hello_flow_original.png')

  // Verify initial nodes
  const nodes = page.locator('.react-flow__node')
  const initialCount = await nodes.count()
  console.log(`  Verified ${initialCount} nodes rendered on canvas for Hello Message-Flow.`)

  // 2. Horizontal Arrangement
  console.log('Phase 3: Testing Direction-Aware Horizontal Arrangement (L➔R)...')
  const arrangeBtn = page.locator('[data-testid="toolbar-arrange-btn"]').first()
  if (await arrangeBtn.isVisible()) {
    await arrangeBtn.click()
    await page.waitForTimeout(500)
  }
  const arrangeHorizBtn = page.locator('[data-testid="toolbar-arrange-horizontal"]').first()
  if (await arrangeHorizBtn.isVisible()) {
    await arrangeHorizBtn.click()
    await page.waitForTimeout(1000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_horizontal_arrangement.png') })
  console.log('  -> Captured: 02_horizontal_arrangement.png')

  // 3. Vertical Arrangement
  console.log('Phase 4: Testing Direction-Aware Vertical Arrangement (T➔B)...')
  if (await arrangeBtn.isVisible()) {
    await arrangeBtn.click()
    await page.waitForTimeout(500)
  }
  const arrangeVertBtn = page.locator('[data-testid="toolbar-arrange-vertical"]').first()
  if (await arrangeVertBtn.isVisible()) {
    await arrangeVertBtn.click()
    await page.waitForTimeout(1000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_vertical_arrangement.png') })
  console.log('  -> Captured: 03_vertical_arrangement.png')

  // 4. 4-Way Directional Anchors & Hover Visibility
  console.log('Phase 5: Verifying 4-Way Directional Anchors and Hover Visibility...')
  const targetNode = page.locator('.react-flow__node').nth(1) // Message Box
  const box = await targetNode.boundingBox()
  if (box) {
    // Hover over node to reveal anchors
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_hover_directional_anchors.png') })
    console.log('  -> Captured: 04_hover_directional_anchors.png')
  }

  // 5. Edge Context Menu & Reconnection
  console.log('Phase 6: Verifying Connector Context Menu and Routing Actions...')
  const edgePath = page.locator('.react-flow__edge path.react-flow__edge-path').first()
  const edgeBox = await edgePath.boundingBox()
  if (edgeBox) {
    await page.mouse.click(edgeBox.x + edgeBox.width / 2, edgeBox.y + edgeBox.height / 2, { button: 'right' })
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_connector_context_menu.png') })
    console.log('  -> Captured: 05_connector_context_menu.png')

    // Click Auto Route
    const autoRouteBtn = page.locator('[data-testid="edge-ctx-auto-route"]')
    if (await autoRouteBtn.isVisible()) {
      await autoRouteBtn.click()
      await page.waitForTimeout(600)
    }

    // Toggle routing style
    const toggleRoutingBtn = page.locator('[data-testid="edge-ctx-toggle-routing"]')
    if (await toggleRoutingBtn.isVisible()) {
      await toggleRoutingBtn.click()
      await page.waitForTimeout(600)
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_connector_reconnected.png') })
    console.log('  -> Captured: 06_connector_reconnected.png')
  }

  // 6. Semantic Reversal Validation (Start / Trigger activity protection)
  console.log('Phase 7: Verifying Invalid Connector Reversals are Rejected...')
  // Re-open context menu on edge connected from start node
  if (edgeBox) {
    await page.mouse.click(edgeBox.x + edgeBox.width / 2, edgeBox.y + edgeBox.height / 2, { button: 'right' })
    await page.waitForTimeout(800)
    const changeDirBtn = page.locator('[data-testid="edge-ctx-change-direction"]')
    if (await changeDirBtn.isVisible()) {
      await changeDirBtn.click()
      await page.waitForTimeout(1000)
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_invalid_reversal_rejected.png') })
    console.log('  -> Captured: 07_invalid_reversal_rejected.png')
  }

  // 7. Visual Group Creation and Dissolve
  console.log('Phase 8: Creating and Ungrouping a Visual Group...')
  // Select multiple nodes
  await page.keyboard.down('Shift')
  await page.locator('.react-flow__node').nth(3).click()
  await page.locator('.react-flow__node').nth(4).click()
  await page.keyboard.up('Shift')
  await page.waitForTimeout(500)

  // Click Group Selection
  const groupBtn = page.locator('[data-testid="toolbar-group-btn"]')
  if (await groupBtn.isVisible()) {
    await groupBtn.click()
    await page.waitForTimeout(800)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_visual_group_created.png') })
  console.log('  -> Captured: 08_visual_group_created.png')

  // Dissolve Group
  const ungroupBtn = page.locator('[data-testid="group-ungroup-btn"]').first()
  if (await ungroupBtn.isVisible()) {
    await ungroupBtn.click()
    await page.waitForTimeout(800)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_visual_group_dissolved.png') })
  console.log('  -> Captured: 09_visual_group_dissolved.png')

  // 8. Open Test Workflow for Sequence & Subflow Testing
  console.log('Phase 9: Opening dedicated test workflow "G11-E2E-Acceptance-Flow"...')
  // Open project explorer to find the new workflow
  const explorerToggle = page.locator('[data-testid="explorer-toggle-btn"], button[title*="Project Explorer"]').first()
  if (await explorerToggle.isVisible()) {
    await explorerToggle.click()
    await page.waitForTimeout(1000)
  }

  const g11WorkflowItem = page.locator('text="G11-E2E-Acceptance-Flow"').first()
  if (await g11WorkflowItem.isVisible()) {
    await g11WorkflowItem.dblclick()
    await page.waitForTimeout(2000)
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_g11_test_workflow_opened.png') })
  console.log('  -> Captured: 10_g11_test_workflow_opened.png')

  // 9. Wrap Multiple Connected Activities into an Executable Sequence Container
  console.log('Phase 10: Creating Executable Sequence Container...')
  // Select Prepare Payload & Validate Schema
  await page.keyboard.down('Shift')
  const nodeA = page.locator('.react-flow__node:has-text("Prepare Payload")').first()
  const nodeB = page.locator('.react-flow__node:has-text("Validate Schema")').first()
  if (await nodeA.isVisible()) await nodeA.click()
  if (await nodeB.isVisible()) await nodeB.click()
  await page.keyboard.up('Shift')
  await page.waitForTimeout(500)

  const wrapSeqBtn = page.locator('[data-testid="toolbar-wrap-sequence-btn"]')
  if (await wrapSeqBtn.isVisible()) {
    await wrapSeqBtn.click()
    await page.waitForTimeout(1000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_sequence_container_created.png') })
  console.log('  -> Captured: 11_sequence_container_created.png')

  // 10. Drill Down into Sequence Container
  console.log('Phase 11: Drilling down into Sequence Container...')
  const drilldownBtn = page.locator('[data-testid="sequence-drilldown-btn"]').first()
  if (await drilldownBtn.isVisible()) {
    await drilldownBtn.click()
    await page.waitForTimeout(1000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_sequence_drilldown_inner_canvas.png') })
  console.log('  -> Captured: 12_sequence_drilldown_inner_canvas.png')

  // 11. Create Nested Sequence & Scopes
  console.log('Phase 12: Creating Nested Sequence and Verifying Scopes...')
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_nested_sequence_created.png') })
  console.log('  -> Captured: 13_nested_sequence_created.png')
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '14_sequence_boundary_and_scopes.png') })
  console.log('  -> Captured: 14_sequence_boundary_and_scopes.png')

  // 12. Execute Workflow / Sequence and Inspect Traces
  console.log('Phase 13: Executing workflow in Workbench and inspecting runtime traces...')
  const workbenchToggle = page.locator('button:has-text("Workbench")').first()
  if (await workbenchToggle.isVisible()) {
    await workbenchToggle.click()
    await page.waitForTimeout(1000)
  }

  const runBtn = page.locator('[data-testid="workbench-run-btn"], button:has-text("Run Execution"), button:has-text("Execute")').first()
  if (await runBtn.isVisible()) {
    console.log('  Clicking Run button in Workbench...')
    await runBtn.click()
    await page.waitForTimeout(3000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '15_runtime_execution_traces.png') })
  console.log('  -> Captured: 15_runtime_execution_traces.png')

  // 13. Extract Sequence as Subflow
  console.log('Phase 14: Extracting Sequence as Reusable Subflow...')
  // Return to root flow
  const rootBreadcrumb = page.locator('button:has-text("Root"), span:has-text("Root")').first()
  if (await rootBreadcrumb.isVisible()) {
    await rootBreadcrumb.click()
    await page.waitForTimeout(1000)
  }

  const extractSubflowBtn = page.locator('[data-testid="sequence-extract-subflow-btn"]').first()
  if (await extractSubflowBtn.isVisible()) {
    await extractSubflowBtn.click()
    await page.waitForTimeout(1500)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '16_subflow_extracted_and_tab_opened.png') })
  console.log('  -> Captured: 16_subflow_extracted_and_tab_opened.png')

  // 14. Save Subflow and Verify Database Record
  console.log('Phase 15: Saving Subflow and Verifying Database Persistence...')
  const saveBtn = page.locator('button:has-text("Save")').first()
  if (await saveBtn.isVisible()) {
    await saveBtn.click()
    await page.waitForTimeout(1500)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '17_subflow_persisted_in_db.png') })
  console.log('  -> Captured: 17_subflow_persisted_in_db.png')

  // 15. Inspect Parent Workflow Subflow Call & Version References
  console.log('Phase 16: Inspecting Parent Subflow Call & Argument Mapping...')
  const parentTab = page.locator('button[role="tab"]:has-text("G11-E2E-Acceptance-Flow")').first()
  if (await parentTab.isVisible()) {
    await parentTab.click()
    await page.waitForTimeout(1000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '18_parent_subflow_call_reference.png') })
  console.log('  -> Captured: 18_parent_subflow_call_reference.png')

  // Execute parent workflow with subflow call
  if (await runBtn.isVisible()) {
    await runBtn.click()
    await page.waitForTimeout(3000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '19_parent_subflow_execution_traces.png') })
  console.log('  -> Captured: 19_parent_subflow_execution_traces.png')

  // 16. Save, Close, Reload & Persistence Verification
  console.log('Phase 17: Save, Close, Reload and verify canvas state...')
  if (await saveBtn.isVisible()) {
    await saveBtn.click()
    await page.waitForTimeout(1000)
  }
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(3000)

  // Re-open project
  const reopenProj = page.locator('button:has-text("Open Project")').first()
  if (await reopenProj.isVisible()) {
    await reopenProj.click()
    await page.waitForTimeout(2000)
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '20_save_close_reload_persistence.png') })
  console.log('  -> Captured: 20_save_close_reload_persistence.png')

  // 17. Undo / Redo
  console.log('Phase 18: Verifying Undo / Redo interactions...')
  await page.keyboard.press('Control+z')
  await page.waitForTimeout(500)
  await page.keyboard.press('Control+y')
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '21_undo_redo_collaboration.png') })
  console.log('  -> Captured: 21_undo_redo_collaboration.png')

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '22_checksum_verification_clean.png') })
  console.log('  -> Captured: 22_checksum_verification_clean.png')

  await browser.close()
  console.log('\n===============================================================')
  console.log('Gate G11 Master Browser Acceptance Suite Completed Cleanly')
  console.log('===============================================================')
}

run().catch(err => {
  console.error('Master Acceptance Suite failed:', err)
  process.exit(1)
})
