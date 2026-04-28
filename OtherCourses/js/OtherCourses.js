/**
 * Other Courses Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), UI Locking, and Progress.
 */

const STORAGE_KEY_OC = 'other_courses';
const MAIN_FIELD = 'has_other_courses';
const DETAIL_FIELDS = ['qualification', 'institute', 'passing_year', 'course_appraisal'];
const ALL_FIELDS = [MAIN_FIELD, ...DETAIL_FIELDS];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initOtherCourses();
});

function initOtherCourses() {
  loadFormData();
  
  // Attach listeners
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateOtherProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateOtherProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('blur', (e) => {
        validateField(e.target);
      });
    }
  });

  // Toggle listeners
  document.querySelectorAll('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', function() {
          if (isLocked) return;
          const val = this.getAttribute('data-val');
          const target = this.getAttribute('data-target');
          if (target === MAIN_FIELD) toggleOtherCoursesUI(val);
      });
  });

  updateOtherProgress();
}

/**
 * Toggles visibility based on applicability
 */
function toggleOtherCoursesUI(val) {
    const hidden = document.getElementById(MAIN_FIELD);
    const section = document.getElementById('otherCoursesSection');
    const buttons = document.querySelectorAll(`[data-target="${MAIN_FIELD}"]`);

    if (hidden) hidden.value = val;
    buttons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === val));

    if (section) {
        if (val === 'Yes') {
            section.style.display = 'flex';
        } else {
            section.style.display = 'none';
            clearOtherFields();
        }
    }
    updateOtherProgress();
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
    showToast('Please complete the other courses details.', 'error');
    return;
  }

  const data = {};
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_OC, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Other courses saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_OC);
  if (!saved) {
      toggleOtherCoursesUI('Yes'); // Default
      return;
  }

  try {
    const data = JSON.parse(saved);
    ALL_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        el.value = data[id];
        syncInputWrapperState(el);
      }
    });

    const hasValue = data[MAIN_FIELD] || 'Yes';
    toggleOtherCoursesUI(hasValue);

    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading other courses data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.readOnly = true;
    else if (el.tagName === 'SELECT') el.disabled = true;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode', 'field-locked');
  });

  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.style.pointerEvents = 'none';
    btn.style.opacity = '0.7';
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
    if (wrapper) wrapper.classList.remove('readonly-mode', 'field-locked');
  });

  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.style.pointerEvents = 'auto';
    btn.style.opacity = '1';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Other Courses.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateOtherProgress() {
  const hasValue = document.getElementById(MAIN_FIELD).value;
  let pct = 0;
  let label = '';

  if (hasValue === 'No') {
      pct = 0;
      label = 'No other courses declared';
  } else {
      let filledCount = 0;
      DETAIL_FIELDS.forEach(id => {
          const el = document.getElementById(id);
          if (el && el.value && el.value.trim() !== '') filledCount++;
      });
      pct = Math.round((filledCount / DETAIL_FIELDS.length) * 100);
      label = pct === 100 ? 'Course portfolio verified ✔' : `Listing certifications... (${filledCount}/${DETAIL_FIELDS.length})`;
  }
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #0d9488, #2dd4bf)'; // Teal Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) labelEl.textContent = label;

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateStep() {
    const hasValue = document.getElementById(MAIN_FIELD).value;
    if (hasValue === 'No') return true;
    
    let allValid = true;
    DETAIL_FIELDS.forEach(id => {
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

function clearOtherFields() {
    DETAIL_FIELDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (el.tagName === 'SELECT') el.selectedIndex = 0;
            else el.value = '';
            el.classList.remove('valid', 'invalid');
            syncInputWrapperState(el);
            const err = document.getElementById('err_' + id);
            if (err) err.style.display = 'none';
        }
    });

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
        hrms.refreshCustomSelects();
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
