/* ============================================================
   HRMS – Employee Management System
   common.js  |  Logic, Validation, Navigation, Storage
   ============================================================ */

/**
 * Universal HRMS Global Object
 * Handles common functionality across all 21 modules.
 */
window.hrms = {
  /**
   * Initializes local field-level progress tracking (StateStepCountBar).
   * @param {string[]} fieldIds - Array of input/select element IDs to track.
   */
  initFieldProgress: function(fieldIds) {
    const update = () => {
      let filledCount = 0;
      fieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim() !== '') {
          filledCount++;
        }
      });
      const pct = Math.round((filledCount / fieldIds.length) * 100);
      this.updateProgressUI(pct);
    };

    // Attach listeners
    fieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', update);
        el.addEventListener('change', update);
      }
    });

    // Handle button-driven updates (custom toggles)
    document.addEventListener('click', (e) => {
      if (e.target.dataset && e.target.dataset.target) {
        setTimeout(update, 50);
      }
    });

    // Initial run
    update();
  },

  /**
   * Manually updates the Progress Card UI and persists state.
   * @param {number} pct - completion percentage (0-100).
   */
  updateProgressUI: function(pct) {
    const pctEl = document.getElementById('tm-pct');
    const fillEl = document.getElementById('tm-fill');
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
      if (pct >= 75 && pct < 100) fillEl.classList.add('almost-done');
      else fillEl.classList.remove('almost-done');
    }

    // Persist local progress for global aggregation
    const moduleName = window.location.pathname.split('/').pop().replace('.html', '') || 'Dashboard';
    const progressMap = JSON.parse(sessionStorage.getItem('hrms_module_progress') || '{}');
    progressMap[moduleName] = pct;
    sessionStorage.setItem('hrms_module_progress', JSON.stringify(progressMap));

    // Update global completion ring
    this.calculateGlobalProgress();
  },

  /**
   * Aggregates completion across all 21 modules and updates the sidebar.
   */
  calculateGlobalProgress: function() {
    const progressMap = JSON.parse(sessionStorage.getItem('hrms_module_progress') || '{}');
    const totalModules = 21; // Total wizard modules excluding summary/dashboard if needed
    let totalPct = 0;
    
    // Sum up percentages from all modules
    Object.values(progressMap).forEach(v => totalPct += v);
    
    const globalPct = Math.round(totalPct / totalModules);
    
    const ringFill = document.getElementById('ringFill');
    const ringText = document.getElementById('completionPct');

    if (ringText) ringText.textContent = `${globalPct}%`;
    if (ringFill) {
      const circ = 2 * Math.PI * 34; // r=34 — matches Dashboard stat-card SVG
      const fill = (globalPct / 100) * circ;
      ringFill.setAttribute('stroke-dasharray', `${fill} ${circ}`);
    }
  },

  /**
   * Clears a specific field by ID.
   * @param {string} id - The ID of the form-control-hrms element to clear.
   */
  clearField: function(id) {
    const el = document.getElementById(id);
    if (!el) return;
    
    // Clear value
    el.value = '';
    
    // Dispatch events to trigger progress recalculation and persistence
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    
    // Clear validation states
    el.classList.remove('invalid', 'valid');
    const errMsg = document.getElementById(`err_${id}`);
    if (errMsg) {
      errMsg.textContent = '';
      errMsg.style.display = 'none';
    }
    
    // Focus back if useful
    el.focus();
  }
};

'use strict';

/* ============================================================
   STEP CONFIGURATION
   ============================================================ */
