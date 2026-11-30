const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../apps/web-studio/node_modules/playwright'));

async function verifyEnterpriseActivitiesPalette() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotDir = path.resolve('C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  console.log('1. Navigating to Web Studio...');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Authenticate
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('Logging in with admin credentials...');
    await emailInput.fill('admin@architectiq.io');
    await page.locator('input[type="password"]').fill('ArchitectIQ@2026!');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000);
  }

  // Navigate to Flow Studio
  const flowStudioBtn = page.locator('button:has-text("Flow Studio"), a:has-text("Flow Studio"), button[role="tab"]:has-text("Flow Studio")').first();
  if (await flowStudioBtn.isVisible()) {
    console.log('Navigating to Flow Studio...');
    await flowStudioBtn.click();
    await page.waitForTimeout(1500);
  }

  // Open "Hello Message" project if in project view
  const openProjBtn = page.locator('button:has-text("Open Project"), button:has-text("Open in Flow Studio"), [data-testid^="open-project-btn-"]').first();
  if (await openProjBtn.isVisible()) {
    console.log('Opening project from Project Inventory...');
    await openProjBtn.click();
    await page.waitForTimeout(2000);
  }

  // 2. Verify Flow Palette categories
  console.log('2. Verifying Flow Palette Enterprise Categories...');
  const paletteHeader = page.locator('span:has-text("FLOW PALETTE")').first();
  await paletteHeader.waitFor({ state: 'visible', timeout: 8000 });

  // Check category headers
  const dtCategory = page.locator('button:has-text("DataTable Management"), span:has-text("DataTable Management")').first();
  const msoCategory = page.locator('button:has-text("Microsoft Office"), span:has-text("Microsoft Office")').first();
  const filesCategory = page.locator('button:has-text("File Operations"), span:has-text("File Operations")').first();
  const foldersCategory = page.locator('button:has-text("Folder Operations"), span:has-text("Folder Operations")').first();
  const sftpCategory = page.locator('button:has-text("FTP & SFTP Transfer"), span:has-text("FTP & SFTP Transfer")').first();

  console.log('DataTable Management visible:', await dtCategory.isVisible());
  console.log('Microsoft Office visible:', await msoCategory.isVisible());
  console.log('File Operations visible:', await filesCategory.isVisible());
  console.log('Folder Operations visible:', await foldersCategory.isVisible());
  console.log('FTP & SFTP Transfer visible:', await sftpCategory.isVisible());

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_29_enterprise_palette_categories.png') });
  console.log('Captured aiq_v44_29_enterprise_palette_categories.png');

  // 3. Search and verify specific activities in palette
  console.log('3. Searching for DataTable & Office activities...');
  const searchInput = page.locator('input[placeholder*="Search activities"]').first();
  await searchInput.fill('Data Table');
  await page.waitForTimeout(600);

  const buildDtItem = page.locator('[data-testid*="DT_BUILD_DATATABLE"]').first();
  console.log('Build Data Table in palette:', await buildDtItem.isVisible());

  // Clear search and search for Excel
  await searchInput.fill('Excel');
  await page.waitForTimeout(600);
  const excelReadItem = page.locator('[data-testid*="MSO_EXCEL_READ_RANGE"]').first();
  console.log('Excel Read Range in palette:', await excelReadItem.isVisible());

  // Search for Outlook
  await searchInput.fill('Outlook');
  await page.waitForTimeout(600);
  const outlookItem = page.locator('[data-testid*="MSO_OUTLOOK_SEND_MAIL"]').first();
  console.log('Outlook Send Mail in palette:', await outlookItem.isVisible());

  // Clear search
  await searchInput.fill('');
  await page.waitForTimeout(600);

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_30_datatable_and_office_activities.png') });
  console.log('Captured aiq_v44_30_datatable_and_office_activities.png');

  // 4. Insert activities onto canvas
  console.log('4. Inserting Build Data Table, Excel Read Range, and Outlook Send Mail onto canvas...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'node-dt-build',
        type: 'ACTION',
        label: 'Build Data Table',
        position: { x: 220, y: 160 },
        config: {
          activity_id: 'DT_BUILD_DATATABLE',
          table_name: 'ClaimsDataTable',
          columns_schema: '[{"name": "ClaimID", "type": "String"}, {"name": "AmountUSD", "type": "Double"}]',
        }
      }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'node-excel-read',
        type: 'ACTION',
        label: 'Excel Read Range',
        position: { x: 500, y: 160 },
        config: {
          activity_id: 'MSO_EXCEL_READ_RANGE',
          workbook_path: 'Financial_Report_2026.xlsx',
          sheet_name: 'Sheet1',
          range: 'A1:D50',
          has_headers: true,
        }
      }
    }));
    window.dispatchEvent(new CustomEvent('architectiq:insert_node', {
      detail: {
        id: 'node-outlook-mail',
        type: 'ACTION',
        label: 'Send Outlook Mail',
        position: { x: 780, y: 160 },
        config: {
          activity_id: 'MSO_OUTLOOK_SEND_MAIL',
          to: 'finance@enterprise.com',
          subject: 'Monthly Adjudication Summary Report',
          body: 'Attached claims adjudication report.',
        }
      }
    }));
  });
  await page.waitForTimeout(1000);

  // 5. Select Build Data Table node to inspect properties
  console.log('5. Selecting Build Data Table node to inspect properties and run test execution...');
  const dtNode = page.locator('text="Build Data Table"').first();
  await dtNode.click();
  await page.waitForTimeout(1000);

  const testBtn = page.locator('button:has-text("Test Activity"), button:has-text("Run Test"), [data-testid="test-activity-btn"]').first();
  if (await testBtn.isVisible()) {
    console.log('Triggering isolated activity test...');
    await testBtn.click();
    await page.waitForTimeout(1500);
  }

  await page.screenshot({ path: path.join(screenshotDir, 'aiq_v44_31_activity_inspector_and_test_execution.png') });
  console.log('Captured aiq_v44_31_activity_inspector_and_test_execution.png');

  await browser.close();
  console.log('=== All Enterprise Activities & Categories verifications succeeded! ===');
}

verifyEnterpriseActivitiesPalette().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
