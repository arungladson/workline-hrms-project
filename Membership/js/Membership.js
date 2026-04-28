/**
 * Memberships Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_MEM = 'hrms_step_9_membership';
const MAIN_FIELD = 'membership_has';
const DETAIL_FIELDS = [
  'mem_name', 'mem_category', 'mem_number', 'mem_subcategory',
  'mem_status', 'mem_from', 'mem_years', 'mem_months', 'mem_notes'
];
const ALL_FIELDS = [MAIN_FIELD, ...DETAIL_FIELDS];

let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initMembership();
});

function initMembership() {
  loadFormData();
  
  // Attach listeners
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateMembershipProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateMembershipProgress();
        syncInputWrapperState(e.target);
      });
    }
  });

  updateMembershipProgress();
}

/**
 * Toggles visibility of the membership details section
 */
window.toggleMembership = function(val, keepData = false) {
  if (isLocked) return;
  const hidden = document.getElementById(MAIN_FIELD);
  const section = document.getElementById('membersDetailsSection');
  const buttons = document.querySelectorAll(`[data-target="${MAIN_FIELD}"]`);

  if (hidden) hidden.value = val;
  buttons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === val));

  if (section) {
    if (val === 'Yes') {
      section.style.display = 'block';
    } else {
      section.style.display = 'none';
      if (!keepData) clearDetailFields();
    }
  }
  updateMembershipProgress();
}

/**
 * Toggles active/inactive status
 */
window.toggleMemStatus = function(val) {
  if (isLocked) return;
  const hidden = document.getElementById('mem_status');
  const buttons = document.querySelectorAll('[data-target="mem_status"]');

  if (hidden) {
    hidden.value = val;
    validateField(hidden);
  }
  buttons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === val));
  updateMembershipProgress();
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
    showToast('Please fill all mandatory membership fields.', 'error');
    return;
  }

  const data = {};
  ALL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value.trim();
  });

  localStorage.setItem(STORAGE_KEY_MEM, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Membership details saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_MEM);
  if (!saved) {
    toggleMembership('Yes', true); // Default to Yes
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

    // Restore Toggle UIs
    const memHas = data[MAIN_FIELD] || 'Yes';
    toggleMembership(memHas, true);

    const memStatus = data['mem_status'];
    if (memStatus) {
        const btns = document.querySelectorAll('[data-target="mem_status"]');
        btns.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === memStatus));
    }

    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading membership data:', e); }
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
    btn.classList.add('disabled');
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
    btn.classList.remove('disabled');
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
  showToast('Edit mode enabled for Memberships.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateMembershipProgress() {
  const memHas = document.getElementById(MAIN_FIELD).value;
  let pct = 0;
  let label = '';

  if (memHas === 'No') {
    pct = 0;
    label = 'No professional memberships declared';
  } else {
    let filledCount = 0;
    const fieldsToTrack = ALL_FIELDS; // Both Has and Details
    fieldsToTrack.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value && el.value.trim() !== '') filledCount++;
    });
    pct = Math.round((filledCount / fieldsToTrack.length) * 100);
    label = pct === 100 ? 'Membership records complete ✔' : `Recording memberships... (${filledCount}/${fieldsToTrack.length})`;
  }
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #7c3aed, #a78bfa)'; // Violet Theme
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  if (labelEl) labelEl.textContent = label;

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateStep() {
  let allValid = true;
  if (!validateField(document.getElementById(MAIN_FIELD))) allValid = false;

  const memHas = document.getElementById(MAIN_FIELD).value;
  if (memHas === 'Yes') {
    DETAIL_FIELDS.forEach(id => {
      if (!validateField(document.getElementById(id))) allValid = false;
    });
  }
  return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  const isRequired = input.getAttribute('data-validate') === 'required';
  
  if (isRequired && val === '') {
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

function clearDetailFields() {
  DETAIL_FIELDS.forEach(id => {
    if (id === 'mem_from') {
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
   MULTI-INSTANCE CUSTOM CALENDAR ENGINE — Membership Module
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
    const startYear = currYear - 50; 
    const endYear   = currYear + 50;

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
    if (typeof updateMembershipProgress === 'function') updateMembershipProgress();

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

    if (typeof updateMembershipProgress === 'function') updateMembershipProgress();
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
    const memFrom = document.getElementById('mem_from');
    if (memFrom && memFrom.value) {
      const parts = memFrom.value.split('-');
      const date = new Date(+parts[0], +parts[1]-1, +parts[2]);
      if (!isNaN(date.getTime())) {
        const anchor = memFrom.closest('.dob-picker-anchor');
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