const STEPS = [
  { id:0,  title:'Dashboard',          icon:'fa-table-cells-large' },
  { id:1,  title:'Personal Info',      icon:'fa-user'            },
  { id:2,  title:'Marital Status',     icon:'fa-ring'           },
  { id:3,  title:'Upload Photo',       icon:'fa-camera'          },
  { id:4,  title:'Passport',           icon:'fa-passport'        },
  { id:5,  title:'Driving License',    icon:'fa-car'             },
  { id:6,  title:'Medical Data',       icon:'fa-heart-pulse'     },
  { id:7,  title:'Language Skills',    icon:'fa-language'        },
  { id:8,  title:'Core Skills',        icon:'fa-brain'           },
  { id:9,  title:'Membership',         icon:'fa-id-badge'        },
  { id:10, title:'Contact Address',    icon:'fa-location-dot'    },
  { id:11, title:'Emergency Contact',  icon:'fa-phone-volume'    },
  { id:12, title:'Family Info',        icon:'fa-users'           },
  { id:13, title:'Academic Qualification', icon:'fa-graduation-cap' },
  { id:14, title:'Other Courses',      icon:'fa-book-open'       },
  { id:15, title:'Certifications',     icon:'fa-certificate'     },
  { id:16, title:'Achievements',       icon:'fa-trophy'          },
  { id:17, title:'Bank Info',          icon:'fa-building-columns'},
  { id:18, title:'Identification Details', icon:'fa-fingerprint'     },
  { id:19, title:'Previous Employment',icon:'fa-briefcase'       },
  { id:20, title:'Summary',            icon:'fa-clipboard-check' },
];

/* ============================================================
   STATE
   ============================================================ */
let currentStep = 0;
const completedSteps = new Set();
let photoDataURL = '';
let skills = [];
let languages = [];
let memberships = [];
let emergencyContacts = [];
let familyMembers = [];
let academics = [];
let courses = [];
let certifications = [];
let achievements = [];
let employments = [];

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Determine current step from URL
  const pageName = window.location.pathname.split('/').pop().replace('.html', '');
  if (pageName && pageName !== 'index') {
    const found = STEPS.find(s => s.title.replace(/\s+/g, '') === pageName);
    if (found) currentStep = found.id;
  }

  buildSidebar();
  if (typeof setupDropZone === 'function') setupDropZone();
  setupTheme();
  restoreAllData();
  
  if (typeof renderLanguageList === 'function') renderLanguageList();
  if (typeof renderSkillTags === 'function') renderSkillTags();
  if (typeof renderMemberships === 'function') renderMemberships();
  if (typeof renderEmergencyContacts === 'function') renderEmergencyContacts();
  if (typeof renderFamilyMembers === 'function') renderFamilyMembers();
  if (typeof renderAcademics === 'function') renderAcademics();
  if (typeof renderCourses === 'function') renderCourses();
  if (typeof renderCertifications === 'function') renderCertifications();
  if (typeof renderAchievements === 'function') renderAchievements();
  if (typeof renderEmployments === 'function') renderEmployments();

  // Execute UI updates for the current step
  updateSidebar();
  updateProgressBar();
  updateNavButtons();
  if (currentStep === 0 && typeof updateDashboard === 'function') updateDashboard();
  if (currentStep === 20 && typeof buildSummary === 'function') buildSummary();
  updateCompletionRing();

  // Mobile sidebar
  const mobileBtn = document.createElement('button');
  mobileBtn.className = 'mobile-sidebar-btn';
  mobileBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
  mobileBtn.onclick = toggleMobileSidebar;
  document.body.appendChild(mobileBtn);

  const backdrop = document.createElement('div');
  backdrop.className = 'sidebar-backdrop';
  backdrop.id = 'sidebarBackdrop';
  backdrop.onclick = toggleMobileSidebar;
  document.body.appendChild(backdrop);

  document.getElementById('sidebarToggle').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    const isCollapsed = sidebar.classList.toggle('collapsed');
    
    // Toggle body class for global styling hooks
    document.body.classList.toggle('sidebar-collapsed', isCollapsed);

    // Save preference
    localStorage.setItem('hrms_sidebar_state', isCollapsed ? 'collapsed' : 'expanded');

    // Trigger chart resize after transition
    setTimeout(() => {
      if (typeof updateDashboard === 'function') {
        // Redraw bar chart to fit new width
        const barChart = Chart.getChart('occupancyChart');
        if (barChart) barChart.resize();
        
        const donutChart = Chart.getChart('completedChart');
        if (donutChart) donutChart.resize();
      }
    }, 300); // Wait for CSS transition (250ms) to complete
  });

  // Restore sidebar state
  if (localStorage.getItem('hrms_sidebar_state') === 'collapsed') {
    document.getElementById('sidebar').classList.add('collapsed');
    document.body.classList.add('sidebar-collapsed');
  }

  document.getElementById('saveBtn').addEventListener('click', () => {
    saveCurrentStep();
    showToast('Progress saved!', 'success');
  });

  // Auto-save on input
  document.addEventListener('input', debounce(() => {
    saveCurrentStep();
  }, 800));

  // IFSC/PAN uppercase
  const ifscInput = document.getElementById('bank_ifsc');
  if (ifscInput) ifscInput.addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); });
  const panInput = document.getElementById('id_panNo');
  if (panInput) panInput.addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); });

  // Real-time validation listeners
  document.addEventListener('blur', (e) => {
    if (e.target.dataset && e.target.dataset.validate) {
      validateField(e.target);
    }
  }, true); // Use capture to catch blur on all inputs

  document.addEventListener('input', (e) => {
    if (e.target.dataset && e.target.dataset.validate && e.target.classList.contains('invalid')) {
      validateField(e.target);
    }
    // Update wrapper has-data state
    syncInputWrapperState(e.target);
  });

  document.addEventListener('change', (e) => {
    saveCurrentStep();
    syncInputWrapperState(e.target);
  });

  // Initial sync for all fields (to handle restored data)
  document.querySelectorAll('.form-control-hrms').forEach(el => syncInputWrapperState(el));
});

