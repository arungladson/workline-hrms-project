// JS for Summary module — Premium High-Fidelity Profile Engine

function buildSummary() {
  const stored = JSON.parse(sessionStorage.getItem('hrms_data_v1') || '{}');

  const d = (id) => {
    // Search across all step data
    for (let i = 0; i <= 20; i++) {
      const stepData = stored['step_' + i];
      if (stepData && stepData[id]) return stepData[id];
    }
    // Fallback search in module-specific local storages
    const modules = [
      'academic_qualification', 'hrms_certifications', 'hrms_previous_employment',
      'hrms_contact_address', 'hrms_emergency_contact', 'hrms_medical_info', 'familyInfoData', 
      'hrms_step_9_membership', 'other_courses', 'hrms_achievements_step'
    ];
    for (const key of modules) {
      const mData = JSON.parse(localStorage.getItem(key) || '{}');
      if (mData[id]) return mData[id];
    }
    return '—';
  };

  const esc = (str) => str ? str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])) : '';

  // 1. Update Header Hub
  const firstName = d('pi_firstName');
  const lastName = d('pi_lastName');
  const fullName = [firstName, lastName].filter(v => v && v !== '—').join(' ') || 'Employee Name';
  const email = d('pi_email');
  const phone = d('perm_mobile') !== '—' ? d('perm_mobile') : (d('curr_mobile') !== '—' ? d('curr_mobile') : '—');

  if (document.getElementById('sum_fullName')) document.getElementById('sum_fullName').textContent = fullName;
  if (document.getElementById('sum_email')) document.getElementById('sum_email').textContent = email;
  if (document.getElementById('sum_phone')) document.getElementById('sum_phone').textContent = phone;

  const dob = d('pi_dob');
  if (document.getElementById('sum_dob')) document.getElementById('sum_dob').textContent = dob;

  const bloodGroup = d('med_bloodGroup');
  if (document.getElementById('sum_bloodGroup')) document.getElementById('sum_bloodGroup').textContent = bloodGroup;

  const fhType = d('pi_fatherHusband');
  const fhLabel = fhType === 'Husband' ? 'Husband Name' : 'Father Name';
  if (document.getElementById('sum_fh_label')) document.getElementById('sum_fh_label').textContent = fhLabel;


  const emailLink = document.getElementById('sum_link_email');
  if (emailLink) emailLink.href = email !== '—' ? `mailto:${email}` : '#';

  const phoneLink = document.getElementById('sum_link_phone');
  if (phoneLink) phoneLink.href = phone !== '—' ? `tel:${phone}` : '#';

  // Avatar Logic
  const avatarImg = document.getElementById('summaryAvatar');
  const savedPhoto = localStorage.getItem('hrms_photo_local');
  if (avatarImg && savedPhoto) {
    avatarImg.src = savedPhoto;
  }

  // 2. Metrics Population
  const empCode = d('emp_code');
  if (document.getElementById('sum_empId')) {
    document.getElementById('sum_empId').textContent = empCode !== '—' ? '#' + empCode : '#EMP-NEW';
  }

  const org = d('emp_organization');
  if (document.getElementById('sum_designation')) {
    document.getElementById('sum_designation').textContent = org !== '—' ? org : 'New Joiner / Staff';
  }
  if (document.getElementById('sum_sub_designation')) {
    const role = d('emp_last_designation');
    document.getElementById('sum_sub_designation').textContent = role !== '—' ? role : 'Associate';
  }

  const completionPct = localStorage.getItem('hrms_overall_progress') || '100';
  if (document.getElementById('sum_completion')) {
    document.getElementById('sum_completion').textContent = completionPct + '%';
  }

  // 3. Render Detail Cards
  populatePersonalCard(d, esc);
  populateAcademicCard(d, esc);
  populateFamilyCard(d, esc);
  populateMembershipCard(d, esc);
  populateCertCard(d, esc);
  populateAchievementCard(d, esc);
  populateEmploymentCard(d, esc);
  populateMedicalCard(d, esc);
}

