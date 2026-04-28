/**
 * Personal Information Module Logic - Advanced Behavior System
 * Handles Validation, Persistence (localStorage), Read-Only Locking, and Progress.
 */

const STORAGE_KEY_PI = 'hrms_personal_info';
const PI_FIELDS = [
  'pi_title', 'pi_firstName', 'pi_middleName', 'pi_lastName', 
  'pi_dob', 'pi_gender', 'pi_knownAs', 'pi_email', 
  'pi_fatherHusband', 'pi_fatherName', 'pi_motherName', 
  'pi_countryBirth', 'pi_domicileState', 'pi_placeOfBirth', 
  'pi_nationality', 'nationality-others', 'mother-tongue', 'mother-tongue-others',
  'pi_qualification', 'pi_speciallyAbled'
];

document.addEventListener('DOMContentLoaded', () => {
  initPersonalInfo();
});

/**
 * Initializes the module: loads data, sets up listeners, and checks locked state.
 */
function initPersonalInfo() {
  loadFormData();
  
  // Attach validation and progress listeners
  PI_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        validateField(e.target);
        updatePersonalInfoProgress();
        syncInputWrapperState(e.target);
      });
      el.addEventListener('change', () => {
        updatePersonalInfoProgress();
        syncInputWrapperState(el);
      });
    }
  });

  // Initial UI Sync
  updatePersonalInfoProgress();
  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }
}

/**
 * Loads data from localStorage and populates the form.
 * If data exists, it automatically triggers Read-Only mode.
 */
function loadFormData() {
  const savedData = localStorage.getItem(STORAGE_KEY_PI);
  if (!savedData) return;

  try {
    const data = JSON.parse(savedData);
    PI_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) {
        el.value = data[id];
        syncInputWrapperState(el);
      }
    });

    if (data['pi_speciallyAbled']) {
      toggleSpeciallyAbled(data['pi_speciallyAbled'], true);
    }

    setReadOnlyMode();
    
    if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
      setTimeout(hrms.refreshCustomSelects, 50);
    }
  } catch (e) {
    console.error('Error loading Personal Info data:', e);
  }
}

/**
 * Validates the form and saves to localStorage if valid.
 */
function saveNextStep() {
  if (document.getElementById('pi_firstName').readOnly) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  const isValid = validateAllFields();
  if (!isValid) {
    showToast('Please fix the errors before saving.', 'error');
    return;
  }

  const data = {};
  PI_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value;
  });

  localStorage.setItem(STORAGE_KEY_PI, JSON.stringify(data));
  setReadOnlyMode();
  showToast('Data saved successfully!', 'success');

  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Iterates through all fields and validates them.
 */
function validateAllFields() {
  let allValid = true;
  PI_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.dataset.validate) {
      if (!validateField(el)) allValid = false;
    }
  });
  return allValid;
}

/**
 * Individual field validation engine.
 */
function validateField(input) {
  const rules = input.dataset.validate ? input.dataset.validate.split('|') : [];
  const val = input.value.trim();
  const errEl = document.getElementById('err_' + input.id);
  
  let errorMsg = null;

  for (const rule of rules) {
    if (rule === 'required' && val === '') {
      errorMsg = 'This field is required.';
      break;
    }
    if (rule === 'email' && val !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errorMsg = 'Enter a valid email address.';
      break;
    }
    if (rule === 'alpha' && val !== '' && !/^[a-zA-Z\s'-]+$/.test(val)) {
      errorMsg = 'Only letters allowed.';
      break;
    }
  }

  if (errorMsg) {
    input.classList.add('invalid');
    input.classList.remove('valid');
    if (errEl) {
      errEl.textContent = errorMsg;
      errEl.style.display = 'block';
    }
    return false;
  } else {
    input.classList.remove('invalid');
    if (val !== '') input.classList.add('valid');
    if (errEl) {
      errEl.textContent = '';
      errEl.style.display = 'none';
    }
    return true;
  }
}

/**
 * Locks the entire form into Read-Only mode.
 */
function setReadOnlyMode() {
  PI_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.tagName === 'INPUT' && el.type !== 'hidden') {
      el.readOnly = true;
    } else if (el.tagName === 'SELECT') {
      el.disabled = true;
    }
    
    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode', 'field-locked');
  });

  // Handle specialized date triggers
  document.querySelectorAll('.dob-trigger').forEach(trigger => {
    trigger.classList.add('field-locked');
  });

  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.style.pointerEvents = 'none';
    btn.style.opacity = '0.8';
  });

  // Hide all clear icons in locked mode
  document.querySelectorAll('.clear-icon').forEach(icon => {
    icon.style.display = 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';

  document.querySelectorAll('.err-msg').forEach(msg => msg.style.display = 'none');
}

/**
 * Unlocks the form fields to allow editing.
 */
function enableEditMode() {
  PI_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.tagName === 'INPUT' && el.type !== 'hidden') {
      el.readOnly = false;
    } else if (el.tagName === 'SELECT') {
      el.disabled = false;
    }
    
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
    // Check if the field has data
    const input = icon.id === 'dobClearIcon' ? document.getElementById('pi_dob') : (icon.closest('.input-hrms-wrapper') ? icon.closest('.input-hrms-wrapper').querySelector('.form-control-hrms') : null);
    const hasData = input && input.value && input.value.trim() !== '';
    icon.style.display = hasData ? 'block' : 'none';
  });

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';
  
  if (typeof hrms !== 'undefined' && hrms.refreshCustomSelects) {
    hrms.refreshCustomSelects();
  }

  showToast('Edit mode enabled. You can now modify your details.', 'info');
}

