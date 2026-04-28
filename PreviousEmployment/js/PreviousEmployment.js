/**
 * Previous Employment Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), UI Locking, and Progress.
 */

const STORAGE_KEY_PREV = 'hrms_previous_employment';
const APPLICABLE_FIELD = 'work_exp_applicable';
const MANDATORY_DETAILS = [
  'emp_from', 'emp_to', 'emp_organization', 'emp_location',
  'emp_last_designation', 'emp_functional_area', 'emp_experience_type',
  'emp_code', 'emp_salary_annum', 'emp_variable_pay',
  'emp_manager_name', 'emp_manager_email', 'emp_manager_mobile', 'emp_appraiser_designation'
];
const ALL_FIELDS = [APPLICABLE_FIELD, ...MANDATORY_DETAILS];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initPreviousEmployment();
});

function initPreviousEmployment() {
  loadFormData();
  
  // Attach listeners
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updatePreviousProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updatePreviousProgress();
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
          if (target === APPLICABLE_FIELD) toggleEmploymentUI(val);
      });
  });

  updatePreviousProgress();
}

/**
 * Toggles visibility based on applicability
 */
function toggleEmploymentUI(val) {
    const hidden = document.getElementById(APPLICABLE_FIELD);
    const section = document.getElementById('employmentDetailSection');
    const buttons = document.querySelectorAll(`[data-target="${APPLICABLE_FIELD}"]`);

    if (hidden) hidden.value = val;
    buttons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === val));

    if (section) {
        if (val === 'Yes') {
            section.style.display = 'block';
        } else {
            section.style.display = 'none';
            clearEmploymentFields();
        }
    }
    updatePreviousProgress();
}

/**
 * Validates and locks the module
 */