function populatePersonalCard(d, esc) {
  const container = document.getElementById('personalDetailsContent');
  if (!container) return;

  // Group fields into pairs for rows as per the requested layout
  const rows = [
    [{ id: 'pi_gender', label: 'Gender' }, { id: 'pi_dob', label: 'Date of Birth' }],
    [{ id: 'med_bloodGroup', label: 'Blood Group' }, { id: 'pi_qualification', label: 'Highest Qualification' }],
    [{ id: 'pi_fatherName', label: 'Father Name' }, { id: 'pi_motherName', label: 'Mother Name' }]
  ];

  let html = `<div class="p-1">`;

  rows.forEach(row => {
    html += `<div class="col-12 p-0 m-0 row justify-content-around align-items-center">`;
    row.forEach(f => {
      const val = d(f.id);
      let label = f.label;
      if (f.id === 'pi_fatherName') {
        const fhType = d('pi_fatherHusband');
        label = fhType === 'Husband' ? 'Husband Name' : 'Father Name';
      }
      html += `
        <div class="col-md-6 col-sm-12 p-0 m-0 py-2">
          <div style="color: gray;">${label}</div>
          <div class="subTitle text-break">${esc(val)}</div>
        </div>`;
    });
    html += `</div>`;
  });

  // Mail ID Row
  const email = d('pi_email');
  html += `
    <div class="col-12 p-0 m-0 row justify-content-around align-items-center">
      <div class="col-md-12 p-0 py-2">
        <div style="color: gray;">Official Mail ID</div>
        <a class="subTitle text-break" style="color: black; text-decoration: none;" href="mailto:${email}">${esc(email)}</a>
      </div>
    </div>`;

  // Address Blocks
  const buildAddr = (pre) => {
    const l1 = d(pre + '_line1');
    const city = d(pre + '_city');
    const state = d(pre + '_state');
    const pin = d(pre + '_pin');
    if (l1 === '—') return '—';
    return `${l1}, ${city}, ${state} - ${pin}`;
  };

  const permAddr = buildAddr('perm');
  const isSame = d('sameAsPerm') === true || d('sameAsPerm') === 'true' || d('sameAsPerm') === 'on';
  const communicationAddr = isSame ? permAddr : buildAddr('curr');
  html += `
    <div class="col-md-12 pt-1 p-0">
      <div class="pb-1" style="color: gray;">Permanent Address</div>
      <div class="subTitle text-break" style="font-size: 0.85rem; line-height: 1.4;">${esc(permAddr)}</div>
    </div>
  `;

  html += `</div>`;
  container.innerHTML = html;
}

