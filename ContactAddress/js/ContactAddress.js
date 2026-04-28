/**
 * Contact Address Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), UI Locking, and Progress.
 */

const STORAGE_KEY_ADDR = 'hrms_contact_address';
const MANDATORY_IDS = ['perm_line1', 'perm_city', 'perm_state', 'perm_country', 'perm_pin', 'perm_mobile'];
const CURRENT_ADDR_IDS = ['curr_line1', 'curr_city', 'curr_state', 'curr_country', 'curr_pin'];
const ALL_IDS = [...MANDATORY_IDS, ...CURRENT_ADDR_IDS, 'perm_line2', 'sameAsPerm'];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initContactAddress();
});

function initContactAddress() {
  loadFormData();
  
  // Attach listeners
  ALL_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateContactProgress();
        syncInputWrapperState(e.target);
        if (id.startsWith('perm_') && document.getElementById('sameAsPerm').checked) {
            copySameAddress();
        }
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateContactProgress();
        syncInputWrapperState(e.target);
        if (id === 'sameAsPerm') copySameAddress();
        if (id.startsWith('perm_') && document.getElementById('sameAsPerm').checked) {
            copySameAddress();
        }
      });
    }
  });

  updateContactProgress();
}

/**
 * Copies permanent address to current address
 */
window.copySameAddress = function() {
  if (isLocked) return;
  const same = document.getElementById('sameAsPerm').checked;
  const map = {
    'perm_line1': 'curr_line1',
    'perm_city': 'curr_city',
    'perm_state': 'curr_state',
    'perm_country': 'curr_country',
    'perm_pin': 'curr_pin'
  };

  for (let src in map) {
    const srcEl = document.getElementById(src);
    const destEl = document.getElementById(map[src]);
    if (srcEl && destEl) {
      if (same) {
        destEl.value = srcEl.value;
        destEl.readOnly = true;
        if (destEl.tagName === 'SELECT') destEl.disabled = true;
        // Mark as valid/invalid based on src
        destEl.classList.remove('invalid', 'valid');
        if (srcEl.classList.contains('valid')) destEl.classList.add('valid');
        if (srcEl.classList.contains('invalid')) destEl.classList.add('invalid');
      } else {
        destEl.readOnly = false;
        if (destEl.tagName === 'SELECT') destEl.disabled = false;
        // Optionally clear if user unchecks? Usually better to leave but prompt says "Clear current fields"
        destEl.value = '';
        destEl.classList.remove('invalid', 'valid');
      }
      syncInputWrapperState(destEl);
    }
  }
  
  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  updateContactProgress();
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
    showToast('Please fix the errors in permanent address.', 'error');
    return;
  }

  const data = {};
  ALL_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        if (el.type === 'checkbox') data[id] = el.checked;
        else data[id] = el.value.trim();
    }
  });

  localStorage.setItem(STORAGE_KEY_ADDR, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Address details saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_ADDR);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    ALL_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        if (el.type === 'checkbox') el.checked = data[id];
        else el.value = data[id];
        syncInputWrapperState(el);
      }
    });

    if (data['sameAsPerm']) {
        // Enforce lock on current fields if sameAsPerm was checked
        CURRENT_ADDR_IDS.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                if (el.tagName === 'INPUT') el.readOnly = true;
                if (el.tagName === 'SELECT') el.disabled = true;
            }
        });
    }

    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading address data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  ALL_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT') el.readOnly = true;
    else if (el.tagName === 'SELECT') el.disabled = true;
    else if (el.type === 'checkbox') el.disabled = true;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) {
      wrapper.classList.add('readonly-mode');
      if (el.value) wrapper.classList.add('valid-ui');
    }
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';
  document.querySelectorAll('.err-msg').forEach(m => m.style.display = 'none');
}

function enableEditMode() {
  isLocked = false;
  ALL_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    // Check sameAsPerm for current fields
    const same = document.getElementById('sameAsPerm').checked;
    if (same && CURRENT_ADDR_IDS.includes(id)) {
        // stay locked
    } else {
        if (el.tagName === 'INPUT') el.readOnly = false;
        else if (el.tagName === 'SELECT') el.disabled = false;
        else if (el.type === 'checkbox') el.disabled = false;
    }

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode', 'valid-ui');
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Address Details.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateContactProgress() {
  let filledCount = 0;
  const trackIds = [...MANDATORY_IDS, 'perm_line2'];
  const totalToTrack = trackIds.length;

  trackIds.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value && el.value.trim() !== '') filledCount++;
  });

  const pct = Math.round((filledCount / totalToTrack) * 100);
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #2563eb, #60a5fa)'; // Blue Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Contact address verified ✔' : `Entering location... (${filledCount}/${totalToTrack})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateAllFields() {
  let allValid = true;
  MANDATORY_IDS.forEach(id => {
    if (!validateField(document.getElementById(id))) allValid = false;
  });
  return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  const dataValidate = input.getAttribute('data-validate') || '';
  
  // Mandatory check
  if (MANDATORY_IDS.includes(input.id) && val === '') {
    return showError(input, errEl, 'This field is required.');
  }

  // PIN check
  if (input.id === 'perm_pin' && val !== '' && !/^\d{6}$/.test(val)) {
    return showError(input, errEl, 'PIN must be exactly 6 digits.');
  }

  // Mobile check
  if (input.id === 'perm_mobile' && val !== '' && !/^\d{10}$/.test(val)) {
    return showError(input, errEl, 'Mobile must be exactly 10 digits.');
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
