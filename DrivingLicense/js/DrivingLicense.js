/**
 * DrivingLicense Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_DL = 'hrms_driving_license';
const DL_FIELDS = ['dl_has', 'dl_number', 'dl_type', 'dl_validity_nat', 'dl_validity_int', 'dl_others', 'dl_issuedDate', 'dl_expiryDate', 'dl_state'];
let isLocked = false;

/* ============================================================
   CUSTOM VALIDATORS
   ============================================================ */
const DL_VALIDATORS = {
  'dl-number': function (val) {
    if (val.trim() === '') return null;
    const cleaned = val.replace(/[\s\-]/g, '').toUpperCase();
    if (!/^[A-Z0-9]{9,20}$/.test(cleaned)) {
      return 'Invalid license number (9–20 alphanumeric chars).';
    }
    if (!/^[A-Z]{2}/.test(cleaned)) {
      return 'Must start with a 2-letter state code (e.g. TN).';
    }
    return null;
  },
  'dl-issued-date': function (val) {
    if (val.trim() === '') return null;
    const issued = new Date(val);
    const today  = new Date(); today.setHours(0, 0, 0, 0);
    if (issued > today) return 'Issued date cannot be in the future.';
    const expiryEl = document.getElementById('dl_expiryDate');
    if (expiryEl && expiryEl.value) {
      const expiry = new Date(expiryEl.value);
      if (issued >= expiry) return 'Issued date must be before the expiry date.';
    }
    return null;
  },
  'dl-expiry-date': function (val) {
    if (val.trim() === '') return null;
    const expiry = new Date(val);
    const today  = new Date(); today.setHours(0, 0, 0, 0);
    if (expiry < today) return 'Driving license has expired.';
    const issuedEl = document.getElementById('dl_issuedDate');
    if (issuedEl && issuedEl.value) {
      const issued = new Date(issuedEl.value);
      if (expiry <= issued) return 'Expiry date must be after the issued date.';
    }
    return null;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  initDrivingLicense();
});

function initDrivingLicense() {
  loadFormData();
  
  // Attach listeners
  DL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateDLProgress();
        syncInputWrapperState(e.target);
        if (id === 'dl_issuedDate' || id === 'dl_expiryDate') syncDLDateClearIcon(id);
      });
      el.addEventListener('change', (e) => {
        validateField(e.target);
        updateDLProgress();
        syncInputWrapperState(e.target);
        if (id === 'dl_issuedDate' || id === 'dl_expiryDate') syncDLDateClearIcon(id);
      });
    }
  });

  // Initial UI sync
  const dlHas = document.getElementById('dl_has').value;
  toggleDL(dlHas, true);
  updateDLProgress();
  syncDLDateClearIcon('dl_issuedDate');
  syncDLDateClearIcon('dl_expiryDate');
}

/**
 * Toggles DL fields visibility and clears data if "No"
 */
function toggleDL(val, keepData = false) {
  if (isLocked) return;

  const hiddenInput = document.getElementById('dl_has');
  const section = document.getElementById('dlFields');
  const buttons = document.querySelectorAll('.toggle-btn[data-target="dl_has"]');
  
  if (!hiddenInput || !section) return;

  hiddenInput.value = val;
  buttons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-val') === val));

  section.style.display = (val === 'Yes') ? 'block' : 'none';

  if (val === 'No' && !keepData) {
    DL_FIELDS.slice(1).forEach(id => {
      if (id === 'dl_issuedDate' || id === 'dl_expiryDate') {
        if (typeof window.clearSelectedDate === 'function') {
          window.clearSelectedDate(null, id);
        }
      } else {
        const el = document.getElementById(id);
        if (el) {
          if (el.tagName === 'SELECT') el.selectedIndex = 0;
          else if (el.type === 'checkbox') el.checked = false;
          else el.value = '';
          el.classList.remove('invalid', 'valid');
          syncInputWrapperState(el);
        }
      }
      const err = document.getElementById('err_' + id);
      if (err) err.style.display = 'none';
      if (id.includes('dl_validity')) {
         const vErr = document.getElementById('err_dl_validity');
         if (vErr) vErr.style.display = 'none';
      }
    });

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      hrms.refreshCustomSelects();
    }
  }
  
  // Dispatch events to trigger global listeners and persistence
  hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
  hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));

  updateDLProgress();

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
    showToast('Please fix the errors before saving.', 'error');
    return;
  }

  const data = {};
  DL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      data[id] = (el.type === 'checkbox') ? el.checked : el.value;
    }
  });

  localStorage.setItem(STORAGE_KEY_DL, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Driving license details saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Restore data and enforce lock
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_DL);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    DL_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        if (el.type === 'checkbox') el.checked = (data[id] === true || data[id] === 'true');
        else el.value = data[id];
        syncInputWrapperState(el);
      }
    });

    const dlHas = data['dl_has'] || 'Yes';
    toggleDL(dlHas, true);
    setReadOnlyMode();

    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) { console.error('Error loading DL data:', e); }
}

function setReadOnlyMode() {
  isLocked = true;
  DL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT' && el.type !== 'checkbox') el.readOnly = true;
    else if (el.tagName === 'SELECT' || el.type === 'checkbox') el.disabled = true;

    const wrapper = el.closest('.input-hrms-wrapper') || el.closest('.checkbox-group-hrms');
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
  DL_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    if (el.tagName === 'INPUT' && el.type !== 'checkbox') el.readOnly = false;
    else if (el.tagName === 'SELECT' || el.type === 'checkbox') el.disabled = false;

    const wrapper = el.closest('.input-hrms-wrapper') || el.closest('.checkbox-group-hrms');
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
  showToast('Edit mode enabled for Driving License.', 'info');
}

