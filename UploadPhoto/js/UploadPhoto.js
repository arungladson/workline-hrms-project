/**
 * UploadPhoto Module Logic - Advanced Behavior System
 * Handles Validation, localStorage Persistence, Read-Only Locking, and Navigation.
 */

const STORAGE_KEY_PHOTO = 'hrms_photo_local';
let isLocked = false;

document.addEventListener('DOMContentLoaded', () => {
  initPhotoUpload();
});

function initPhotoUpload() {
  loadPhotoFromLocal();
  setupDropZone();
  updatePhotoProgress();
}

/**
 * Loads photo from localStorage and locks the UI if photo exists.
 */
function loadPhotoFromLocal() {
  const savedPhoto = localStorage.getItem(STORAGE_KEY_PHOTO);
  if (savedPhoto) {
    showPhotoPreview(savedPhoto);
    updateNavAvatar(savedPhoto);
    setPhotoReadOnlyMode();
  }
}

/**
 * Handles the file selection and validation.
 */
function handlePhoto(event) {
  if (isLocked) return;
  
  const file = event.target.files[0];
  if (!file) return;

  const errorEl = document.getElementById('err_photo');
  
  // Validation Rules
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  if (!allowedTypes.includes(file.type)) {
    if (errorEl) { errorEl.textContent = 'Only JPG and PNG allowed.'; errorEl.style.display = 'block'; }
    return;
  }

  if (file.size > 2 * 1024 * 1024) { // 2MB
    if (errorEl) { errorEl.textContent = 'Max size is 2MB.'; errorEl.style.display = 'block'; }
    return;
  }

  // Clear Error
  if (errorEl) { errorEl.textContent = ''; errorEl.style.display = 'none'; }

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataURL = e.target.result;
    showPhotoPreview(dataURL);
    updateNavAvatar(dataURL);
    
    // Temporarily store in session for the review before save
    sessionStorage.setItem('hrms_photo', dataURL);
  };
  reader.readAsDataURL(file);
}

/**
 * Persists the photo to localStorage and locks the UI.
 */
function saveNextStep() {
  if (isLocked) {
    if (typeof nextStep === 'function') nextStep();
    return;
  }

  const currentPhoto = sessionStorage.getItem('hrms_photo');
  const errorEl = document.getElementById('err_photo');

  if (!currentPhoto) {
    if (errorEl) { errorEl.textContent = 'Photo is required.'; errorEl.style.display = 'block'; }
    showToast('Photo is required.', 'error');
    return;
  }

  // Persist to localStorage
  localStorage.setItem(STORAGE_KEY_PHOTO, currentPhoto);
  
  // Lock UI
  setPhotoReadOnlyMode();
  
  // Feedback
  showToast('Photo saved successfully!', 'success');

  // Navigate
  setTimeout(() => {
    if (typeof nextStep === 'function') nextStep();
  }, 1000);
}

/**
 * Shows the preview and the remove button.
 */
function showPhotoPreview(dataURL) {
  const img = document.getElementById('photoPreviewImg');
  const placeholder = document.getElementById('photoPlaceholder');
  const removeBtn = document.getElementById('removePhotoBtn');

  if (!img || !placeholder) return;

  img.src = dataURL;
  img.style.display = 'block';
  placeholder.style.display = 'none';
  
  if (removeBtn && !isLocked) removeBtn.style.display = 'inline-flex';
  
  updatePhotoProgress();
}

/**
 * Syncs the navbar avatar.
 */
function updateNavAvatar(dataURL) {
  const navImg = document.getElementById('navAvatar');
  const navPlaceholder = document.getElementById('navAvatarPlaceholder');

  if (navImg) {
    navImg.src = dataURL;
    navImg.style.display = 'block';
  }
  if (navPlaceholder) navPlaceholder.style.display = 'none';
}

/**
 * Removes the current photo (only if not locked).
 */