/**
 * Updates the progress bar UI based on field completion.
 */
function updatePersonalInfoProgress() {
  let filledCount = 0;
  
  PI_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value && el.value.trim() !== '') {
      filledCount++;
    }
  });

  const totalFields = PI_FIELDS.length;
  const pct = Math.round((filledCount / totalFields) * 100);
  
  const label = pct === 100
    ? 'Personal info complete ✔'
    : `Filling personal info… (${filledCount}/${totalFields} fields filled)`;
    
  const pctEl   = document.getElementById('tm-pct');
  const fillEl  = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl)   pctEl.textContent  = pct + '%';
  if (labelEl) labelEl.textContent = label;
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct >= 80)      fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    else if (pct >= 40) fillEl.style.background = 'linear-gradient(90deg, #6366f1, #818cf8)';
    else                fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
    
    if (pct >= 90 && pct < 100) fillEl.classList.add('almost-done');
    else                        fillEl.classList.remove('almost-done');
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

/**
 * Toggles the 'Specially Abled' state
 */
function toggleSpeciallyAbled(val, skipUpdate = false) {
  const hiddenInput = document.getElementById('pi_speciallyAbled');
  const btnNo  = document.getElementById('btn_sa_no');
  const btnYes = document.getElementById('btn_sa_yes');

  if (!hiddenInput || !btnNo || !btnYes) return;

  hiddenInput.value = val;
  
  if (val === 'Yes') {
    btnYes.classList.add('active');
    btnNo.classList.remove('active');
  } else {
    btnNo.classList.add('active');
    btnYes.classList.remove('active');
  }

  if (!skipUpdate) updatePersonalInfoProgress();
}

/**
 * Helper to sync has-data class on wrappers
 */
function syncInputWrapperState(el) {
  if (!el) return;
  const wrapper = el.closest('.input-hrms-wrapper');
  if (wrapper) {
    if (el.value && el.value.trim() !== '') wrapper.classList.add('has-data');
    else                                    wrapper.classList.remove('has-data');
  }
}

/**
 * Skip validation and go to next
 */
function skipNextStep() {
  if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
    goToStep(currentStep + 1);
  }
}

/* ============================================================
   DOB CUSTOM CALENDAR PICKER ENGINE — Fixed
   ============================================================ */

