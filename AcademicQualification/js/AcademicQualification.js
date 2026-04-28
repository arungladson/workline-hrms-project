/**
 * Academic Qualification Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_AQ = 'academic_qualification';
const AQ_FIELDS = [
  'aq_qualification', 'aq_specialization', 'aq_passingYear',
  'aq_university', 'aq_institute', 'aq_location',
  'aq_medium', 'aq_courseType', 'aq_appraisal', 'aq_rollNo'
];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initAcademicQualification();
});

function initAcademicQualification() {
  populateYears();
  loadFormData();

  // Attach listeners
  AQ_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateAcademicProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateAcademicProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('blur', (e) => {
        validateField(e.target);
      });
    }
  });

  updateAcademicProgress();

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
}

/**
 * Dynamically populate Year of Passing options
 */
function populateYears() {
  const yearSelect = document.getElementById('aq_passingYear');
  if (!yearSelect) return;

  // Clear existing options except first
  while (yearSelect.options.length > 1) {
    yearSelect.remove(1);
  }

  [2023, 2024, 2025, 2026].forEach(year => {
    const opt = document.createElement('option');
    opt.value = year;
    opt.textContent = year;
    opt.setAttribute('data-icon', 'fa-solid fa-calendar-days');
    yearSelect.appendChild(opt);
  });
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
    showToast('Please fill all mandatory academic fields.', 'error');
    return;
  }

  const data = {};
  AQ_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_AQ, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Academic qualifications saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_AQ);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    AQ_FIELDS.forEach(id => {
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
  } catch (e) { console.error('Error loading academic data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  AQ_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.readOnly = true;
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
  AQ_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.readOnly = false;
    else if (el.tagName === 'SELECT') el.disabled = false;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode', 'field-locked');
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Academic Qualifications.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateAcademicProgress() {
  let filledCount = 0;
  const totalFields = AQ_FIELDS.length;

  AQ_FIELDS.forEach(id => {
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
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #2563eb, #60a5fa)'; // Blue Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Academic profile verified ✔' : `Evaluating credentials... (${filledCount}/${totalFields})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateAllFields() {
  let allValid = true;
  AQ_FIELDS.forEach(id => {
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

function skipNextStep() {
  if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
    goToStep(currentStep + 1);
  }
}
