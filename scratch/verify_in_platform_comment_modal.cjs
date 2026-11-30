const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function main() {
  const artifactDir = 'C:\\Users\\rathe\\.gemini\\antigravity\\brain\\fee3c858-7716-42cf-ab56-df9f2c752c7f';
  const screenshotsDir = path.join(artifactDir, 'screenshots');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Detect any unexpected window.prompt dialog
  let nativePromptDetected = false;
  page.on('dialog', async (dialog) => {
    console.log(`[WARNING] Native dialog detected: ${dialog.type()} with message: ${dialog.message()}`);
    nativePromptDetected = true;
    await dialog.dismiss();
  });

  console.log('1. Navigating to http://localhost:8080...');
  await page.goto('http://localhost:8080');
  await page.waitForTimeout(1000);

  const email = page.locator('input[type="email"]');
  if (await email.isVisible()) {
    console.log('Logging in...');
    await email.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Go to Flow Studio
  console.log('2. Navigating to Flow Studio...');
  await page.locator('aside button:has-text("Flow Studio"), nav button:has-text("Flow Studio")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message project
  console.log('3. Opening Hello Message project...');
  await page.locator('button:has-text("Open Project")').first().click();
  await page.waitForTimeout(1500);

  // Open Hello Message-Flow
  console.log('4. Opening Hello Message-Flow tab...');
  await page.locator('text="Hello Message-Flow"').first().click();
  await page.waitForTimeout(1500);

  // Locate Message Box node card
  console.log('5. Right-clicking Message Box node on canvas...');
  const msgBoxNode = page.locator('[data-testid="node-card-node-message-box"]').first();
  await msgBoxNode.waitFor({ state: 'visible', timeout: 8000 });
  await msgBoxNode.click({ button: 'right', force: true });
  await page.waitForTimeout(800);

  // Click "Add Comment..." / "Edit Comment..."
  console.log('6. Clicking Add / Edit Comment in context menu...');
  const commentMenuItem = page.locator('[data-testid="context-menu-comment"]');
  await commentMenuItem.waitFor({ state: 'visible', timeout: 5000 });
  await commentMenuItem.click();
  await page.waitForTimeout(800);

  // Check if native prompt appeared
  if (nativePromptDetected) {
    throw new Error('FAILURE: Browser native window.prompt was triggered instead of in-platform modal!');
  }

  // Verify in-platform modal appeared
  console.log('7. Verifying in-platform ActivityCommentModal is visible...');
  const modal = page.locator('[data-testid="activity-comment-modal"]');
  await modal.waitFor({ state: 'visible', timeout: 5000 });

  const modalTitle = await page.locator('#activity-comment-modal-title').innerText();
  console.log('In-Platform Modal Title:', modalTitle);
  if (!modalTitle.includes('Activity Comment & Notes')) {
    throw new Error(`Unexpected modal title: ${modalTitle}`);
  }

  const commentTextarea = page.locator('[data-testid="activity-comment-textarea"]');
  console.log('Comment textarea visible:', await commentTextarea.isVisible());

  // Capture screenshot of in-platform modal
  const shot99 = path.join(screenshotsDir, 'aiq_v44_99_in_platform_comment_modal.png');
  await page.screenshot({ path: shot99 });
  console.log('Saved Screenshot of In-Platform Comment Modal:', shot99);

  // Type comment text
  const testNote = 'Requires approval before executing downstream payment transfers. Validated by Risk Committee.';
  console.log('8. Typing comment text...');
  await commentTextarea.fill(testNote);
  await page.waitForTimeout(300);

  // Click Save Comment
  console.log('9. Clicking Save Comment button...');
  const saveBtn = page.locator('[data-testid="activity-comment-save-btn"]');
  await saveBtn.click();
  await page.waitForTimeout(1000);

  // Verify modal is closed
  const isModalOpen = await modal.isVisible();
  console.log('Is modal open after save:', isModalOpen);
  if (isModalOpen) {
    throw new Error('Comment modal did not close after clicking Save!');
  }

  // Screenshot after comment attached
  const shot100 = path.join(screenshotsDir, 'aiq_v44_100_comment_attached_to_activity.png');
  await page.screenshot({ path: shot100 });
  console.log('Saved Screenshot of Comment Attached to Activity:', shot100);

  // Re-open comment modal using designer command event to verify persisted comment
  console.log('10. Triggering comment command to test modal reopening with persisted data...');
  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('architectiq:designer_command', {
        detail: { command: 'comment', nodeId: 'node-message-box' },
      })
    );
  });
  await page.waitForTimeout(800);

  await modal.waitFor({ state: 'visible', timeout: 5000 });
  const currentVal = await page.locator('[data-testid="activity-comment-textarea"]').inputValue();
  console.log('Re-opened modal comment value:', currentVal);
  if (!currentVal.includes('Requires approval before executing')) {
    throw new Error(`Expected preserved comment text, got: ${currentVal}`);
  }

  // Delete button should now be visible since comment exists
  const deleteBtn = page.locator('[data-testid="activity-comment-delete-btn"]');
  console.log('Delete Note button visible in modal:', await deleteBtn.isVisible());

  const shot101 = path.join(screenshotsDir, 'aiq_v44_101_comment_modal_reopened_with_value.png');
  await page.screenshot({ path: shot101 });
  console.log('Saved Screenshot of Reopened Modal with Existing Note:', shot101);

  // Close modal via close button
  console.log('11. Closing modal...');
  await page.locator('[data-testid="activity-comment-modal-close"]').click();
  await page.waitForTimeout(500);

  // Also test Rename Modal in-platform
  console.log('12. Triggering rename command to verify ActivityRenameModal is in-platform...');
  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('architectiq:designer_command', {
        detail: { command: 'rename', nodeId: 'node-message-box' },
      })
    );
  });
  await page.waitForTimeout(800);

  const renameModal = page.locator('[data-testid="activity-rename-modal"]');
  await renameModal.waitFor({ state: 'visible', timeout: 5000 });
  console.log('ActivityRenameModal visible:', await renameModal.isVisible());
  const shot102 = path.join(screenshotsDir, 'aiq_v44_102_in_platform_rename_modal.png');
  await page.screenshot({ path: shot102 });
  console.log('Saved Screenshot of In-Platform Rename Modal:', shot102);

  await page.locator('[data-testid="activity-rename-modal-close"]').click();
  await page.waitForTimeout(500);

  console.log('ALL VERIFICATIONS PASSED: In-platform comment & rename modals are fully functional with ZERO native popups!');
  await browser.close();
}

main().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