(function () {
  const MONTHS = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  let dobViewYear  = new Date().getFullYear();
  let dobViewMonth = new Date().getMonth();
  let dobSelected  = null;

  /* ── Open / Close ────────────────────────────────────────── */
  window.toggleDobCalendar = function (e) {
    if (e) e.stopPropagation(); // CRITICAL: prevents document-click from instantly closing
    const trigger = document.getElementById('dobTriggerBox');
    if (trigger && trigger.classList.contains('dob-readonly')) return;
    const anchor = document.getElementById('dobPickerAnchor');
    if (!anchor) return;

    const opening = !anchor.classList.contains('open');
    anchor.classList.toggle('open', opening);

    if (opening) {
      if (dobSelected) {
        dobViewYear  = dobSelected.getFullYear();
        dobViewMonth = dobSelected.getMonth();
      }
      const yGrid = document.getElementById('dobYearGrid');
      const body  = document.getElementById('dobCalBody');
      if (yGrid) yGrid.style.display = 'none';
      if (body)  body.style.display  = '';
      renderDobGrid();
    }
  };

  function closeDobCalendar() {
    const anchor = document.getElementById('dobPickerAnchor');
    if (anchor) anchor.classList.remove('open');
  }

  /* ── Month Navigation ────────────────────────────────────── */
  window.dobNavigate = function (e, dir) {
    if (e) e.stopPropagation(); // prevent bubbling to document
    dobViewMonth += dir;
    if (dobViewMonth > 11) { dobViewMonth = 0;  dobViewYear++; }
    if (dobViewMonth < 0)  { dobViewMonth = 11; dobViewYear--; }
    const yGrid = document.getElementById('dobYearGrid');
    const body  = document.getElementById('dobCalBody');
    if (yGrid) yGrid.style.display = 'none';
    if (body)  body.style.display  = '';
    renderDobGrid();
  };

  /* ── Year quick picker ───────────────────────────────────── */
  window.toggleDobYearView = function (e) {
    if (e) e.stopPropagation();
    const yGrid   = document.getElementById('dobYearGrid');
    const calBody = document.getElementById('dobCalBody');
    if (!yGrid || !calBody) return;

    const showing = yGrid.style.display !== 'none';
    if (showing) {
      yGrid.style.display   = 'none';
      calBody.style.display = '';
      renderDobGrid();
    } else {
      renderDobYearGrid();
      yGrid.style.display   = '';
      calBody.style.display = 'none';
    }
  };

  function renderDobYearGrid() {
    const grid = document.getElementById('dobYearGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const maxYear = new Date().getFullYear();
    for (let y = maxYear; y >= 1940; y--) {
      const item = document.createElement('div');
      item.className = 'dob-year-item' + (y === dobViewYear ? ' selected' : '');
      item.textContent = y;
      item.addEventListener('click', (ev) => {
        ev.stopPropagation();
        dobViewYear = y;
        const yg = document.getElementById('dobYearGrid');
        const cb = document.getElementById('dobCalBody');
        if (yg) yg.style.display = 'none';
        if (cb) cb.style.display = '';
        renderDobGrid();
      });
      grid.appendChild(item);
    }
    const sel = grid.querySelector('.selected');
    if (sel) setTimeout(() => sel.scrollIntoView({ block: 'center' }), 30);
  }

  /* ── Day Grid Renderer ───────────────────────────────────── */
  function renderDobGrid() {
    const label = document.getElementById('dobMonthYearLabel');
    if (label) label.textContent = MONTHS[dobViewMonth] + ' ' + dobViewYear;

    const tbody = document.getElementById('dobCalGrid');
    if (!tbody) return;
    tbody.innerHTML = '';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDay    = new Date(dobViewYear, dobViewMonth, 1).getDay();
    const daysInMonth = new Date(dobViewYear, dobViewMonth + 1, 0).getDate();
    const daysInPrev  = new Date(dobViewYear, dobViewMonth, 0).getDate();

    let dayCount  = 1;
    let nextCount = 1;

    for (let week = 0; week < 6; week++) {
      if (dayCount > daysInMonth) break; // stop once all current-month days placed

      const row = document.createElement('tr');
      row.setAttribute('role', 'row');

      for (let col = 0; col < 7; col++) {
        const pos  = week * 7 + col;
        const td   = document.createElement('td');
        const cell = document.createElement('div');
        cell.className = 'dob-day-cell';

        if (pos < firstDay) {
          const d  = daysInPrev - (firstDay - col - 1);
          const dt = new Date(dobViewYear, dobViewMonth - 1, d);
          cell.textContent = d;
          cell.classList.add('other-month');
          attachDayClick(cell, dt);
        } else if (dayCount <= daysInMonth) {
          const dt = new Date(dobViewYear, dobViewMonth, dayCount);
          cell.textContent = dayCount;
          if (dt.getTime() === today.getTime()) cell.classList.add('today');
          if (dobSelected && dt.getTime() === dobSelected.getTime()) cell.classList.add('selected');
          if (dt > today) cell.classList.add('disabled');
          attachDayClick(cell, dt);
          dayCount++;
        } else {
          const dt = new Date(dobViewYear, dobViewMonth + 1, nextCount);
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
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', date.toDateString());
    cell.setAttribute('tabindex', '-1');
    if (cell.classList.contains('disabled')) return;
    cell.addEventListener('click', (e) => {
      e.stopPropagation();
      selectDobDate(date);
    });
  }

  /* ── Date Selection ──────────────────────────────────────── */
  function selectDobDate(date) {
    dobSelected  = date;
    dobViewYear  = date.getFullYear();
    dobViewMonth = date.getMonth();

    const iso = formatIso(date);
    const hiddenInput = document.getElementById('pi_dob');
    if (hiddenInput) {
      hiddenInput.value = iso;
      hiddenInput.dispatchEvent(new Event('input',  { bubbles: true }));
      hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const display = document.getElementById('pi_dob_display');
    if (display) {
      display.textContent = formatDisplay(date);
      display.classList.add('has-value');
    }

    const triggerBox = document.getElementById('dobTriggerBox');
    if (triggerBox) triggerBox.classList.add('has-data');

    if (hiddenInput && typeof validateField === 'function') validateField(hiddenInput);
    if (typeof updatePersonalInfoProgress === 'function') updatePersonalInfoProgress();

    closeDobCalendar();
  }

  /* ── Clear DOB ───────────────────────────────────────────── */
  window.clearDobDate = function (e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    dobSelected = null;

    const hiddenInput = document.getElementById('pi_dob');
    if (hiddenInput) {
      hiddenInput.value = '';
      hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const display = document.getElementById('pi_dob_display');
    if (display) {
      display.textContent = 'Select date';
      display.classList.remove('has-value');
    }

    const triggerBox = document.getElementById('dobTriggerBox');
    if (triggerBox) triggerBox.classList.remove('has-data');

    if (typeof updatePersonalInfoProgress === 'function') updatePersonalInfoProgress();
  };

  /* ── Load Saved Value ───────────────────────────────────── */
  function loadDobValue() {
    const hiddenInput = document.getElementById('pi_dob');
    if (!hiddenInput || !hiddenInput.value) return;
    const parts = hiddenInput.value.split('-');
    if (parts.length === 3) {
      const d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
      if (!isNaN(d.getTime())) {
        dobSelected  = d;
        dobViewYear  = d.getFullYear();
        dobViewMonth = d.getMonth();
        const display    = document.getElementById('pi_dob_display');
        const triggerBox = document.getElementById('dobTriggerBox');
        if (display)    { display.textContent = formatDisplay(d); display.classList.add('has-value'); }
        if (triggerBox) triggerBox.classList.add('has-data');
      }
    }
  }

  /* ── Helpers ─────────────────────────────────────────────── */
  function formatIso(d) {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  function formatDisplay(d) {
    return d.getDate() + ' ' + MONTHS[d.getMonth()].substring(0, 3) + ' ' + d.getFullYear();
  }

  /* ── Outside click dismissal ─────────────────────────────── */
  document.addEventListener('click', (e) => {
    const anchor = document.getElementById('dobPickerAnchor');
    if (anchor && !anchor.contains(e.target)) closeDobCalendar();
  });

  /* ── DOMContentLoaded: Init + Readonly patch ─────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    // Capture originals AFTER hoisting so function declarations are fully available
    const _origLock = window.setReadOnlyMode;
    window.setReadOnlyMode = function () {
      if (typeof _origLock === 'function') _origLock();
      const trigger = document.getElementById('dobTriggerBox');
      if (trigger) trigger.classList.add('dob-readonly');
      closeDobCalendar();
    };

    const _origEdit = window.enableEditMode;
    window.enableEditMode = function () {
      if (typeof _origEdit === 'function') _origEdit();
      const trigger = document.getElementById('dobTriggerBox');
      if (trigger) trigger.classList.remove('dob-readonly');
    };

    loadDobValue();
    if (!dobSelected) {
      dobViewYear  = new Date().getFullYear() - 25;
      dobViewMonth = new Date().getMonth();
    }
    renderDobGrid();
  });

})();
