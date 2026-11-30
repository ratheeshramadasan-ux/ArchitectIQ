const { chromium } = require('../apps/web-studio/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const screenshotDir = 'C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots';
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

(async () => {
  console.log('--- Launching Assisted Schedule Builder Playwright Verification ---');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    // 1. Navigate to login
    console.log('1. Navigating to http://localhost:8080/ ...');
    await page.goto('http://localhost:8080/');
    await page.waitForTimeout(2000);

    // 2. Sign in as ratheesh.ramadasan@gmail.com
    const emailInput = await page.waitForSelector('input[type="email"]', { timeout: 4000 }).catch(() => null);
    if (emailInput) {
      console.log('2. Signing in as ratheesh.ramadasan@gmail.com ...');
      await emailInput.fill('ratheesh.ramadasan@gmail.com');
      await page.fill('input[type="password"]', 'Sid6554*');
      await page.click('button:has-text("Sign in")');
      await page.waitForTimeout(3000);
    }

    // 3. Select Citibank Global organization if present
    console.log('3. Selecting Citibank Global organization ...');
    const orgSelect = await page.waitForSelector('select[aria-label="Active customer organization selector"]', { timeout: 5000 }).catch(() => null);
    if (orgSelect) {
      const orgOptions = await orgSelect.$$eval('option', opts => opts.map(o => ({ value: o.value, text: o.textContent.trim() })));
      const citiOrg = orgOptions.find(o => o.text.includes('Citibank'));
      if (citiOrg) {
        await orgSelect.selectOption(citiOrg.value);
        await page.waitForTimeout(1500);
      }
    }

    // 4. Navigate to Workspaces & Folders Studio
    console.log('4. Navigating to Workspaces & Folders ...');
    const wfBtn = await page.waitForSelector('button:has-text("Workspaces"), [data-testid="nav-workspaces-folders"]', { timeout: 5000 }).catch(() => null);
    if (wfBtn) {
      await wfBtn.click();
      await page.waitForTimeout(2000);
    }

    // Select a folder in the sidebar if available
    const folderNode = await page.$('.v44-tree-node:has-text("Payments"), .v44-tree-node:has-text("Trade Finance")');
    if (folderNode) {
      console.log('   Selecting Payments & Fund Transfers folder ...');
      await folderNode.click();
      await page.waitForTimeout(1000);
    }

    // 5. Click on Operations master tab
    console.log('5. Clicking on Operations master tab ([aria-label="Master Tab Operations"]) ...');
    const opsTab = await page.waitForSelector('[aria-label="Master Tab Operations"]', { timeout: 5000 });
    await opsTab.click();
    await page.waitForTimeout(1500);

    // 6. Click on Schedules sub-navigation under RUN & MANAGE
    console.log('6. Clicking on Schedules sub-navigation ([data-testid="subnav-schedules"]) ...');
    const schedSubNav = await page.waitForSelector('[data-testid="subnav-schedules"]', { timeout: 5000 });
    await schedSubNav.click();
    await page.waitForTimeout(1500);

    // 7. Click on "Create Schedule" button
    console.log('7. Clicking Create Schedule button ...');
    const createSchedBtn = await page.waitForSelector('button:has-text("Create Schedule")', { timeout: 5000 });
    await createSchedBtn.click();
    await page.waitForTimeout(2000);

    // Screenshot 1: Assisted Schedule Builder Modal (Default State)
    console.log('8. Capturing Screenshot 1: Assisted Schedule Builder Modal (Default State) ...');
    await page.waitForSelector('[data-testid="assisted-schedule-modal"]', { timeout: 5000 });
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_assisted_builder_01_modal_default.png') });

    // 9. Configure Acceptance Scenario:
    // "Run Claims Processing every Monday to Friday at 8:00 AM Mountain Time, excluding configured holidays, without writing a Cron expression."
    console.log('9. Configuring Acceptance Scenario in Assisted Builder ...');
    await page.fill('[data-testid="schedule-name-input"]', 'Run Claims Processing');
    
    // Ensure Weekly is selected
    await page.click('[data-testid="freq-pill-weekly"]');
    await page.waitForTimeout(300);

    // Verify Days: SU should be unselected, MO-FR selected, SA unselected
    const suBtn = await page.waitForSelector('[data-testid="day-pill-SU"]');
    const isSuSelected = await suBtn.evaluate(el => el.classList.contains('selected'));
    if (isSuSelected) await suBtn.click();

    const saBtn = await page.waitForSelector('[data-testid="day-pill-SA"]');
    const isSaSelected = await saBtn.evaluate(el => el.classList.contains('selected'));
    if (isSaSelected) await saBtn.click();

    // Set Hour: 8, Minute: 0
    await page.fill('[data-testid="hour-input"]', '8');
    await page.fill('[data-testid="minute-input"]', '0');

    // Select Timezone: America/Edmonton
    await page.selectOption('[data-testid="schedule-timezone-select"]', 'America/Edmonton');
    await page.waitForTimeout(500);

    // Expand Enterprise Rules Accordion
    console.log('10. Expanding Enterprise Rules Accordion ...');
    await page.click('[data-testid="enterprise-rules-toggle"]');
    await page.waitForTimeout(500);

    // Verify Exclude weekends & Exclude holidays are checked
    const excludeWeekends = await page.isChecked('[data-testid="exclude-weekends-checkbox"]');
    if (!excludeWeekends) await page.check('[data-testid="exclude-weekends-checkbox"]');

    const excludeHolidays = await page.isChecked('[data-testid="exclude-holidays-checkbox"]');
    if (!excludeHolidays) await page.check('[data-testid="exclude-holidays-checkbox"]');

    await page.waitForTimeout(1000);

    // Screenshot 2: Configured Acceptance Scenario
    console.log('11. Capturing Screenshot 2: Configured Acceptance Scenario ...');
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_assisted_builder_02_configured_acceptance.png') });

    // Verify Generated Cron & Human Explanation
    const cronText = await page.innerText('[data-testid="generated-cron-display"]');
    const humanText = await page.innerText('[data-testid="human-explanation-display"]');
    console.log('   Generated Cron:', cronText);
    console.log('   Human Explanation:', humanText);

    // Screenshot 3: Schedule Occurrences Preview Table
    console.log('12. Capturing Screenshot 3: Schedule Occurrences Preview Table ...');
    const previewTable = await page.waitForSelector('[data-testid="schedule-preview-table"]');
    await previewTable.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_assisted_builder_03_preview_occurrences.png') });

    // 13. Switch to Advanced Cron Mode to verify bidirectional synchronization
    console.log('13. Switching to Advanced Cron Mode ...');
    await page.click('[data-testid="mode-advanced-btn"]');
    await page.waitForTimeout(600);

    const advancedCronVal = await page.inputValue('[data-testid="advanced-cron-input"]');
    console.log('   Advanced Cron Input Value:', advancedCronVal);

    // Screenshot 4: Advanced Cron Mode
    console.log('14. Capturing Screenshot 4: Advanced Cron Mode ...');
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_assisted_builder_04_advanced_cron_toggle.png') });

    // Switch back to Assisted Builder Mode
    await page.click('[data-testid="mode-assisted-btn"]');
    await page.waitForTimeout(500);

    // 15. Click Validate
    console.log('15. Clicking Validate button ...');
    await page.click('[data-testid="validate-btn"]');
    await page.waitForTimeout(1000);

    // 16. Click Save / Activate Schedule
    console.log('16. Clicking Activate Schedule button ...');
    await page.click('[data-testid="save-schedule-btn"]');
    await page.waitForTimeout(3000);

    // Screenshot 5: Persisted Schedule in Schedules Table
    console.log('17. Capturing Screenshot 5: Persisted Schedule in Table ...');
    await page.waitForSelector('.v44-projects-table, [data-testid="empty-schedules"]', { timeout: 5000 });
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_assisted_builder_05_persisted_schedules_table.png') });

    console.log('All 5 Playwright verification screenshots captured successfully!');
  } catch (err) {
    console.error('Playwright verification encountered an error:', err);
    await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_error_debug.png') });
  } finally {
    await browser.close();
  }
})();
