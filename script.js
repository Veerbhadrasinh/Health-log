/**
 * script.js – Health Tracker Form Logic
 *
 * Reads the Google Apps Script endpoint from .env.local (via a simple
 * build-step-free approach: we read a global __ENV__ object injected
 * by env-loader.js, so no bundler is needed).
 *
 * Data flow:
 *   User fills form → validates → POST to Apps Script → append row in Sheet
 */

// ── Read endpoint from the injected ENV global (set by env-loader.js) ──
const SHEET_ENDPOINT = window.__ENV__?.SHEET_ENDPOINT ?? '';

// ── DOM refs ────────────────────────────────────────────────────────────
const form       = document.getElementById('healthForm');
const submitBtn  = document.getElementById('submitBtn');
const toast      = document.getElementById('toast');
const otherTA    = document.getElementById('other');
const otherCount = document.getElementById('otherCount');
const charWrap   = otherTA?.closest('.field-group')?.querySelector('.char-counter');

// ── Auto-fill today's date ────────────────────────────────────────────
(function setDefaultDate() {
  const dateInput = document.getElementById('autoDate');
  if (!dateInput) return;
  const today = new Date();
  const yyyy  = today.getFullYear();
  const mm    = String(today.getMonth() + 1).padStart(2, '0');
  const dd    = String(today.getDate()).padStart(2, '0');
  dateInput.value = `${yyyy}-${mm}-${dd}`;
})();

// ── Auto-fill current time ────────────────────────────────────────────
(function setDefaultTime() {
  const timeInput = document.getElementById('time');
  if (!timeInput) return;
  const now  = new Date();
  const hh   = String(now.getHours()).padStart(2, '0');
  const min  = String(now.getMinutes()).padStart(2, '0');
  timeInput.value = `${hh}:${min}`;
})();

// ── Character counter for the "Other" textarea ────────────────────────
otherTA?.addEventListener('input', () => {
  const len = otherTA.value.length;
  otherCount.textContent = len;
  if (!charWrap) return;
  charWrap.classList.toggle('warn',  len > 400 && len <= 480);
  charWrap.classList.toggle('limit', len > 480);
});

// ── Sync aria-invalid with CSS :user-invalid state ───────────────────
//    (Best practice from the modern-web-guidance "forms" guide)
function syncAriaInvalid(el) {
  if (!el?.matches) return;
  const invalid = el.matches(':user-invalid');
  if (invalid) {
    el.setAttribute('aria-invalid', 'true');
  } else {
    el.removeAttribute('aria-invalid');
  }
}

document.addEventListener('blur',  (e) => syncAriaInvalid(e.target), true);
document.addEventListener('input',  (e) => {
  if (e.target.hasAttribute('aria-invalid')) syncAriaInvalid(e.target);
});

// ── Toast helper ─────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'success') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className   = `toast ${type}`;
  // Force reflow so animation re-triggers on repeated calls
  void toast.offsetWidth;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
}

// ── Collect form data ────────────────────────────────────────────────
function collectData() {
  const fd = new FormData(form);
  return {
    time:          fd.get('time')          || '',
    date:          fd.get('autoDate')      || '',
    units:         fd.get('units')         || '',
    weight:        fd.get('weight')        || '',
    medication:    fd.get('medication')    || '',
    bloodPressure: fd.get('bloodPressure') || '',
    other:         fd.get('other')         || '',
    submittedAt:   new Date().toISOString(),
  };
}

// ── Custom validation (beyond browser built-ins) ─────────────────────
function extraValidate() {
  const bp    = document.getElementById('bloodPressure');
  const bpVal = bp?.value?.trim();
  if (bpVal && !/^\d{2,3}\/\d{2,3}$/.test(bpVal)) {
    bp.setCustomValidity('Please use the format 120/80');
  } else {
    bp?.setCustomValidity('');
  }
}

// ── Submit handler ───────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  extraValidate();

  // Trigger browser built-in validation UI
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  if (!SHEET_ENDPOINT) {
    showToast('⚠ No endpoint configured. Update .env.local and env-loader.js.', 'error');
    console.warn('[HealthLog] SHEET_ENDPOINT is not set. See .env.local for setup instructions.');
    return;
  }

  // Loading state
  submitBtn.disabled = true;
  submitBtn.classList.add('loading');
  submitBtn.setAttribute('aria-busy', 'true');

  const payload = collectData();

  try {
    const res = await fetch(SHEET_ENDPOINT, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok || json.status === 'error') throw new Error(json.message || 'Server error');

    showToast('✅ Entry saved to Google Sheets!', 'success');
    form.reset();

    // Re-fill defaults after reset
    const dateInput = document.getElementById('autoDate');
    const today = new Date();
    dateInput.value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
    const timeInput = document.getElementById('time');
    const now = new Date();
    timeInput.value = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

    // Reset char counter
    if (otherCount) otherCount.textContent = '0';
    if (charWrap) charWrap.className = 'char-counter';

  } catch (err) {
    console.error('[HealthLog] Submission error:', err);
    showToast('❌ Network error. Please check your connection and try again.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.classList.remove('loading');
    submitBtn.removeAttribute('aria-busy');
  }
});


