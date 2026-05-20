/**
 * Code.gs — Google Apps Script for HealthLog
 *
 * DEPLOYMENT:
 *   1. Open https://script.google.com
 *   2. Create a new project → paste this entire file in
 *   3. Replace SHEET_ID with your actual Google Sheet ID (see setup-guide.md)
 *   4. Deploy → Manage Deployments → New Deployment
 *      Type: Web App | Execute as: Me | Who has access: Anyone
 *   5. Copy the Web App URL → paste in .env.local and env-loader.js
 *
 * SHEET COLUMNS (in order):
 *   A: Timestamp | B: Time | C: Date | D: Units | E: Weight
 *   F: Medication | G: Blood Pressure | H: Other
 */

// ── CONFIG ─────────────────────────────────────────────────────────────────
var SHEET_ID   = '1wikkeChEVmLV35OZbybG46Ss-tDDbxzt0PXT_czSCJo'; // ← Replace with your Sheet ID
var SHEET_NAME = 'HealthLog';            // ← Tab name in your Sheet (create it first)
// ──────────────────────────────────────────────────────────────────────────

/**
 * Handle GET requests (health-check ping)
 */
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', message: 'HealthLog endpoint is live.' }))
    .setMimeType(ContentService.MimeType.JSON);
} 

/**
 * Handle POST requests from the web form
 */
function doPost(e) {
  try {
    // Parse incoming JSON body
    var raw  = e.postData ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var ss    = SpreadsheetApp.openById(SHEET_ID);
    var sheet = ss.getSheetByName(SHEET_NAME);

    // Auto-create the sheet + header row if it doesn't exist
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        'Submitted At', 'Time', 'Date', 'Units', 'Weight',
        'Medication', 'Blood Pressure', 'Other'
      ]);
      // Style the header row
      var header = sheet.getRange(1, 1, 1, 8);
      header.setFontWeight('bold');
      header.setBackground('#4F46E5');
      header.setFontColor('#FFFFFF');
    }

    // Append the new data row
    sheet.appendRow([
      data.submittedAt   || new Date().toISOString(),
      data.time          || '',
      data.date          || '',
      data.units         || '',
      data.weight        || '',
      data.medication    || '',
      data.bloodPressure || '',
      data.other         || ''
    ]);

    return buildResponse({ status: 'success', message: 'Row appended.' });

  } catch (err) {
    Logger.log('HealthLog error: ' + err.toString());
    return buildResponse({ status: 'error', message: err.toString() }, 500);
  }
}

/**
 * Build a JSON response with CORS headers so the browser can read it.
 * Note: With mode:'no-cors' on the frontend, the body won't be readable
 *       by the browser anyway — but CORS headers allow a future upgrade
 *       to mode:'cors'.
 */
function buildResponse(payload, code) {
  var output = ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
  return output;
}
