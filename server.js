require('dotenv').config({ path: '.env.local' });

const express = require('express');
const { google } = require('googleapis');

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const SHEET_ID   = process.env.GOOGLE_SHEET_ID;
const SHEET_NAME = 'HealthLog';

function getAuth() {
  return new google.auth.JWT({
    email:  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key:    process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

app.post('/submit', async (req, res) => {
  try {
    const data   = req.body;
    const sheets = google.sheets({ version: 'v4', auth: getAuth() });

    // Ensure header row exists if the sheet is empty
    const check = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range:         `${SHEET_NAME}!A1`,
    });

    if (!check.data.values) {
      await sheets.spreadsheets.values.update({
        spreadsheetId:     SHEET_ID,
        range:             `${SHEET_NAME}!A1`,
        valueInputOption:  'RAW',
        requestBody: {
          values: [['Submitted At', 'Time', 'Date', 'Units', 'Weight', 'Medication', 'Blood Pressure', 'Other']],
        },
      });
    }

    await sheets.spreadsheets.values.append({
      spreadsheetId:    SHEET_ID,
      range:            `${SHEET_NAME}!A:H`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[
          data.submittedAt   || new Date().toISOString(),
          data.time          || '',
          data.date          || '',
          data.units         || '',
          data.weight        || '',
          data.medication    || '',
          data.bloodPressure || '',
          data.other         || '',
        ]],
      },
    });

    res.json({ status: 'success' });
  } catch (err) {
    console.error('[HealthLog] Sheets error:', err.message);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`HealthLog running → http://localhost:${PORT}`);
});
