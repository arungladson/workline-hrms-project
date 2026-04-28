/**
 * Marital Status Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_MS = 'hrms_marital_status';
const MS_FIELDS = ['ms_status', 'ms_marriageDate'];

document.addEventListener('DOMContentLoaded', () => {
  initMaritalStatus();
});

function initMaritalStatus() {
  loadFormData();
  
  // Attach listeners
  MS_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updateMaritalProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', (e) => {
        if (e.target.id === 'ms_status') toggleSpouse();
        updateMaritalProgress();
        syncInputWrapperState(e.target);
      });
    }
  });

  // Initial Logic
  toggleSpouse();
  updateMaritalProgress();
}

/**
 * Toggles the conditional marriage date field
 */
function toggleSpouse() {
  const statusEl = document.getElementById('ms_status');
  const marriageDateBox = document.getElementById('marriageDateBox');
  if (!statusEl || !marriageDateBox) return;

  const status = statusEl.value;
  const isMarried = (status === 'Married');

  marriageDateBox.style.display = isMarried ? 'block' : 'none';

  if (!isMarried) {
    if (typeof window.clearSelectedDate === 'function') {
      window.clearSelectedDate(null, 'ms_marriageDate');
    } else {
      const dateInput = document.getElementById('ms_marriageDate');
      if (dateInput) {
        dateInput.value = '';
        dateInput.classList.remove('invalid', 'valid');
      }
    }
    const err = document.getElementById('err_ms_marriageDate');
    if (err) err.style.display = 'none';
  }
}

/**
 * Saves data and locks the form
 */
function saveNextStep() {
  const statusEl = document.getElementById('ms_status');
  if (statusEl.disabled) { // Already locked
     if (typeof nextStep === 'function') nextStep();
     return;
  }

  if (!validateAllFields()) {
    showToast('Please fill all mandatory fields.', 'error');
    return;
  }

  const data = {};
  MS_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value;
  });

  localStorage.setItem(STORAGE_KEY_MS, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Data saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Loads and locks if data exists
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_MS);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    MS_FIELDS.forEach(id => {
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
  } catch (e) { console.error(e); }
}

