/**
 * Bank Information Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), UI Locking, and Progress.
 */

const STORAGE_KEY_BANK = 'hrms_bank_info';
const MANDATORY_FIELDS = [
  'bank_accNo', 'bank_accNoConfirm', 'bank_ifsc', 'bank_name',
  'bank_type', 'bank_holderName', 'effective_month', 'effective_year', 'payment_mode'
];
const OTHER_FIELDS = ['bank_branch'];
const ALL_FIELDS = [...MANDATORY_FIELDS, ...OTHER_FIELDS];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initBankInfo();
});

function initBankInfo() {
  populateYears();
  loadFormData();
  
  // Attach listeners
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateBankProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateBankProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('blur', (e) => {
        validateField(e.target);
      });
    }
  });

  updateBankProgress();
}

/**
 * Dynamically populate Effective Year options
 */
function populateYears() {
    const yearSelect = document.getElementById('effective_year');
    if (!yearSelect) return;
    
    const currentYear = new Date().getFullYear();
    for (let i = currentYear; i <= currentYear + 10; i++) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = i;
        opt.setAttribute('data-icon', 'fa-solid fa-calendar-check');
        yearSelect.appendChild(opt);
    }
    // Refresh visual dropdown if hrms exists
    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
        hrms.refreshCustomSelects();
    }
}

/**
 * Validates and locks the module
 */
function saveNextStep() {
  if (isLocked) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  const isValid = validateStep();
  if (!isValid) {
    showToast('Please verify all banking details correctly.', 'error');
    return;
  }

  const data = {};
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_BANK, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Banking information saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_BANK);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    ALL_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        el.value = data[id];
        syncInputWrapperState(el);
      }
    });

    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading banking data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT') el.readOnly = true;
    else if (el.tagName === 'SELECT') el.disabled = true;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode', 'field-locked');
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';
  document.querySelectorAll('.err-msg').forEach(m => m.style.display = 'none');
}

function enableEditMode() {
  isLocked = false;
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT') el.readOnly = false;
    else if (el.tagName === 'SELECT') el.disabled = false;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode', 'field-locked');
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Banking Info.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateBankProgress() {
  let filledCount = 0;
  const totalFields = MANDATORY_FIELDS.length;

  MANDATORY_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value && el.value.trim() !== '') filledCount++;
  });

  const pct = Math.round((filledCount / totalFields) * 100);
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #059669, #10b981)'; // Green Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Banking verified ✔' : `Verifying account... (${filledCount}/${totalFields})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateStep() {
    let allValid = true;
    MANDATORY_FIELDS.forEach(id => {
        if (!validateField(document.getElementById(id))) allValid = false;
    });
    return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  
  // Required check
  if (MANDATORY_FIELDS.includes(input.id) && val === '') {
    return showError(input, errEl, 'This field is required.');
  }

  // Account pairing check
  if (input.id === 'bank_accNoConfirm') {
      const original = document.getElementById('bank_accNo').value.trim();
      if (val !== original) return showError(input, errEl, 'Account numbers do not match.');
  }

  // IFSC check
  if (input.id === 'bank_ifsc' && val !== '' && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(val)) {
      return showError(input, errEl, 'Invalid IFSC format.');
  }

  input.classList.remove('invalid');
  input.classList.add('valid');
  if (errEl) errEl.style.display = 'none';
  return true;
}

function showError(input, errEl, msg) {
  input.classList.add('invalid');
  input.classList.remove('valid');
  if (errEl) {
    errEl.textContent = msg;
    errEl.style.display = 'block';
  }
  return false;
}

function syncInputWrapperState(el) {
  if (!el) return;
  const wrapper = el.closest('.input-hrms-wrapper');
  if (wrapper) {
    if (el.value && el.value.trim() !== '') wrapper.classList.add('has-data');
    else wrapper.classList.remove('has-data');
  }
}

function skipNextStep() {
    if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
        goToStep(currentStep + 1);
    }
}
