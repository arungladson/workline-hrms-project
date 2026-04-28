/**
 * Medical Data Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (sessionStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_MED = 'hrms_medical_data';
const MED_FIELDS = ['med_bloodGroup', 'med_height', 'med_weight', 'med_eyeRight', 'med_eyeLeft', 'med_surgery', 'med_hospitalization'];
let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initMedicalData();
});

function initMedicalData() {
  loadMedicalData();
  
  // Attach listeners
  MED_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateMedicalProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateMedicalProgress();
        syncInputWrapperState(e.target);
      });
    }
  });

  updateMedicalProgress();
}

/**
 * Validates and locks the module
 */
function saveNextStep() {
  if (isLocked) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  const isValid = validateMedicalStep();
  if (!isValid) {
    showToast('Please fill all mandatory medical fields.', 'error');
    const firstErr = document.querySelector('.invalid');
    if (firstErr) scrollToFirstError(firstErr);
    return;
  }

  saveMedicalData();
  lockMedicalFields();
  showToast('Medical data saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Saves data to sessionStorage
 */
function saveMedicalData() {
  const data = {};
  MED_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });
  sessionStorage.setItem(STORAGE_KEY_MED, JSON.stringify(data));
}

/**
 * Loads data from sessionStorage
 */
function loadMedicalData() {
  const saved = sessionStorage.getItem(STORAGE_KEY_MED);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    MED_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        el.value = data[id];
        syncInputWrapperState(el);
      }
    });

    lockMedicalFields();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading medical data:', e); }
}

function lockMedicalFields() {
  isLocked = true;
  MED_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.tagName === 'INPUT') {
      el.readOnly = true;
    } else if (el.tagName === 'SELECT') {
      el.disabled = true;
      // Lock the custom visual dropdown overlay too
      const dropWrap = el.closest('.custom-dropdown-wrap');
      if (dropWrap) {
        dropWrap.style.pointerEvents = 'none';
        dropWrap.style.opacity = '0.75';
      }
    }

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode', 'has-data');
  });

  // Lock clear icons so they can't be used while locked
  document.querySelectorAll('.card-section .clear-icon').forEach(icon => {
    icon.style.pointerEvents = 'none';
    icon.style.opacity = '0';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';
  document.querySelectorAll('.err-msg').forEach(m => m.style.display = 'none');
}

function enableEditMode() {
  isLocked = false;
  MED_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.tagName === 'INPUT') {
      el.readOnly = false;
    } else if (el.tagName === 'SELECT') {
      el.disabled = false;
      // Restore the custom visual dropdown overlay
      const dropWrap = el.closest('.custom-dropdown-wrap');
      if (dropWrap) {
        dropWrap.style.pointerEvents = 'auto';
        dropWrap.style.opacity = '1';
      }
    }

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode');
  });

  // Restore clear icons
  document.querySelectorAll('.card-section .clear-icon').forEach(icon => {
    icon.style.pointerEvents = '';
    icon.style.opacity = '';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  // Re-render the custom dropdown engine so click events are fully re-bound
  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    setTimeout(hrms.refreshCustomSelects, 30);
  }

  showToast('Medical form unlocked for editing.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateMedicalProgress() {
  let filledCount = 0;
  const totalFields = MED_FIELDS.length;

  MED_FIELDS.forEach(id => {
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
    // Dynamic Scale
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #ef4444, #f87171)'; // Red Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Medical info complete ✔' : `Completing records... (${filledCount}/${totalFields})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateMedicalStep() {
  let allValid = true;
  MED_FIELDS.forEach(id => {
    if (!validateField(document.getElementById(id))) allValid = false;
  });
  return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  
  if (val === '') {
    input.classList.add('invalid');
    if (errEl) {
      errEl.textContent = 'This field is required.';
      errEl.style.display = 'block';
    }
    return false;
  } else {
    input.classList.remove('invalid');
    input.classList.add('valid');
    if (errEl) errEl.style.display = 'none';
    return true;
  }
}

function syncInputWrapperState(el) {
  if (!el) return;
  const wrapper = el.closest('.input-hrms-wrapper');
  if (wrapper) {
    if (el.value && el.value.trim() !== '') wrapper.classList.add('has-data');
    else wrapper.classList.remove('has-data');
  }
}

function scrollToFirstError(el) {
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function skipNextStep() {
    if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
        goToStep(currentStep + 1);
    }
}
