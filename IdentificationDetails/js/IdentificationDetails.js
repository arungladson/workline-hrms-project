const STORAGE_KEY_ID = 'hrms_identification_details';
const ID_FIELDS = [
  'id_panNo', 'id_panName', 'id_panFile', 'id_aadharNo', 'id_aadharName', 'id_aadharFile',
  'id_pfNo', 'id_esiNo', 'id_uanNo', 'id_electionCard', 'id_rationCard', 'id_npr', 'id_pran'
];
let isLocked = false;

/**
 * Function to update file badges visually
 */
function updateFileBadge(id, fileName) {
  const badge = document.getElementById(id + '_info');
  const input = document.getElementById(id);
  if (!badge || !input) return;

  if (fileName) {
    badge.textContent = fileName;
    badge.style.display = 'inline-flex';
    input.setAttribute('data-has-file', 'true');
    input.setAttribute('data-file-name', fileName);
    const wrapper = input.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('has-data');
  } else {
    badge.style.display = 'none';
    input.removeAttribute('data-has-file');
    input.removeAttribute('data-file-name');
  }
}

/**
 * Updates the identification progress bar based on filled values.
 */
function updateIDProgress() {
  let filledCount = 0;
  const totalFields = ID_FIELDS.length;

  ID_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.type === 'file') {
      if ((el.files && el.files.length > 0) || el.getAttribute('data-has-file') === 'true') {
        filledCount++;
      }
    } else {
      if (el.value && el.value.trim() !== '') filledCount++;
    }
  });

  const pct = Math.round((filledCount / totalFields) * 100);
  const label = pct === 100 
    ? 'Identification complete ✔' 
    : `Filling documents… (${filledCount}/${totalFields} fields)`;

  setIDProgressUI(pct, label);
}

function setIDProgressUI(pct, label) {
  const pctEl   = document.getElementById('tm-pct');
  const fillEl  = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl)   pctEl.textContent  = pct + '%';
  if (labelEl) labelEl.textContent = label;
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct >= 80 && pct < 100) fillEl.classList.add('almost-done');
    else                         fillEl.classList.remove('almost-done');
  }

  if (typeof hrms !== 'undefined') hrms.updateProgressUI(pct);
}

document.addEventListener('DOMContentLoaded', () => {
  loadFormData();

  ID_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (el.type === 'file') {
        el.addEventListener('change', (e) => {
          if (!isLocked) {
            const fileName = e.target.files[0] ? e.target.files[0].name : '';
            updateFileBadge(id, fileName);
            updateIDProgress();
            if (typeof syncInputWrapperState === 'function') syncInputWrapperState(el);
          }
        });
      } else {
        el.addEventListener('input', () => {
          if (!isLocked) {
            updateIDProgress();
            if (typeof syncInputWrapperState === 'function') syncInputWrapperState(el);
          }
        });
      }
      
      el.addEventListener('blur', () => {
        if (typeof validateField === 'function') validateField(el);
      });
    }
  });

  updateIDProgress();
});

/**
 * State Management: Locking & Editing
 */
function setReadOnlyMode() {
  isLocked = true;
  ID_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    el.disabled = true;
    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.add('readonly-mode');
  });

  const editBtn = document.getElementById('editModeBtn');
  const hint = document.getElementById('mandatoryHint');
  if (editBtn) editBtn.style.display = 'inline-flex';
  if (hint) hint.style.display = 'none';

  document.querySelectorAll('.clear-icon').forEach(icon => icon.style.pointerEvents = 'none');
}

function enableEditMode() {
  isLocked = false;
  ID_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    
    el.disabled = false;
    const wrapper = el.closest('.input-hrms-wrapper');
    if (wrapper) wrapper.classList.remove('readonly-mode');
  });

  const editBtn = document.getElementById('editModeBtn');
  const hint = document.getElementById('mandatoryHint');
  if (editBtn) editBtn.style.display = 'none';
  if (hint) hint.style.display = 'inline-block';

  document.querySelectorAll('.clear-icon').forEach(icon => icon.style.pointerEvents = 'auto');
  
  if (typeof showToast === 'function') {
    showToast('Edit mode enabled. You can now update document details.', 'info');
  }
}

/**
 * Persistence: Load & Save
 */
function loadFormData() {
  const saved = localStorage.getItem(STORAGE_KEY_ID);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    ID_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;

      if (el.type === 'file') {
        const savedFileName = data[id + '_name'];
        if (savedFileName) {
          updateFileBadge(id, savedFileName);
        }
      } else if (data[id] !== undefined) {
        el.value = data[id];
        if (typeof syncInputWrapperState === 'function') syncInputWrapperState(el);
      }
    });
    setReadOnlyMode();
  } catch (e) {
    console.error('Error loading Identification data:', e);
  }
}

function saveNextStep() {
  if (isLocked) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  // Basic mandatory validation before save
  let allValid = true;
  const mandatoryFields = ['id_panNo', 'id_panName', 'id_aadharNo', 'id_aadharName', 'id_uanNo', 'id_panFile', 'id_aadharFile'];
  
  mandatoryFields.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    let hasVal = false;
    if (el.type === 'file') {
      hasVal = (el.files && el.files.length > 0) || el.getAttribute('data-has-file') === 'true';
    } else {
      hasVal = el.value && el.value.trim() !== '';
    }

    if (!hasVal) {
      if (typeof validateField === 'function') validateField(el);
      allValid = false;
    }
  });

  if (!allValid) {
    if (typeof showToast === 'function') showToast('Please fill all mandatory documents and upload files.', 'error');
    return;
  }

  // Save to persistence
  const data = {};
  ID_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    if (el.type === 'file') {
      const fileName = el.files[0] ? el.files[0].name : el.getAttribute('data-file-name');
      if (fileName) data[id + '_name'] = fileName;
    } else {
      data[id] = el.value;
    }
  });

  localStorage.setItem(STORAGE_KEY_ID, JSON.stringify(data));
  setReadOnlyMode();
  
  if (typeof showToast === 'function') {
    showToast('Identification documents saved successfully!', 'success');
  }
  
  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 400);
}

function skipNextStep() {
  if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
    goToStep(currentStep + 1);
  }
}
