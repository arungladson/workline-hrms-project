/**
 * Certifications Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), UI Locking, and Progress.
 */

const STORAGE_KEY_CERT = 'hrms_certifications';
const APPLICABLE_FIELD = 'cert_applicable';
const DETAIL_FIELDS = ['cert_course', 'cert_institute', 'cert_valid_upto', 'cert_year', 'cert_appraisal'];
const ALL_FIELDS = [APPLICABLE_FIELD, ...DETAIL_FIELDS];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initCertifications();
});

function initCertifications() {
  loadFormData();
  
  // Attach listeners
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateCertProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateCertProgress();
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
          if (target === APPLICABLE_FIELD) toggleCertUI(val);
      });
  });

  updateCertProgress();
}

/**
 * Toggles visibility based on applicability
 */
function toggleCertUI(val) {
    const hidden = document.getElementById(APPLICABLE_FIELD);
    const section = document.getElementById('certDetailSection');
    const buttons = document.querySelectorAll(`[data-target="${APPLICABLE_FIELD}"]`);

    if (hidden) hidden.value = val;
    buttons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === val));

    if (section) {
        if (val === 'Yes') {
            section.style.display = 'flex';
        } else {
            section.style.display = 'none';
            clearCertFields();
        }
    }
    updateCertProgress();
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
    showToast('Please complete the certification details.', 'error');
    return;
  }

  const data = {};
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_CERT, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Certifications saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_CERT);
  if (!saved) {
      toggleCertUI('Yes'); // Default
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
    toggleCertUI(hasValue);

    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading certifications data:', e); }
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
    const hasData = (input && input.value) || (icon.id.includes('_clear') && document.getElementById(icon.id.replace('_clear', '')).value);
    icon.style.display = hasData ? 'block' : 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Edit mode enabled for Certifications.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateCertProgress() {
  const hasValue = document.getElementById(APPLICABLE_FIELD).value;
  let pct = 0;
  let label = '';

  if (hasValue === 'No') {
      pct = 0;
      label = 'No certifications declared';
  } else {
      let filledCount = 0;
      DETAIL_FIELDS.forEach(id => {
          const el = document.getElementById(id);
          if (el && el.value && el.value.trim() !== '') filledCount++;
      });
      pct = Math.round((filledCount / DETAIL_FIELDS.length) * 100);
      label = pct === 100 ? 'Certification profile verified ✔' : `Verifying credentials... (${filledCount}/${DETAIL_FIELDS.length})`;
  }
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)'; // Amber Theme
    else fillEl.style.background = 'linear-gradient(90deg, #d97706, #fcd34d)';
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

function clearCertFields() {
    DETAIL_FIELDS.forEach(id => {
        if (id === 'cert_valid_upto') {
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

function skipNextStep() {
    if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
        goToStep(currentStep + 1);
    }
}

/* ============================================================
   MULTI-INSTANCE CUSTOM CALENDAR ENGINE — Certifications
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
    const startYear = currYear - 10; 
    const endYear   = currYear + 30;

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
    if (typeof updateCertProgress === 'function') updateCertProgress();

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

    if (typeof updateCertProgress === 'function') updateCertProgress();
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

    // Correctly restore values on startup
    const certValid = document.getElementById('cert_valid_upto');
    if (certValid && certValid.value) {
      const parts = certValid.value.split('-');
      const date = new Date(+parts[0], +parts[1]-1, +parts[2]);
      if (!isNaN(date.getTime())) {
        const anchor = certValid.closest('.dob-picker-anchor');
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

})();