function saveEmploymentData() {
  if (isLocked) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  const isValid = validateStep();
  if (!isValid) {
    showToast('Please complete all mandatory employment fields.', 'error');
    return;
  }

  const data = {};
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_PREV, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Employment history saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_PREV);
  if (!saved) {
      toggleEmploymentUI('Yes'); // Default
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

    const hasValue = data[APPLICABLE_FIELD] || 'Yes';
    toggleEmploymentUI(hasValue);

    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading employment data:', e); }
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

  // Handle specialized date triggers
  document.querySelectorAll('.dob-trigger').forEach(trigger => {
    trigger.classList.add('field-locked');
  });

  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.style.pointerEvents = 'none';
    btn.style.opacity = '0.7';
  });

  // Hide all clear icons in locked mode
  document.querySelectorAll('.clear-icon').forEach(icon => {
    icon.style.display = 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  const hint = document.getElementById('mandatoryHint');
  if (editBtn) editBtn.style.display = 'inline-flex';
  if (hint) hint.style.display = 'none';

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

  // Unlock specialized date triggers
  document.querySelectorAll('.dob-trigger').forEach(trigger => {
    trigger.classList.remove('field-locked');
  });

  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.style.pointerEvents = 'auto';
    btn.style.opacity = '1';
  });

  // Show clear icons in edit mode
  document.querySelectorAll('.clear-icon').forEach(icon => {
    // Only show if the field has data
    const input = icon.closest('.input-hrms-wrapper') ? icon.closest('.input-hrms-wrapper').querySelector('.form-control-hrms') : null;
    const hasData = (input && input.value) || (icon.id.includes('clear') && document.getElementById(icon.id.replace('_clear', '')).value);
    icon.style.display = hasData ? 'block' : 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  const hint = document.getElementById('mandatoryHint');
  if (editBtn) editBtn.style.display = 'none';
  if (hint) hint.style.display = 'inline-block';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Employment History.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updatePreviousProgress() {
  const hasValue = document.getElementById(APPLICABLE_FIELD).value;
  let pct = 0;
  let label = '';

  if (hasValue === 'No') {
      pct = 0;
      label = 'No previous experience declared';
  } else {
      let filledCount = 0;
      MANDATORY_DETAILS.forEach(id => {
          const el = document.getElementById(id);
          if (el && el.value && el.value.trim() !== '') filledCount++;
      });
      pct = Math.round((filledCount / MANDATORY_DETAILS.length) * 100);
      label = pct === 100 ? 'Career history verified ✔' : `Verifying tenure... (${filledCount}/${MANDATORY_DETAILS.length})`;
  }
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #0891b2, #22d3ee)'; // Cyan Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) labelEl.textContent = label;

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateStep() {
    const hasValue = document.getElementById(APPLICABLE_FIELD).value;
    if (hasValue === 'No') return true;
    
    let allValid = true;
    MANDATORY_DETAILS.forEach(id => {
        if (!validateField(document.getElementById(id))) allValid = false;
    });
    return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  
  if (MANDATORY_DETAILS.includes(input.id) && val === '') {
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

function clearEmploymentFields() {
    MANDATORY_DETAILS.forEach(id => {
        if (id === 'emp_from' || id === 'emp_to') {
            if (typeof window.clearSelectedDate === 'function') {
                window.clearSelectedDate(null, id);
            }
        } else {
            const el = document.getElementById(id);
            if (el) {
                if (el.tagName === 'SELECT') el.selectedIndex = 0;
                else el.value = '';
                el.classList.remove('valid', 'invalid');
                syncInputWrapperState(el);
            }
        }
        const err = document.getElementById('err_' + id);
        if (err) err.style.display = 'none';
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

function nextStep() {
    // Navigate to next module
    if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
        goToStep(currentStep + 1);
    }
}

/* ============================================================
   MULTI-INSTANCE CUSTOM CALENDAR ENGINE — Previous Employment
   ============================================================ */

(function () {
  const MONTHS = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  // State keyed by anchor ID
  const pickerState = {};

  function getState(anchorId) {
    if (!pickerState[anchorId]) {
      pickerState[anchorId] = {
        viewYear: new Date().getFullYear(),
        viewMonth: new Date().getMonth(),
        selected: null,
        yearMode: false
      };
    }
    return pickerState[anchorId];
  }

  /* ── Open / Close ────────────────────────────────────────── */
  window.toggleCalendar = function (e, anchorId) {
    if (e) e.stopPropagation();
    const anchor = document.getElementById(anchorId);
    const trigger = anchor ? anchor.querySelector('.dob-trigger') : null;
    if (trigger && (trigger.classList.contains('dob-readonly') || trigger.classList.contains('field-locked'))) return;
    if (!anchor) return;

    const opening = !anchor.classList.contains('open');
    
    // Close others
    document.querySelectorAll('.dob-picker-anchor').forEach(a => {
      if (a.id !== anchorId) a.classList.remove('open');
    });

    anchor.classList.toggle('open', opening);

    if (opening) {
      const state = getState(anchorId);
      const hiddenInput = anchor.querySelector('input[type="hidden"]');
      if (hiddenInput && hiddenInput.value) {
        const parts = hiddenInput.value.split('-');
        const d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
        if (!isNaN(d.getTime())) {
          state.viewYear = d.getFullYear();
          state.viewMonth = d.getMonth();
          state.selected = d;
        }
      }
      state.yearMode = false;
      renderGrid(anchorId);
    }
  };

  function closeCalendar(anchorId) {
    const anchor = document.getElementById(anchorId);
    if (anchor) anchor.classList.remove('open');
  }

  /* ── Navigation ──────────────────────────────────────────── */
  window.navigateMonth = function (e, dir, anchorId) {
    if (e) e.stopPropagation();
    const state = getState(anchorId);
    state.viewMonth += dir;
    if (state.viewMonth > 11) { state.viewMonth = 0;  state.viewYear++; }
    if (state.viewMonth < 0)  { state.viewMonth = 11; state.viewYear--; }
    state.yearMode = false;
    renderGrid(anchorId);
  };

  window.toggleYearView = function (e, anchorId) {
    if (e) e.stopPropagation();
    const state = getState(anchorId);
    state.yearMode = !state.yearMode;
    renderGrid(anchorId);
  };

  /* ── Core Rendering ──────────────────────────────────────── */
  function renderGrid(anchorId) {
    const anchor = document.getElementById(anchorId);
    if (!anchor) return;
    const state = getState(anchorId);

    const label   = anchor.querySelector('.dob-cal-month-btn');
    const yGrid   = anchor.querySelector('.dob-year-grid');
    const calBody = anchor.querySelector('.dob-cal-body');
    const tbody   = anchor.querySelector('.cal-grid');

    if (label) label.textContent = `${MONTHS[state.viewMonth]} ${state.viewYear}`;

    if (state.yearMode) {
      yGrid.style.display   = 'grid';
      calBody.style.display = 'none';
      renderYearGrid(anchorId, yGrid);
    } else {
      yGrid.style.display   = 'none';
      calBody.style.display = 'block';
      renderDayGrid(anchorId, tbody);
    }
  }

  function renderYearGrid(anchorId, gridEl) {
    gridEl.innerHTML = '';
    const state = getState(anchorId);
    const currYear = new Date().getFullYear();
    const startYear = currYear - 60; 
    const endYear   = currYear + 5;

    for (let y = endYear; y >= startYear; y--) {
      const item = document.createElement('div');
      item.className = 'dob-year-item' + (y === state.viewYear ? ' selected' : '');
      item.textContent = y;
      item.addEventListener('click', (ev) => {
        ev.stopPropagation();
        state.viewYear = y;
        state.yearMode = false;
        renderGrid(anchorId);
      });
      gridEl.appendChild(item);
    }
    const sel = gridEl.querySelector('.selected');
    if (sel) setTimeout(() => sel.scrollIntoView({ block: 'center' }), 30);
  }

  function renderDayGrid(anchorId, tbody) {
    tbody.innerHTML = '';
    const state = getState(anchorId);
    const today = new Date(); today.setHours(0,0,0,0);

    const firstDay = new Date(state.viewYear, state.viewMonth, 1).getDay();
    const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();
    const daysInPrev  = new Date(state.viewYear, state.viewMonth, 0).getDate();

    let dayCount = 1; eCount = 1;
    for (let w = 0; w < 6; w++) {
      if (dayCount > daysInMonth) break;
      const row = document.createElement('tr');
      for (let d = 0; d < 7; d++) {
        const td = document.createElement('td');
        const cell = document.createElement('div');
        cell.className = 'dob-day-cell';
        const pos = w * 7 + d;

        let date;
        if (pos < firstDay) {
          const day = daysInPrev - (firstDay - d - 1);
          date = new Date(state.viewYear, state.viewMonth - 1, day);
          cell.textContent = day;
          cell.classList.add('other-month');
        } else if (dayCount <= daysInMonth) {
          date = new Date(state.viewYear, state.viewMonth, dayCount);
          cell.textContent = dayCount;
          if (date.getTime() === today.getTime()) cell.classList.add('today');
          if (state.selected && date.getTime() === state.selected.getTime()) cell.classList.add('selected');
          dayCount++;
        } else {
          date = new Date(state.viewYear, state.viewMonth + 1, eCount);
          cell.textContent = eCount++;
          cell.classList.add('other-month');
        }

        cell.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectDate(anchorId, date);
        });
        td.appendChild(cell);
        row.appendChild(td);
      }
      tbody.appendChild(row);
    }
  }

  function selectDate(anchorId, date) {
    const anchor = document.getElementById(anchorId);
    const state  = getState(anchorId);
    state.selected = date;

    const iso = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
    const hidden = anchor.querySelector('input[type="hidden"]');
    const display = anchor.querySelector('.dob-display');
    const triggerBox = anchor.querySelector('.input-hrms-wrapper');

    if (hidden) {
      hidden.value = iso;
      hidden.dispatchEvent(new Event('input', { bubbles: true }));
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (display) {
      display.textContent = `${date.getDate()} ${MONTHS[date.getMonth()].substring(0,3)} ${date.getFullYear()}`;
      display.classList.add('has-value');
    }
    if (triggerBox) {
      triggerBox.classList.add('has-data');
    }

    if (hidden && typeof validateField === 'function') validateField(hidden);
    if (typeof updatePreviousProgress === 'function') updatePreviousProgress();

    closeCalendar(anchorId);
  }

  /* ── Clear Logic ─────────────────────────────────────────── */
  window.clearSelectedDate = function (e, hiddenId) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    const hidden = document.getElementById(hiddenId);
    if (!hidden) return;
    const anchor = hidden.closest('.dob-picker-anchor');
    if (!anchor) return;

    const state = getState(anchor.id);
    state.selected = null;
    hidden.value = '';
    hidden.dispatchEvent(new Event('input', { bubbles: true }));

    const display = anchor.querySelector('.dob-display');
    const triggerBox = anchor.querySelector('.input-hrms-wrapper');
    if (display) {
      display.textContent = 'Select date';
      display.classList.remove('has-value');
    }
    if (triggerBox) {
      triggerBox.classList.remove('has-data');
    }

    if (typeof updatePreviousProgress === 'function') updatePreviousProgress();
  };

  /* ── Init & Outside Click ────────────────────────────────── */
  document.addEventListener('click', (e) => {
    document.querySelectorAll('.dob-picker-anchor').forEach(a => {
      if (!a.contains(e.target)) a.classList.remove('open');
    });
  });

  document.addEventListener('DOMContentLoaded', () => {
    const _origLock = window.setReadOnlyMode;
    window.setReadOnlyMode = function () {
      if (typeof _origLock === 'function') _origLock();
      document.querySelectorAll('.dob-trigger').forEach(t => t.classList.add('dob-readonly', 'field-locked'));
      document.querySelectorAll('.dob-picker-anchor').forEach(a => a.classList.remove('open'));
    };

    const _origEdit = window.enableEditMode;
    window.enableEditMode = function () {
      if (typeof _origEdit === 'function') _origEdit();
      document.querySelectorAll('.dob-trigger').forEach(t => t.classList.remove('dob-readonly', 'field-locked'));
    };

    // Correctly restore values on startup for both pickers
    ['emp_from', 'emp_to'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value) {
        const parts = el.value.split('-');
        const date = new Date(+parts[0], +parts[1]-1, +parts[2]);
        if (!isNaN(date.getTime())) {
          const anchor = el.closest('.dob-picker-anchor');
          const display = anchor ? anchor.querySelector('.dob-display') : null;
          const triggerBox = anchor ? anchor.querySelector('.input-hrms-wrapper') : null;
          if (display) {
            display.textContent = `${date.getDate()} ${MONTHS[date.getMonth()].substring(0,3)} ${date.getFullYear()}`;
            display.classList.add('has-value');
          }
          if (triggerBox) triggerBox.classList.add('has-data');
        }
      }
    });
  });

})();