/**
 * Toggles the .has-data class on the parent .input-hrms-wrapper based on value.
 */
function syncInputWrapperState(el) {
  if (!el || !el.classList.contains('form-control-hrms')) return;
  const wrapper = el.closest('.input-hrms-wrapper');
  if (wrapper) {
    if (el.value && el.value.trim() !== '') {
      wrapper.classList.add('has-data');
    } else {
      wrapper.classList.remove('has-data');
    }
  }
}

/* ============================================================
   SIDEBAR
   ============================================================ */
function buildSidebar() {
  const nav = document.getElementById('sidebarNav');
  nav.innerHTML = '';
  STEPS.forEach(step => {
    const item = document.createElement('div');
    item.className = 'step-item';
    item.dataset.step = step.id;
    item.innerHTML = `
      <div class="mat-list-item-content">
        <div class="mat-ripple mat-list-item-ripple"></div>
        <div class="mat-list-text"></div>
        <i class="fa-solid ${step.icon} mat-icon" style="margin-right: 15px;"></i>
        <p class="nav-lab">${step.title}</p>
        <span class="step-check" id="stepCheck_${step.id}"></span>
      </div>
    `;
    item.addEventListener('click', () => {
      if (step.id === 0 || step.id <= currentStep + 1 || completedSteps.has(step.id - 1)) {
        saveCurrentStep();
        goToStep(step.id);
      } else {
        showToast('Please complete previous steps first.', 'warning');
      }
    });
    nav.appendChild(item);
  });
}

function updateSidebar() {
  STEPS.forEach(step => {
    const item = document.querySelector(`.step-item[data-step="${step.id}"]`);
    const check = document.getElementById(`stepCheck_${step.id}`);
    if (!item) return;
    item.classList.remove('active', 'completed');
    if (step.id === currentStep) {
      item.classList.add('active');
      if (check) check.innerHTML = '';
    } else if (completedSteps.has(step.id)) {
      if (check) check.innerHTML = '';
    } else {
      if (check) check.innerHTML = '';
    }
  });
}

/* ============================================================
   NAVIGATION
   ============================================================ */
function showStep(stepId) {
  // In MPA, showStep only sets up the UI because the section is already visible
  currentStep = stepId;
  updateSidebar();
  updateProgressBar();
  updateNavButtons();
  if (stepId === 0 && typeof updateDashboard === 'function') updateDashboard();
  if (stepId === 20 && typeof buildSummary === 'function') buildSummary();
}