function setReadOnlyMode() {
  MS_FIELDS.forEach(id => {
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

  // Hide all clear icons in locked mode
  document.querySelectorAll('.clear-icon').forEach(icon => {
    icon.style.display = 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';
  document.querySelectorAll('.err-msg').forEach(m => m.style.display = 'none');
}

function enableEditMode() {
  MS_FIELDS.forEach(id => {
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

  // Show clear icons in edit mode
  document.querySelectorAll('.clear-icon').forEach(icon => {
    // Check if the field has data
    const input = icon.id === 'marriageDateClearIcon' ? document.getElementById('ms_marriageDate') : (icon.closest('.input-hrms-wrapper') ? icon.closest('.input-hrms-wrapper').querySelector('.form-control-hrms') : null);
    const hasData = input && input.value && input.value.trim() !== '';
    icon.style.display = hasData ? 'block' : 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';

  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
  showToast('Form unlocked for editing.', 'info');
}

/**
 * Advanced Progress Tracking
 * Tracks all fields on the page with dynamic colors.
 */
function updateMaritalProgress() {
  let filledCount = 0;
  const status = document.getElementById('ms_status').value;
  
  // Only track marriage date if current status is Married
  const fieldsToTrack = ['ms_status'];
  if (status === 'Married') fieldsToTrack.push('ms_marriageDate');

  fieldsToTrack.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value && el.value.trim() !== '') filledCount++;
  });

  const pct = Math.round((filledCount / fieldsToTrack.length) * 100);
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) {
    fillEl.style.width = pct + '%';
    // Dynamic Colors
    if (pct >= 80) fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 40) fillEl.style.background = 'linear-gradient(90deg, #f43f5e, #fb7185)'; // Rose/Pink for Marital
    else fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  }
  
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Status Complete ✔' : `Filling Status... (${filledCount}/${fieldsToTrack.length})`;
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function validateAllFields() {
  let allValid = true;
  const status = document.getElementById('ms_status').value;
  
  if (!validateField(document.getElementById('ms_status'))) allValid = false;
  if (status === 'Married') {
     if (!validateField(document.getElementById('ms_marriageDate'))) allValid = false;
  }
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

/* ============================================================
   MARRIAGE DATE CUSTOM CALENDAR PICKER ENGINE
   ============================================================ */

(function () {
  const MONTHS = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  let mdViewYear  = new Date().getFullYear();
  let mdViewMonth = new Date().getMonth();
  let mdSelected  = null;

  /* ── Open / Close ────────────────────────────────────────── */
  window.toggleCalendar = function (e, anchorId) {
    if (e) e.stopPropagation();
    const trigger = e.currentTarget;
    if (trigger && trigger.classList.contains('dob-readonly')) return;
    const anchor = document.getElementById(anchorId);
    if (!anchor) return;

    const opening = !anchor.classList.contains('open');
    anchor.classList.toggle('open', opening);

    if (opening) {
      if (mdSelected) {
        mdViewYear  = mdSelected.getFullYear();
        mdViewMonth = mdSelected.getMonth();
      }
      const yGrid = document.getElementById('mdYearGrid');
      const body  = document.getElementById('mdCalBody');
      if (yGrid) yGrid.style.display = 'none';
      if (body)  body.style.display  = '';
      renderMarriageGrid();
    }
  };

  function closeCalendar(anchorId) {
    const anchor = document.getElementById(anchorId || 'marriageDatePickerAnchor');
    if (anchor) anchor.classList.remove('open');
  }

  /* ── Month Navigation ────────────────────────────────────── */
  window.dobNavigate = function (e, dir) {
    if (e) e.stopPropagation();
    mdViewMonth += dir;
    if (mdViewMonth > 11) { mdViewMonth = 0;  mdViewYear++; }
    if (mdViewMonth < 0)  { mdViewMonth = 11; mdViewYear--; }
    const yGrid = document.getElementById('mdYearGrid');
    const body  = document.getElementById('mdCalBody');
    if (yGrid) yGrid.style.display = 'none';
    if (body)  body.style.display  = '';
    renderMarriageGrid();
  };

  /* ── Year quick picker ───────────────────────────────────── */
  window.toggleDobYearView = function (e) {
    if (e) e.stopPropagation();
    const yGrid   = document.getElementById('mdYearGrid');
    const calBody = document.getElementById('mdCalBody');
    if (!yGrid || !calBody) return;

    if (yGrid.style.display === 'none') {
      renderYearGrid();
      yGrid.style.display   = '';
      calBody.style.display = 'none';
    } else {
      yGrid.style.display   = 'none';
      calBody.style.display = '';
      renderMarriageGrid();
    }
  };

  function renderYearGrid() {
    const grid = document.getElementById('mdYearGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const maxYear = new Date().getFullYear();
    for (let y = maxYear; y >= 1940; y--) {
      const item = document.createElement('div');
      item.className = 'dob-year-item' + (y === mdViewYear ? ' selected' : '');
      item.textContent = y;
      item.addEventListener('click', (ev) => {
        ev.stopPropagation();
        mdViewYear = y;
        document.getElementById('mdYearGrid').style.display  = 'none';
        document.getElementById('mdCalBody').style.display   = '';
        renderMarriageGrid();
      });
      grid.appendChild(item);
    }
    const sel = grid.querySelector('.selected');
    if (sel) setTimeout(() => sel.scrollIntoView({ block: 'center' }), 30);
  }

  /* ── Day Grid Renderer ───────────────────────────────────── */
  function renderMarriageGrid() {
    const label = document.getElementById('mdMonthYearLabel');
    if (label) label.textContent = MONTHS[mdViewMonth] + ' ' + mdViewYear;

    const tbody = document.getElementById('mdCalGrid');
    if (!tbody) return;
    tbody.innerHTML = '';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDay    = new Date(mdViewYear, mdViewMonth, 1).getDay();
    const daysInMonth = new Date(mdViewYear, mdViewMonth + 1, 0).getDate();
    const daysInPrev  = new Date(mdViewYear, mdViewMonth, 0).getDate();

    let dayCount  = 1;
    let nextCount = 1;

    for (let week = 0; week < 6; week++) {
      if (dayCount > daysInMonth) break;
      const row = document.createElement('tr');
      for (let col = 0; col < 7; col++) {
        const pos  = week * 7 + col;
        const td   = document.createElement('td');
        const cell = document.createElement('div');
        cell.className = 'dob-day-cell';

        if (pos < firstDay) {
          const d  = daysInPrev - (firstDay - col - 1);
          const dt = new Date(mdViewYear, mdViewMonth - 1, d);
          cell.textContent = d;
          cell.classList.add('other-month');
          attachDayClick(cell, dt);
        } else if (dayCount <= daysInMonth) {
          const dt = new Date(mdViewYear, mdViewMonth, dayCount);
          cell.textContent = dayCount;
          if (dt.getTime() === today.getTime()) cell.classList.add('today');
          if (mdSelected && dt.getTime() === mdSelected.getTime()) cell.classList.add('selected');
          if (dt > today) cell.classList.add('disabled');
          attachDayClick(cell, dt);
          dayCount++;
        } else {
          const dt = new Date(mdViewYear, mdViewMonth + 1, nextCount);
          cell.textContent = nextCount++;
          cell.classList.add('other-month');
          attachDayClick(cell, dt);
        }
        td.appendChild(cell);
        row.appendChild(td);
      }
      tbody.appendChild(row);
    }
  }

  function attachDayClick(cell, date) {
    if (cell.classList.contains('disabled')) return;
    cell.addEventListener('click', (e) => {
      e.stopPropagation();
      selectMarriageDate(date);
    });
  }

  /* ── Date Selection ──────────────────────────────────────── */
  function selectMarriageDate(date) {
    mdSelected  = date;
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const hiddenInput = document.getElementById('ms_marriageDate');
    if (hiddenInput) {
      hiddenInput.value = iso;
      hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
      hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const display = document.getElementById('ms_marriageDate_display');
    if (display) {
      display.textContent = date.getDate() + ' ' + MONTHS[date.getMonth()].substring(0, 3) + ' ' + date.getFullYear();
      display.classList.add('has-value');
    }

    const triggerBox = document.getElementById('marriageDateTriggerBox');
    if (triggerBox) triggerBox.classList.add('has-data');

    if (hiddenInput && typeof validateField === 'function') validateField(hiddenInput);
    if (typeof updateMaritalProgress === 'function') updateMaritalProgress();

    closeCalendar();
  }

  /* ── Clear Date ───────────────────────────────────────────── */
  window.clearSelectedDate = function (e, fieldId) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    mdSelected = null;

    const id = fieldId || 'ms_marriageDate';
    const hiddenInput = document.getElementById(id);
    if (hiddenInput) {
      hiddenInput.value = '';
      hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const display = document.getElementById(id + '_display');
    if (display) {
      display.textContent = 'Select date';
      display.classList.remove('has-value');
    }

    // Trigger box detection
    const triggerBox = document.querySelector(`.dob-trigger:has(#${id}_display)`) || document.getElementById('marriageDateTriggerBox');
    if (triggerBox) triggerBox.classList.remove('has-data');

    if (typeof updateMaritalProgress === 'function') updateMaritalProgress();
  };

  /* ── Init Saved Value ────────────────────────────────────── */
  function loadSavedValue() {
    const hiddenInput = document.getElementById('ms_marriageDate');
    if (!hiddenInput || !hiddenInput.value) return;
    const parts = hiddenInput.value.split('-');
    if (parts.length === 3) {
      const d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
      if (!isNaN(d.getTime())) {
        mdSelected = d;
        mdViewYear = d.getFullYear();
        mdViewMonth = d.getMonth();
        const display = document.getElementById('ms_marriageDate_display');
        const triggerBox = document.getElementById('marriageDateTriggerBox');
        if (display) {
          display.textContent = d.getDate() + ' ' + MONTHS[d.getMonth()].substring(0, 3) + ' ' + d.getFullYear();
          display.classList.add('has-value');
        }
        if (triggerBox) triggerBox.classList.add('has-data');
      }
    }
  }

  /* ── Outside click dismissal ─────────────────────────────── */
  document.addEventListener('click', (e) => {
    const anchor = document.getElementById('marriageDatePickerAnchor');
    if (anchor && !anchor.contains(e.target)) closeCalendar();
  });

  /* ── DOM Init + Mode Patch ─────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    const _origLock = window.setReadOnlyMode;
    window.setReadOnlyMode = function () {
      if (typeof _origLock === 'function') _origLock();
      const trigger = document.getElementById('marriageDateTriggerBox');
      if (trigger) trigger.classList.add('dob-readonly');
      closeCalendar();
    };

    const _origEdit = window.enableEditMode;
    window.enableEditMode = function () {
      if (typeof _origEdit === 'function') _origEdit();
      const trigger = document.getElementById('marriageDateTriggerBox');
      if (trigger) trigger.classList.remove('dob-readonly');
    };

    loadSavedValue();
    renderMarriageGrid();
  });

})();

