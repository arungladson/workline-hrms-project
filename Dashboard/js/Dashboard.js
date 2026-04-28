/**
 * Dashboard Module Logic - Command Center
 */

function updateDashboard() {
  const stored = JSON.parse(sessionStorage.getItem('hrms_data_v1') || '{}');
  const d = (id) => {
    for (let i = 0; i <= 20; i++) {
      const stepData = stored['step_' + i];
      if (stepData && stepData[id]) return stepData[id];
    }
    return '';
  };

  const firstName = d('pi_firstName');
  const lastName = d('pi_lastName');
  const email = d('pi_email');
  const name = [firstName, lastName].filter(Boolean).join(' ') || 'Employee';

  // Dashboard Header & Profile
  const dashWelcome = document.getElementById('welcomeName');
  const dashName = document.getElementById('dashboardName');
  const dashEmail = document.getElementById('dashboardEmail');

  if (dashWelcome) dashWelcome.textContent = name;
  if (dashName) dashName.textContent = name || 'New Employee';
  if (dashEmail) dashEmail.textContent = email || '—';

  // ── Profile Photo Sync ──────────────────────────────────────────────────
  // Reads the photo saved by UploadPhoto.js (localStorage key: hrms_photo_local)
  // and renders it inside the dashboard profile circle #dashboardPhoto.
  const dashPhoto = document.getElementById('dashboardPhoto');
  if (dashPhoto) {
    const savedPhoto = localStorage.getItem('hrms_photo_local');
    if (savedPhoto) {
      // Inject image – remove any existing icon first
      dashPhoto.innerHTML = `<img id="dashboardPhotoImg" src="${savedPhoto}" alt="Profile Photo" />`;
    } else {
      // Restore default icon if no photo is stored
      if (!dashPhoto.querySelector('i')) {
        dashPhoto.innerHTML = '<i class="fa-solid fa-user fa-3x"></i>';
      }
    }
  }
  // ────────────────────────────────────────────────────────────────────────

  // Fetch Granular Progress
  const progressMap = JSON.parse(sessionStorage.getItem('hrms_module_progress') || '{}');



  // Calculate Global average for Dashboard Progress Bar
  const totalModules = STEPS.length - 2; // Exclude Dashboard and Summary
  let totalPct = 0;
  STEPS.slice(1, -1).forEach(s => {
    const key = s.title.replace(/\s+/g, '');
    totalPct += (progressMap[key] || 0);
  });
  const globalPct = Math.round(totalPct / totalModules);

  const statCompletion = document.getElementById('statCompletion');
  if (statCompletion) statCompletion.textContent = `${globalPct}%`;

  const dashPct = document.getElementById('tm-pct');
  const dashStatus = document.getElementById('tm-status');
  if (dashPct) dashPct.textContent = `${globalPct}%`;
  if (dashStatus) {
    if (globalPct === 100) dashStatus.textContent = 'Completed';
    else if (globalPct > 0) dashStatus.textContent = 'In Progress';
    else dashStatus.textContent = 'Pending';
  }


  
  // Update Onboarding Status chart if it exists
  const cChart = Chart.getChart('completedChart');
  if (cChart) {
    cChart.data.datasets[0].data = [globalPct, 100 - globalPct];
    cChart.update();
    const cVal = document.getElementById('completedCenterVal');
    if (cVal) cVal.textContent = `${globalPct}%`;
    const bPct = document.getElementById('bannerProgressPct');
    if (bPct) bPct.textContent = `${globalPct}%`;
  }


  // Render Module Breakdown Grid
  const cl = document.getElementById('dashboardChecklist');
  if (cl) {
    const colors = ['g-mint', 'g-lavender', 'g-sky', 'g-amber', 'g-rose', 'g-indigo', 'g-teal'];

    const items = STEPS.slice(1, -1).map((s, idx) => {
      const key = s.title.replace(/\s+/g, '');
      const pct = progressMap[key] || 0;
      const isDone = pct === 100;
      const isInProgress = pct > 0 && pct < 100;
      const colorClass = colors[idx % colors.length];

      let itemState = isDone ? 'done' : (isInProgress ? 'in-progress' : 'pending');
      let statusDot = isDone ? 'green' : (isInProgress ? 'blue' : 'gray');
      let statusText = isDone ? 'Completed' : (isInProgress ? 'In Progress' : 'Pending');

      return `
        <div class="checklist-item ${itemState}" onclick="goToStep(${s.id})">
          ${isDone ? `
            <div class="status-pill-completed">
              <i class="fa-solid fa-check me-1"></i>
              Completed
            </div>
          ` : isInProgress ? `
            <div class="status-pill-active">
              <i class="fa-solid fa-spinner fa-spin"></i>
              In Progress
            </div>
          ` : `
            <div class="status-pill-pending">
              Pending
            </div>
          `}

          <div class="cl-card-header">
            <div class="cl-icon-badge ${colorClass}">
              <i class="fa-solid ${s.icon}"></i>
            </div>
            <div class="cl-title-wrap">
              <span class="cl-name">${s.title}</span>
              <div class="cl-meta-row">
                <div class="cl-meta-item">
                  <i class="fa-regular fa-id-badge"></i>
                  Employee Setup
                </div>
                <div class="cl-meta-item">
                  <i class="fa-regular fa-clock"></i>
                  5 mins
                </div>
              </div>
            </div>
          </div>

          <div class="cl-status-area">
            <div class="cl-status-flex">
              <div class="status-label-wrap">
                ${isDone ? '<i class="fa-solid fa-circle-check" style="color:#10b981; font-size:0.8rem"></i>' : isInProgress ? '<i class="fa-solid fa-circle-notch fa-spin" style="color:#3b82f6; font-size:0.8rem"></i>' : '<i class="fa-regular fa-circle" style="color:#94a3b8; font-size:0.8rem"></i>'}
                <span class="status-text">${statusText}</span> &nbsp
              </div>
              <span class="cl-pct-text">${pct}%</span>
            </div>
            <div class="cl-progress-bar">
              <div class="cl-progress-fill" style="width: ${pct}%"></div>
            </div>
          </div>
        </div>
      `;
    });
    cl.innerHTML = items.join('');
  }
}