function removePhoto() {
  if (isLocked) return;

  const img = document.getElementById('photoPreviewImg');
  const placeholder = document.getElementById('photoPlaceholder');
  const removeBtn = document.getElementById('removePhotoBtn');
  const navImg = document.getElementById('navAvatar');
  const navPlaceholder = document.getElementById('navAvatarPlaceholder');

  if (img) { img.src = ''; img.style.display = 'none'; }
  if (placeholder) placeholder.style.display = 'flex';
  if (removeBtn) removeBtn.style.display = 'none';
  if (navImg) { navImg.src = ''; navImg.style.display = 'none'; }
  if (navPlaceholder) navPlaceholder.style.display = 'flex';

  sessionStorage.removeItem('hrms_photo');
  updatePhotoProgress();
}

/**
 * Locks the UI to prevent modification.
 */
function setPhotoReadOnlyMode() {
  isLocked = true;
  
  const photoInput = document.getElementById('photoInput');
  if (photoInput) photoInput.disabled = true;

  const removeBtn = document.getElementById('removePhotoBtn');
  if (removeBtn) removeBtn.style.display = 'none';

  const zone = document.getElementById('dropZone');
  if (zone) {
    zone.style.pointerEvents = 'none';
    zone.style.opacity = '0.7';
  }

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'inline-flex';

  updatePhotoProgress();
}

/**
 * Unlocks the UI for editing.
 */
function enablePhotoEditMode() {
  isLocked = false;
  
  const photoInput = document.getElementById('photoInput');
  if (photoInput) photoInput.disabled = false;

  const removeBtn = document.getElementById('removePhotoBtn');
  if (removeBtn && document.getElementById('photoPreviewImg').src) {
    removeBtn.style.display = 'inline-flex';
  }

  const zone = document.getElementById('dropZone');
  if (zone) {
    zone.style.pointerEvents = 'auto';
    zone.style.opacity = '1';
  }

  const editBtn = document.getElementById('editModeBtn');
  if (editBtn) editBtn.style.display = 'none';
  
  showToast('Edit mode enabled. You can now change your photo.', 'info');
  updatePhotoProgress();
}

/**
 * Drag and Drop setup.
 */
function setupDropZone() {
  const zone = document.getElementById('dropZone');
  if (!zone) return;

  zone.addEventListener('dragover', (e) => {
    if (isLocked) return;
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('dragover');
  });

  zone.addEventListener('drop', (e) => {
    if (isLocked) return;
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) handlePhoto({ target: { files: [file] } });
  });

  zone.addEventListener('click', (e) => {
    if (isLocked) return;
    if (e.target.tagName !== 'LABEL' && e.target.tagName !== 'INPUT') {
      document.getElementById('photoInput')?.click();
    }
  });
}

/**
 * Progress Tracking Engine
 * Analyzes all fillable field properties in the form page.
 */
function updatePhotoProgress() {
  // Define all properties tracked on this page
  const pageFields = ['photoInput']; 
  let filledCount = 0;

  // Check if a photo exists in storage or session
  const photoData = localStorage.getItem(STORAGE_KEY_PHOTO) || sessionStorage.getItem('hrms_photo');
  
  if (photoData) {
    filledCount = 1; // The single required property for this module is satisfied
  }

  const totalFields = pageFields.length;
  const pct = Math.round((filledCount / totalFields) * 100);
  
  const pctEl = document.getElementById('tm-pct');
  const fillEl = document.getElementById('tm-fill');
  const labelEl = document.getElementById('tm-label');

  if (pctEl) pctEl.textContent = pct + '%';
  if (labelEl) {
    labelEl.textContent = pct === 100 ? 'Photo uploaded ✔' : 'Please select a photo';
  }
  
  if (fillEl) {
    fillEl.style.width = pct + '%';
    // Consistency with global intensity mapping
    if (pct === 100) {
      fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)'; // Success Green
    } else {
      fillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)'; // Amber Warning
    }
  }

  if (typeof hrms !== 'undefined' && hrms.updateProgressUI) {
    hrms.updateProgressUI(pct);
  }
}

function skipNextStep() {
    if (typeof currentStep !== 'undefined' && typeof goToStep === 'function') {
        goToStep(currentStep + 1);
    }
}
