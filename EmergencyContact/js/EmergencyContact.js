/**
 * Emergency Contact Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_EC = 'hrms_emergency_contact';
const REQUIRED_FIELDS = ['ec_name', 'ec_relationship', 'ec_phone1', 'ec_email', 'ec_address'];
const ALL_FIELDS = [...REQUIRED_FIELDS, 'ec_phone2'];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initEmergencyContact();
});

function initEmergencyContact() {
  loadFormData();
  
  // Attach listeners
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateECProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateECProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('blur', (e) => {
        validateField(e.target);
      });
    }
  });

  // Numeric restriction for phone fields
  ['ec_phone1', 'ec_phone2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('input', function() {
            this.value = this.value.replace(/\D/g, '');
        });
    }
  });

  updateECProgress();
}

/**
 * Validates and locks the module
 */
function saveNextStep() {
  if (isLocked) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  const isValid = validateAllFields();
  if (!isValid) {
    showToast('Please fill all mandatory emergency contact details correctly.', 'error');
    return;
  }

  const data = {};
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_EC, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Emergency contact saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_EC);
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
  } catch (e) { console.error('Error loading emergency contact data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.readOnly = true;
    else if (el.tagName === 'SELECT') el.disabled = true;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode');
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
    
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.readOnly = false;
    else if (el.tagName === 'SELECT') el.disabled = false;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode');
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Emergency Contact.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateECProgress() {
  let filledCount = 0;
  const totalFields = REQUIRED_FIELDS.length;

  REQUIRED_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value && el.value.trim() !== '') {
        // Additional phone check logic for progress if needed
        filledCount++;
    }
  });

  const pct = Math.round((filledCount / totalFields) * 100);
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #ef4444, #f87171)'; // Emergency Red
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Emergency contact verified ✔' : `Setting up lifelines... (${filledCount}/${totalFields})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateAllFields() {
  let allValid = true;
  REQUIRED_FIELDS.forEach(id => {
    if (!validateField(document.getElementById(id))) allValid = false;
  });
  
  // Optional field numeric check
  const phone2 = document.getElementById('ec_phone2');
  if (phone2 && phone2.value.trim() !== '' && !/^\d+$/.test(phone2.value.trim())) {
      showError(phone2, document.getElementById('err_ec_phone2'), 'Must be numeric.');
      allValid = false;
  }
  
  return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  
  // Required check
  if (REQUIRED_FIELDS.includes(input.id) && val === '') {
    return showError(input, errEl, 'This field is required.');
  }

  // Phone 1 check
  if (input.id === 'ec_phone1' && val !== '' && !/^\d{10}$/.test(val)) {
    return showError(input, errEl, 'Phone must be exactly 10 digits.');
  }

  // Name check
  if (input.id === 'ec_name' && val.length > 100) {
    return showError(input, errEl, 'Name cannot exceed 100 chars.');
  }

  input.classList.remove('invalid');
  input.classList.add('valid');
  if (errEl) errEl.style.display = 'none';
  return true;
}

function showError(input, errEl, msg) {
  input.classList.add('invalid');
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