function goToStep(id) {
  if (id < 0 || id >= STEPS.length) return;
  saveCurrentStep(); // Save before navigating
  
  const folderName = STEPS[id].title.replace(/\s+/g, '');
  const targetPage = folderName + '.html';
  
  // Logic to handle navigation from within a subfolder or from root
  const pathParts = window.location.pathname.split('/');
  const parentFolder = pathParts[pathParts.length - 2];
  const isInSubfolder = STEPS.some(s => s.title.replace(/\s+/g, '') === parentFolder);

  const finalPath = (isInSubfolder ? '../' : '') + folderName + '/' + targetPage;
  window.location.href = finalPath;
}

function nextStep() {
  if (currentStep >= STEPS.length - 1) return;
  if (!validateStep(currentStep)) return;
  completedSteps.add(currentStep);
  saveCurrentStep();
  goToStep(currentStep + 1);
}

function prevStep() {
  if (currentStep <= 0) return;
  saveCurrentStep();
  goToStep(currentStep - 1);
}

function updateNavButtons() {
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const indicator = document.getElementById('stepIndicator');
  if (currentStep === 0) {
    prevBtn.style.display = 'none';
    nextBtn.style.display = 'none';
  } else if (currentStep === 20) {
    prevBtn.style.display = 'flex';
    nextBtn.style.display = 'none';
  } else {
    prevBtn.style.display = currentStep > 0 ? 'flex' : 'none';
    nextBtn.style.display = 'flex';
    nextBtn.innerHTML = currentStep === 19 ? 'Review & Submit <i class="fa-solid fa-chevron-right ms-2"></i>' : 'Next <i class="fa-solid fa-chevron-right ms-2"></i>';
  }
  if (indicator) {
    indicator.textContent = currentStep > 0 ? `Step ${currentStep} of ${STEPS.length - 2}` : '';
  }
}

function updateProgressBar() {
  const totalSteps = STEPS.length - 2; // exclude dashboard and summary
  const pct = currentStep === 0 ? 0 : Math.min(100, Math.round(((currentStep - 1) / totalSteps) * 100));
  
  const step = STEPS[currentStep];
  const stepLabel = step ? `Filling ${step.title.toLowerCase()}...` : 'Processing...';

  // Update UI elements
  const pctEl = document.getElementById('tm-pct');
  const labelEl = document.getElementById('tm-label');
  const fillEl = document.getElementById('tm-fill');

  if (pctEl) pctEl.textContent = pct + '%';
  if (labelEl) labelEl.textContent = stepLabel;
  if (fillEl) {
    fillEl.style.width = pct + '%';
    if (pct >= 75 && pct < 100) {
      fillEl.classList.add('almost-done');
    } else {
      fillEl.classList.remove('almost-done');
    }
  }
}

/* ============================================================
   VALIDATION
   ============================================================ */
const validators = {
  required: (val) => val.trim() !== '' ? null : 'This field is required.',
  alpha: (val) => val.trim() === '' || /^[a-zA-Z\s'-]+$/.test(val.trim()) ? null : 'Only letters allowed.',
  email: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()) ? null : 'Enter a valid email address.',
  phone: (val) => /^[+\d\s\-().]{7,15}$/.test(val.trim()) ? null : 'Enter a valid phone number.',
  'phone-optional': (val) => val.trim() === '' || /^[+\d\s\-().]{7,15}$/.test(val.trim()) ? null : 'Enter a valid phone number.',
  pin: (val) => /^\d{6}$/.test(val.trim()) ? null : 'Enter a valid 6-digit PIN code.',
  ifsc: (val) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(val.trim().toUpperCase()) ? null : 'Enter a valid IFSC code (e.g. SBIN0001234).',
  aadhaar: (val) => /^\d{12}$/.test(val.trim()) ? null : 'Enter a valid 12-digit Aadhaar number.',
  pan: (val) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(val.trim().toUpperCase()) ? null : 'Enter a valid PAN (e.g. ABCDE1234F).',
};

