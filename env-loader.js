/**
 * env-loader.js
 *
 * Since this is a static HTML project (no build step / bundler),
 * we inject environment variables into a global `window.__ENV__` object.
 *
 * ⚡ HOW TO USE:
 *   1. Copy .env.local.example → .env.local
 *   2. Paste your Google Apps Script Web App URL as the value of SHEET_ENDPOINT
 *   3. Replace the placeholder string below with that URL
 *
 * ⚠  IMPORTANT:
 *   - Never commit real API keys or endpoint URLs to version control.
 *   - This file is intentionally a JS bridge; do NOT put the URL in index.html.
 *   - The .env.local file is in .gitignore to keep your URL private.
 *
 * After updating, just refresh the browser — no build step needed.
 */

window.__ENV__ = {
  /**
   * Paste your Google Apps Script deployment URL here.
   * Example:
   *   SHEET_ENDPOINT: 'https://script.google.com/macros/s/AKfy.../exec'
   *
   * See .env.local for the key to copy.
   */
  SHEET_ENDPOINT: '/submit',
};
