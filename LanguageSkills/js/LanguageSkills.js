/**
 * LanguageSkills Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_LANG = 'hrms_language_skills';
const LANG_FIELDS = ['lang_name', 'lang_proficiency', 'lang_read', 'lang_write', 'lang_speak'];
let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initLanguageSkills();
});

function initLanguageSkills() {
  loadFormData();
  
  // Attach listeners
  ['lang_name', 'lang_proficiency'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', () => {
        validateField(el);
        updateLanguageProgress();
        syncInputWrapperState(el);
      });
    }
  });

  updateLanguageProgress();
}

/**
 * Skill Matrix Toggles (Read, Write, Speak)
 */
window.toggleLanguageSkill = function(type, val) {
  if (isLocked) return;

  const fieldId = 'lang_' + type;
  const hidden = document.getElementById(fieldId);
  
  if (hidden) {
    hidden.value = val;
    hidden.setAttribute('data-selected', 'true');
  }

  // Toggle .active class on buttons
  const group = document.querySelectorAll(`[data-target="${fieldId}"]`);
  group.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-val') === val);
  });

  updateLanguageProgress();

  // Clear error message
  const errEl = document.getElementById(`err_${fieldId}`);
  if (errEl) {
    errEl.textContent = '';
    errEl.style.display = 'none';
    const indicator = hidden.closest('.col-md-4')?.querySelector('.form-label-hrms');
    if (indicator) indicator.style.color = '';
  }
};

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
    showToast('Please select all required language skills.', 'error');
    return;
  }

  const data = { isLocked: true };
  LANG_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value;
  });

  localStorage.setItem(STORAGE_KEY_LANG, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Language skills saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_LANG);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    LANG_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        el.value = data[id];
        syncInputWrapperState(el);
        
        // Restore toggles if hidden field
        if (id.startsWith('lang_') && (id.endsWith('read') || id.endsWith('write') || id.endsWith('speak'))) {
            const skill = id.replace('lang_', '');
            const val = data[id];
            // Manually re-trigger toggle UI logic without re-saving
            const group = document.querySelectorAll(`[data-target="${id}"]`);
            group.forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-val') === val);
            });
        }
      }
    });

    if (data.isLocked) setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading language data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  LANG_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT') el.readOnly = true;
    else if (el.tagName === 'SELECT') el.disabled = true;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode');
    
    // Toggle buttons read-only
    if (id.startsWith('lang_') && (id.endsWith('read') || id.endsWith('write') || id.endsWith('speak'))) {
        const group = document.querySelectorAll(`[data-target="${id}"]`);
        group.forEach(btn => {
            btn.style.pointerEvents = 'none';
            btn.style.opacity = '0.7';
        });
    }
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';
  document.querySelectorAll('.err-msg').forEach(m => m.style.display = 'none');
}

function enableEditMode() {
  isLocked = false;
  LANG_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT') el.readOnly = false;
    else if (el.tagName === 'SELECT') el.disabled = false;

    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode');

    // Toggle buttons unlock
    if (id.startsWith('lang_') && (id.endsWith('read') || id.endsWith('write') || id.endsWith('speak'))) {
        const group = document.querySelectorAll(`[data-target="${id}"]`);
        group.forEach(btn => {
            btn.style.pointerEvents = 'auto';
            btn.style.opacity = '1';
        });
    }
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Language Skills.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateLanguageProgress() {
  let filledCount = 0;
  const totalFields = LANG_FIELDS.length;

  LANG_FIELDS.forEach(id => {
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
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #06b6d4, #22d3ee)'; // Cyan Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Linguistic skills verified ✔' : `Evaluating skills... (${filledCount}/${totalFields})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateAllFields() {
  let allValid = true;
  LANG_FIELDS.forEach(id => {
    if (!validateField(document.getElementById(id))) allValid = false;
  });
  return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  
  if (val === '') {
    if (input.tagName === 'SELECT') {
       const wrapper = input.closest('.input-hrms-wrapper');
       if (wrapper) wrapper.style.borderColor = '#ef4444';
    }
    if (errEl) {
      errEl.textContent = 'This field is required.';
      errEl.style.display = 'block';
    }
    return false;
  } else {
    if (input.tagName === 'SELECT') {
       const wrapper = input.closest('.input-hrms-wrapper');
       if (wrapper) wrapper.style.borderColor = '';
    }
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