function validateField(input) {
  const validate = input.dataset.validate;
  if (!validate) return true;
  const rules = validate.split('|');
  
  // Special handling for file inputs with persistent metadata
  const val = input.value;
  const isFile = input.type === 'file';
  const hasPersistentFile = input.getAttribute('data-has-file') === 'true';

  for (const rule of rules) {
    if (rule === 'required-if-married') {
      const status = document.getElementById('ms_status');
      if (status && status.value === 'Married' && val.trim() === '') {
        setFieldError(input, 'Spouse name is required when married.');
        return false;
      }
      continue;
    }
    if (rule === 'required-if-passport') {
      const has = document.getElementById('pp_has');
      if (has && has.value === 'Yes' && val.trim() === '') {
        setFieldError(input, 'This field is required for passport holders.');
        return false;
      }
      continue;
    }
    if (rule === 'required-if-dl') {
      const has = document.getElementById('dl_has');
      if (has && has.value === 'Yes' && val.trim() === '') {
        setFieldError(input, 'This field is required for license holders.');
        return false;
      }
      continue;
    }

    // Mandatory rule check
    if (rule === 'required') {
      if (isFile) {
        // For files, either a new file is chosen OR we have a persistent file record
        if (val === '' && !hasPersistentFile) {
          setFieldError(input, 'This field is required.');
          return false;
        }
      } else if (val.trim() === '') {
        setFieldError(input, 'This field is required.');
        return false;
      }
    }

    const fn = validators[rule];
    if (fn && rule !== 'required') { // 'required' handled specially above for file/persistent meta
      const err = fn(val);
      if (err) { 
        setFieldError(input, err); 
        return false; 
      }
    }
  }
  clearFieldError(input);
  return true;
}

function setFieldError(input, msg) {
  input.classList.add('invalid');
  input.classList.remove('valid');
  const errEl = document.getElementById('err_' + input.id);
  if (errEl) {
    errEl.textContent = msg;
    errEl.style.display = 'block';
  }
}

function clearFieldError(input) {
  input.classList.remove('invalid');
  
  const val = input.value.trim();
  const isFile = input.type === 'file';
  const hasPersistentFile = input.getAttribute('data-has-file') === 'true';

  if (val !== '' || (isFile && hasPersistentFile)) {
    input.classList.add('valid');
  } else {
    input.classList.remove('valid');
  }
  
  const errEl = document.getElementById('err_' + input.id);
  if (errEl) {
    errEl.textContent = '';
    errEl.style.display = 'none';
  }
}

function validateStep(stepId) {
  const section = document.querySelector(`.step-section[data-step="${stepId}"]`);
  if (!section) return true;
  const inputs = section.querySelectorAll('[data-validate]');
  let valid = true;
  inputs.forEach(input => {
    if (!validateField(input)) valid = false;
  });
  // Special validations
  if (stepId === 17) {
    const acc = document.getElementById('bank_accNo').value;
    const accC = document.getElementById('bank_accNoConfirm').value;
    if (acc && accC && acc !== accC) {
      setFieldError(document.getElementById('bank_accNoConfirm'), 'Account numbers do not match.');
      valid = false;
    }
  }
  if (!valid) {
    showToast('Please fix the errors before continuing.', 'error');
    const firstErr = section.querySelector('.invalid');
    if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  return valid;
}

/* ============================================================
   TOGGLE FUNCTIONS
   ============================================================ */






// Generic toggle button click handler
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.toggle-btn[data-target]');
  if (!btn) return;
  const targetId = btn.dataset.target;
  const val = btn.dataset.val;
  const target = document.getElementById(targetId);
  if (target && !btn.onclick) {
    target.value = val;
    btn.closest('.toggle-group').querySelectorAll('.toggle-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.val === val);
    });
  }
});

/* ============================================================
   PHOTO UPLOAD
   ============================================================ */












/* ============================================================
   ADDRESS COPY
   ============================================================ */


/* ============================================================
   DYNAMIC LISTS
   ============================================================ */

// --- LANGUAGES ---








// --- SKILLS ---






// --- MEMBERSHIPS ---




// --- EMERGENCY CONTACTS ---




// --- FAMILY MEMBERS ---




// --- ACADEMICS ---




// --- COURSES ---




// --- CERTIFICATIONS ---




// --- ACHIEVEMENTS ---




// --- EMPLOYMENTS ---




/* ============================================================
   STORAGE
   ============================================================ */