function populateAcademicCard(d, esc) {
  const container = document.getElementById('academicDetailsContent');
  if (!container) return;

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-md-6">
        <div class="mb-4">
          <div class="text-uppercase small fw-bold text-muted letter-spacing-1 mb-3">Educational Background</div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Primary Qualification</div>
            <div class="subTitle">${esc(d('aq_qualification'))}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Specialization</div>
            <div class="subTitle">${esc(d('aq_specialization'))}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">University / School</div>
            <div class="subTitle small fw-normal">${esc(d('aq_university'))}</div>
          </div>
        </div>
      </div>
      <div class="col-md-6 border-start ps-md-4">
        <div class="mb-4">
          <div class="info-field-row mb-3">
            <div class="info-field-label">Institute & Organisation</div>
            <div class="subTitle">${esc(d('aq_institute'))}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Location of Institute</div>
            <div class="subTitle">${esc(d('aq_location'))}</div>
          </div>
        </div>
      </div>
      <div class="col-12 pt-3 border-top">
         <div class="d-flex gap-4">
            <div>
               <div class="info-field-label"><i class="fa-solid fa-passport me-2"></i>Passport</div>
               <div class="subTitle small">${d('pp_has') === 'Yes' ? 'Available' : 'N/A'}</div>
            </div>
            <div>
               <div class="info-field-label"><i class="fa-solid fa-id-card me-2"></i>Driving License</div>
               <div class="subTitle small">${d('dl_has') === 'Yes' ? 'Available' : 'N/A'}</div>
            </div>
         </div>
      </div>
    </div>
  `;
}

function populateFamilyCard(d, esc) {
  const container = document.getElementById('familyDetailsContent');
  if (!container) return;

  const fatherName = d('pi_fatherName');
  const motherName = d('pi_motherName');
  const contactName = d('fam_name');
  const contactRel = d('fam_rel');
  const contactPhone = d('fam_phone');
  const contactAddr = d('fam_address');

  container.innerHTML = `
    <div class="row g-4 text-start">
      <div class="col-md-12">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
             <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Primary Family Contact</div>
             <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(12)"></i>
          </div>
          
          <div class="info-field-row mb-3">
            <div class="info-field-label">Contact Person (${esc(contactRel)})</div>
            <div class="subTitle" style="color: steelblue;">${esc(contactName)}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Contact Number</div>
            <div class="subTitle small fw-normal">${esc(contactPhone)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Contact Address</div>
            <div class="subTitle text-break" style="font-size: 0.85rem; line-height: 1.4;">${esc(contactAddr)}</div>
          </div>
        </div>
      </div>
      <div class="col-12 pt-3 border-top">
         <div class="d-flex flex-wrap gap-4">
            <div>
               <div class="info-field-label"><i class="fa-solid fa-piggy-bank me-2"></i>PF Nominee</div>
               <div class="subTitle small">${d('fam_nomineePF') === 'Yes' ? 'Registered' : 'N/A'}</div>
            </div>
            <div>
               <div class="info-field-label"><i class="fa-solid fa-heart-pulse me-2"></i>Medical Nominee</div>
               <div class="subTitle small">${d('fam_nomineeMedical') === 'Yes' ? 'Registered' : 'N/A'}</div>
            </div>
            <div>
               <div class="info-field-label"><i class="fa-solid fa-handshake-angle me-2"></i>Gratuity Nominee</div>
               <div class="subTitle small">${d('fam_nomineeGratuity') === 'Yes' ? 'Registered' : 'N/A'}</div>
            </div>
         </div>
      </div>
    </div>
  `;
}

function populateMembershipCard(d, esc) {
  const container = document.getElementById('membershipDetailsContent');
  if (!container) return;

  const hasMembership = d('membership_has');
  if (hasMembership === 'No') {
    container.innerHTML = `
      <div class="d-flex flex-column align-items-center p-4 text-center">
        <i class="fa-solid fa-circle-info mb-2 fs-3 text-muted"></i>
        <div class="fw-bold text-muted">No professional memberships declared.</div>
        <div class="small text-muted opacity-75">Proceed to other sections to review profile.</div>
      </div>`;
    return;
  }

  const memName = d('mem_name');
  const memCat = d('mem_category');
  const memNo = d('mem_number');
  const memSub = d('mem_subcategory');
  const memStatus = d('mem_status');
  const memYears = d('mem_years');
  const memMonths = d('mem_months');

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-md-6">
        <div class="mb-4">
          <div class="text-uppercase small fw-bold text-muted letter-spacing-1 mb-3">Organization Information</div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Membership Name</div>
            <div class="subTitle" style="color: steelblue;">${esc(memName)}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Category</div>
            <div class="subTitle">${esc(memCat)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">ID / Registration No</div>
            <div class="subTitle small fw-normal">${esc(memNo)}</div>
          </div>
        </div>
      </div>
      <div class="col-md-6 border-start ps-md-4">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Tenure & Professional Status</div>
            <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(9)"></i>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Current Status</div>
            <div class="subTitle"><span class="badge ${memStatus === 'Active' ? 'bg-success' : 'bg-secondary'}">${esc(memStatus)}</span></div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Sub Category</div>
            <div class="subTitle">${esc(memSub)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Membership Tenure</div>
            <div class="subTitle small fw-normal">${esc(memYears)} Yrs, ${esc(memMonths)} Mths</div>
          </div>
        </div>
      </div>

    </div>
  `;
}

function populateCertCard(d, esc) {
  const container = document.getElementById('certDetailsContent');
  if (!container) return;

  const isApplicable = d('cert_applicable');
  if (isApplicable === 'No') {
    container.innerHTML = `
      <div class="d-flex flex-column align-items-center p-4 text-center">
        <i class="fa-solid fa-circle-info mb-2 fs-3 text-muted"></i>
        <div class="fw-bold text-muted">No certification courses declared.</div>
        <div class="small text-muted opacity-75">Proceed to academic details for primary degrees.</div>
      </div>`;
    return;
  }

  const course = d('cert_course');
  const inst = d('cert_institute');
  const year = d('cert_year');
  const valid = d('cert_valid_upto');
  const appraisal = d('cert_appraisal');

  const ocQual = d('qualification');
  const ocInst = d('institute');
  const ocYear = d('passing_year');
  const ocAppraisal = d('course_appraisal');

  container.innerHTML = `
    <div class="row g-4 mb-4 pb-4 border-bottom">
      <div class="col-md-6">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Training Information</div>
            <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(14)"></i>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Qualification / Subject</div>
            <div class="subTitle" style="color: teal;">${esc(ocQual)}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Year of Passing</div>
            <div class="subTitle small fw-normal">${esc(ocYear)}</div>
          </div>
        </div>
      </div>
      <div class="col-md-6 border-start ps-md-4">
        <div class="mb-4">
          <div class="info-field-row mb-3">
            <div class="info-field-label">Institute / Academy</div>
            <div class="subTitle">${esc(ocInst)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Appraisal / Rating</div>
            <div class="subTitle">${esc(ocAppraisal)}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-md-6">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Certification Details</div>
            <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(15)"></i>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Course Name</div>
            <div class="subTitle" style="color: steelblue;">${esc(course)}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Appraisal Rating</div>
            <div class="subTitle">${esc(appraisal)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Year of Passing</div>
            <div class="subTitle small fw-normal">${esc(year)}</div>
          </div>
        </div>
      </div>
      <div class="col-md-6 border-start ps-md-4">
        <div class="mb-4">
          <div class="text-uppercase small fw-bold text-muted letter-spacing-1 mb-3">Credential Information</div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Issuing Institute</div>
            <div class="subTitle">${esc(inst)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Valid Upto</div>
            <div class="subTitle small fw-normal">${esc(valid)}</div>
          </div>
        </div>
      </div>

    </div>
  `;
}

function submitForm() {
  const empId = 'EMP' + Date.now().toString().slice(-6);
  if (document.getElementById('generatedEmpId')) {
    document.getElementById('generatedEmpId').textContent = empId;
  }
  const modal = document.getElementById('successModal');
  if (modal) modal.style.display = 'flex';

  if (typeof showToast === 'function') {
    showToast('Profile officially submitted for review!', 'success');
  }
}

function resetForm() {
  if (!confirm('This will wipe all locally stored data. Continue?')) return;
  sessionStorage.clear();
  localStorage.clear();
  location.reload();
}

function populateAchievementCard(d, esc) {
  const container = document.getElementById('achievementDetailsContent');
  if (!container) return;

  const isApplicable = d('achievement_applicable');
  if (isApplicable === 'No') {
    container.innerHTML = `
      <div class="d-flex flex-column align-items-center p-4 text-center">
        <i class="fa-solid fa-trophy mb-2 fs-3 text-muted" style="opacity:0.3"></i>
        <div class="fw-bold text-muted">No specific achievements declared.</div>
        <div class="small text-muted opacity-75">Proceed to academic and professional certifications.</div>
      </div>`;
    return;
  }

  const name = d('achievement_name');
  const type = d('achievement_type');
  const notes = d('achievement_notes');

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-md-12">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Recognition Highlights</div>
            <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(16)"></i>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Achievement Title</div>
            <div class="subTitle" style="color: steelblue;">${esc(name)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Recognition Category</div>
            <div class="subTitle"><span class="badge bg-light text-dark border text-uppercase" style="font-size: 10px; letter-spacing: 0.5px;">${esc(type)}</span></div>
          </div>
        </div>
      </div>

      <div class="col-12 pt-3 border-top">
         <div class="d-flex align-items-center">
            <i class="fa-solid fa-award text-warning me-3 fs-5 opacity-75"></i>
            <div class="text-muted small">Award and recognition details officially verified for current onboarding profile.</div>
         </div>
      </div>
    </div>
  `;
}

function populateEmploymentCard(d, esc) {
  const container = document.getElementById('employmentDetailsContent');
  if (!container) return;

  const isApplicable = d('work_exp_applicable');
  if (isApplicable === 'No') {
    container.innerHTML = `
      <div class="d-flex flex-column align-items-center p-4 text-center">
        <i class="fa-solid fa-briefcase mb-2 fs-3 text-muted" style="opacity:0.3"></i>
        <div class="fw-bold text-muted">No previous employment history declared.</div>
        <div class="small text-muted opacity-75">Entering as a fresh candidate profile.</div>
      </div>`;
    return;
  }

  const org = d('emp_organization');
  const desig = d('emp_last_designation');
  const func = d('emp_functional_area');
  const loc = d('emp_location');
  const type = d('emp_experience_type');
  const from = d('emp_from');
  const to = d('emp_to');
  const code = d('emp_code');
  const salary = d('emp_salary_annum');

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-md-6">
        <div class="mb-4">
          <div class="text-uppercase small fw-bold text-muted letter-spacing-1 mb-3">Career Tenure & Organization</div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Current / Last Organization</div>
            <div class="subTitle" style="color: steelblue;">${esc(org)}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Last Designation</div>
            <div class="subTitle">${esc(desig)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Functional Area</div>
            <div class="subTitle small fw-normal">${esc(func)}</div>
          </div>
        </div>
      </div>
      <div class="col-md-6 border-start ps-md-4">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Operational Context</div>
            <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(19)"></i>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Service Location</div>
            <div class="subTitle">${esc(loc)}</div>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Experience Type</div>
            <div class="subTitle">${esc(type)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Tenure Period</div>
            <div class="subTitle small fw-normal">${esc(from)} — ${esc(to)}</div>
          </div>
        </div>
      </div>

    </div>
  `;
}

function populateMedicalCard(d, esc) {
  const container = document.getElementById('medicalDetailsContent');
  if (!container) return;

  const blood = d('med_bloodGroup');
  const height = d('med_height');
  const weight = d('med_weight');
  const eyeR = d('med_eyeRight');
  const eyeL = d('med_eyeLeft');
  const surgery = d('med_surgery');
  const hosp = d('med_hospitalization');

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-md-6">
        <div class="mb-4">
          <div class="text-uppercase small fw-bold text-muted letter-spacing-1 mb-3">Vital Statistics</div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Blood Group</div>
            <div class="subTitle" style="color: #dc3545;">${esc(blood)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Physical Build</div>
            <div class="subTitle small fw-normal">${esc(height)} cm / ${esc(weight)} kg</div>
          </div>
        </div>
      </div>
      <div class="col-md-6 border-start ps-md-4">
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="text-uppercase small fw-bold text-muted letter-spacing-1">Health Profile</div>
            <i class="fa-solid fa-pen-to-square" style="cursor: pointer; color: steelblue;" title="click to edit" onclick="goToStep(6)"></i>
          </div>
          <div class="info-field-row mb-3">
            <div class="info-field-label">Vision (Right/Left)</div>
            <div class="subTitle">${esc(eyeR)} / ${esc(eyeL)}</div>
          </div>
          <div class="info-field-row">
            <div class="info-field-label">Hospitalization History</div>
            <div class="subTitle small fw-normal">${esc(hosp)}</div>
          </div>
        </div>
      </div>

    </div>
  `;
}

// Initialize on load
document.addEventListener('DOMContentLoaded', buildSummary);