/**
 * Progress Tracking Engine
 */
function updateDLProgress() {
  const dlHas = document.getElementById('dl_has').value;
  let pct = 0;
  let label = '';
  let filledCount = 0;
  let totalToTrack = DL_FIELDS.length;

  if (dlHas === 'No') {
    pct = 0; // Action no tracking in the progressbar as per request
    label = 'Driving License not applicable';
  } else {
    const detailFields = ['dl_number', 'dl_type', 'dl_issuedDate', 'dl_expiryDate', 'dl_state'];
    totalToTrack = detailFields.length + 1; // +1 for the validity group
    
    // Check details
    detailFields.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value && el.value.trim() !== '') filledCount++;
    });

    // Check validity group
    const nat = document.getElementById('dl_validity_nat');
    const int = document.getElementById('dl_validity_int');
    if ((nat && nat.checked) || (int && int.checked)) filledCount++;

    pct = Math.round((filledCount / totalToTrack) * 100);
    label = pct === 100 ? 'License details complete ✔' : `Completing details... (${filledCount}/${totalToTrack})`;
  }
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct === 100) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 50) fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
    else fillEl.style.background = 'linear-gradient(90deg, #f43f5e, #fb7185)';
  }
  if (labelEl) labelEl.textContent = label;

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateAllFields() {
  const dlHas = document.getElementById('dl_has').value;
  let allValid = true;

  if (!validateField(document.getElementById('dl_has'))) allValid = false;
  
  if (dlHas === 'Yes') {
    DL_FIELDS.slice(1).forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;

      if (id.includes('dl_validity')) {
         // Validity group validation
         if (id === 'dl_validity_nat') { // Only validate once for the group
            const nat = document.getElementById('dl_validity_nat');
            const int = document.getElementById('dl_validity_int');
            const errEl = document.getElementById('err_dl_validity');
            if ((nat && !nat.checked) && (int && !int.checked)) {
               if (errEl) { errEl.textContent = 'Please select at least one validity option.'; errEl.style.display = 'block'; }
               allValid = false;
            } else {
               if (errEl) errEl.style.display = 'none';
            }
         }
      } else if (id === 'dl_others') {
         // Optional field: only validate if has content (usually for format checks, but here it's plain text)
         if (el.value.trim() !== '') {
            if (!validateField(el)) allValid = false;
         } else {
            el.classList.remove('invalid');
            el.classList.add('valid');
            const err = document.getElementById('err_' + id);
            if (err) err.style.display = 'none';
         }
      } else {
         if (!validateField(el)) allValid = false;
      }
    });
  }
  return allValid;
}

function validateField(input) {
  if (!input) return true;
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  const dataValidate = input.getAttribute('data-validate') || '';
  
  // Mandatory check - skip if optional (like dl_others)
  if (val === '') {
    if (input.id === 'dl_others') {
       input.classList.remove('invalid');
       if (errEl) errEl.style.display = 'none';
       return true;
    }
    input.classList.add('invalid');
    if (errEl) {
      errEl.textContent = 'This field is required.';
      errEl.style.display = 'block';
    }
    return false;
  }

  // Custom regex/logic checks
  if (dataValidate.includes('dl-number')) {
    const err = DL_VALIDATORS['dl-number'](val);
    if (err) return showError(input, errEl, err);
  }
  if (dataValidate.includes('dl-issued-date')) {
    const err = DL_VALIDATORS['dl-issued-date'](val);
    if (err) return showError(input, errEl, err);
  }
  if (dataValidate.includes('dl-expiry-date')) {
    const err = DL_VALIDATORS['dl-expiry-date'](val);
    if (err) return showError(input, errEl, err);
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

function syncDLDateClearIcon(id) {
  const icon = document.getElementById('clear_' + id);
  const input = document.getElementById(id);
  if (icon && input) {
    icon.style.display = (input.value) ? 'block' : 'none';
  }
}

function clearDLDate(id) {
  if (isLocked) return;
  const el = document.getElementById(id);
  if (el) {
    el.value = '';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    updateDLProgress();
  }
}

function skipNextStep() {
    if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
        goToStep(currentStep + 1);
    }
}

/* ============================================================
   MULTI-INSTANCE CUSTOM CALENDAR ENGINE — Driving License Module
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
    if (trigger && trigger.classList.contains('dob-readonly')) return;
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
    if (typeof updateDLProgress === 'function') updateDLProgress();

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

    if (typeof updateDLProgress === 'function') updateDLProgress();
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
      document.querySelectorAll('.dob-trigger').forEach(t => t.classList.add('dob-readonly'));
      document.querySelectorAll('.dob-picker-anchor').forEach(a => a.classList.remove('open'));
    };

    const _origEdit = window.enableEditMode;
    window.enableEditMode = function () {
      if (typeof _origEdit === 'function') _origEdit();
      document.querySelectorAll('.dob-trigger').forEach(t => t.classList.remove('dob-readonly'));
    };

    // Initial value loading
    DL_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value && (id === 'dl_issuedDate' || id === 'dl_expiryDate')) {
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