const STORAGE_KEY = 'hrms_data_v1';

function getFormData(stepId) {
  const section = document.querySelector(`.step-section[data-step="${stepId}"]`);
  if (!section) return {};
  const data = {};
  section.querySelectorAll('[id]').forEach(el => {
    if (el.type === 'file') return;
    if (el.type === 'checkbox') data[el.id] = el.checked;
    else data[el.id] = el.value;
  });
  return data;
}

function saveCurrentStep() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
    stored['step_' + currentStep] = getFormData(currentStep);
    stored.lists = { languages, skills, memberships, emergencyContacts, familyMembers, academics, courses, certifications, achievements, employments };
    stored.completedSteps = [...completedSteps];
    stored.currentStep = currentStep;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch (e) { console.warn('Save error:', e); }
}

function restoreAllData() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
    if (!stored) return;
    // Restore lists
    if (stored.lists) {
      languages = stored.lists.languages || [];
      skills = stored.lists.skills || [];
      memberships = stored.lists.memberships || [];
      emergencyContacts = stored.lists.emergencyContacts || [];
      familyMembers = stored.lists.familyMembers || [];
      academics = stored.lists.academics || [];
      courses = stored.lists.courses || [];
      certifications = stored.lists.certifications || [];
      achievements = stored.lists.achievements || [];
      employments = stored.lists.employments || [];
    }
    // Restore completed steps
    if (stored.completedSteps) stored.completedSteps.forEach(s => completedSteps.add(s));
    // Restore field values
    for (let i = 0; i <= 20; i++) {
      const stepData = stored['step_' + i];
      if (!stepData) continue;
      Object.entries(stepData).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (!el || el.type === 'file') return;
        if (el.type === 'checkbox') el.checked = val;
        else el.value = val;
      });
    }
    // Restore photo
    const photo = sessionStorage.getItem('hrms_photo');
    if (photo) {
      photoDataURL = photo;
      showPhotoPreview(photo);
      updateNavAvatar(photo);
    }
    // Restore conditional visibility
    toggleSpouse();
    const ppHas = document.getElementById('pp_has');
    if (ppHas) togglePassport(ppHas.value);
    const dlHas = document.getElementById('dl_has');
    if (dlHas) toggleDL(dlHas.value);
  } catch (e) { console.warn('Restore error:', e); }
}

/* ============================================================
   DASHBOARD
   ============================================================ */


/* ============================================================
   COMPLETION RING
   ============================================================ */
function updateCompletionRing() {
  const total = STEPS.length - 2;
  const done  = completedSteps.size;
  const pct   = Math.round((done / total) * 100);
  const circumference = 2 * Math.PI * 34; // r=34 — matches Dashboard stat-card SVG
  const fill = (pct / 100) * circumference;
  const ringFill = document.getElementById('ringFill');
  if (ringFill) ringFill.setAttribute('stroke-dasharray', `${fill} ${circumference}`);
  const pctEl = document.getElementById('completionPct');
  if (pctEl) pctEl.textContent = pct + '%';
}

/* ============================================================
   SUMMARY
   ============================================================ */


/* ============================================================
   FORM SUBMIT
   ============================================================ */




/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
function showToast(msg, type = 'info') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `hrms-toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type]||icons.info} toast-icon"></i><span class="toast-msg">${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'fadeOut .3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* ============================================================
   THEME
   ============================================================ */
function setupTheme() {
  const btn = document.getElementById('themeToggle');
  const saved = localStorage.getItem('hrms_theme') || 'light';
  applyTheme(saved);
  btn.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(current);
    localStorage.setItem('hrms_theme', current);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = document.getElementById('themeToggle');
  if (btn) btn.innerHTML = theme === 'dark' ? '<i class="fa-regular fa-moon"></i>' : '<i class="fa-regular fa-sun"></i>';
}

/* ============================================================
   MOBILE SIDEBAR
   ============================================================ */
function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  sidebar.classList.toggle('mobile-open');
  backdrop.classList.toggle('show');
}

/* ============================================================
   UTILITIES
   ============================================================ */
function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}