/**
 * Intelligent Navigation: Finds the first module with < 100% progress
 */
function goToNextIncomplete() {
  const progressMap = JSON.parse(sessionStorage.getItem('hrms_module_progress') || '{}');
  const incompleteStep = STEPS.slice(1, -1).find(s => (progressMap[s.id] || 0) < 100);

  if (incompleteStep) {
    goToStep(incompleteStep.id);
  } else {
    goToStep(20); // Go to Summary if all complete
  }
}

// Ensure the dashboard updates whenever it's loaded
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('Dashboard.html')) {
    updateDashboard();
    // Initialize Dashboard Charts
    initDashboardCharts();
  }
});


/**
 * Dashboard Analytics - Initialize Donut Charts
 */
function initDashboardCharts() {
    const progressMap = JSON.parse(sessionStorage.getItem('hrms_module_progress') || '{}');
    const totalModules = STEPS.slice(1, -1).length;
    let totalPct = 0;
    STEPS.slice(1, -1).forEach(s => {
      const key = s.title.replace(/\s+/g, '');
      totalPct += (progressMap[key] || 0);
    });
    const globalPct = Math.round(totalPct / totalModules) || 0;

    // Set initial status text
    const dashStatus = document.getElementById('tm-status');
    if (dashStatus) {
      if (globalPct === 100) dashStatus.textContent = 'Completed';
      else if (globalPct > 0) dashStatus.textContent = 'In Progress';
      else dashStatus.textContent = 'Pending';
    }

    // 1. Occupancy Statistics Bar Chart (Dynamic)
    const ctxOccupancy = document.getElementById('occupancyChart');
    if (ctxOccupancy) {
        const labels = STEPS.slice(1, -1).map(s => s.title);
        const data = STEPS.slice(1, -1).map(s => {
             const key = s.title.replace(/\s+/g, '');
             return progressMap[key] || 0;
        });
        const themeColors = ['#0d6efd', '#7e3ace', '#39b54a', '#f4a742'];
        const backgroundColors = labels.map((_, i) => themeColors[i % themeColors.length]);

        new Chart(ctxOccupancy, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColors,
                    borderRadius: { topLeft: 6, topRight: 6 },
                    borderSkipped: false,
                    barThickness: labels.length > 10 ? 'flex' : 18
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: true } },
                scales: {
                    x: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: { color: '#94a3b8', font: { size: 10 }, autoSkip: false, maxRotation: 45, minRotation: 45 }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        border: { display: false },
                        grid: { color: '#f1f5f9' },
                        ticks: {
                            stepSize: 20,
                            color: '#94a3b8',
                            font: { size: 10 },
                            callback: (val) => val + '%'
                        }
                    }
                }
            }
        });
    }



    // 3. Completed Breakout Chart
    const ctxCompleted = document.getElementById('completedChart');
    if (ctxCompleted) {
        new Chart(ctxCompleted, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [globalPct, 100 - globalPct],
                    backgroundColor: ['#2ecc40', '#f1f5f9'],
                    borderWidth: 0,
                    borderRadius: 15,
                    cutout: '82%'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: { tooltip: { enabled: false }, legend: { display: false } },
                animation: { duration: 2000, easing: 'easeOutQuart' }
            }
        });
        const cVal = document.getElementById('completedCenterVal');
        if (cVal) cVal.textContent = `${globalPct}%`;
        const bPct = document.getElementById('bannerProgressPct');
        if (bPct) bPct.textContent = `${globalPct}%`;
    }
}


