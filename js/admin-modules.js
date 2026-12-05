/**
 * VarsityHub - Admin Modules Controller (admin-modules.js)
 * Implements complete CRUD interfaces, live-updating forms, auto-calculating BMI,
 * dynamic category stat schemas, schedule scoring with automatic standings recalculation,
 * manual standings overrides, and site configuration management.
 *
 * Visual Identity: Strict Bento Grid, Milk White (#F5F7F5) background,
 * Pure White (#FFFFFF) cards, Dark Green (#1E2E26) text/buttons, 0 glassmorphism, 0 drop-shadows.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.adminModules = window.VH.adminModules || {};

  // Internal module state
  let currentPeopleTab = 'athletes'; // 'athletes' | 'coaches'
  let currentRanksCategory = '';
  let currentStatsCategory = '';
  let activeAthleteFilter = { search: '', category: 'ALL', clearance: 'ALL' };
  let activeCoachFilter = { search: '', category: 'ALL', division: 'ALL' };
  let activeScheduleFilter = { category: 'ALL', division: 'ALL', status: 'ALL' };
  let activeNewsFilter = { search: '', category: 'ALL' };

  /**
   * Universal Toast Notification Pill
   */
  function showToast(message, type) {
    if (window.VH && window.VH.toast) {
      if (type === 'error') {
        return window.VH.toast.error('Error!', message);
      } else if (type === 'warning') {
        return window.VH.toast.warning('Warning!', message);
      }
      return window.VH.toast.success('Success!', message);
    }

    const existing = document.getElementById('vh-admin-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'vh-admin-toast';
    const isError = type === 'error';
    toast.className = `fixed bottom-8 right-8 z-50 px-6 py-3.5 rounded-full border text-sm font-semibold flex items-center gap-3 transition-all transform duration-200 ${
      isError 
        ? 'bg-[#D93829] text-white border-[#D93829]' 
        : 'bg-[#1E2E26] text-white border-[#1E2E26]'
    }`;
    toast.innerHTML = `
      <span>${isError ? '⚠️' : '✓'}</span>
      <span>${window.VH.utils.escapeHTML(message)}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
      if (toast && toast.parentNode) {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }
    }, 3500);
  }

  /**
   * Reusable File Browse Image Uploader (Offline-safe DataURL + Canvas Resize)
   */
  function bindFileImageUpload(fileInputId, textInputId, onUpdate) {
    const fileEl = document.getElementById(fileInputId);
    const textEl = document.getElementById(textInputId);
    if (!fileEl || !textEl || typeof fileEl.addEventListener !== 'function') return;

    fileEl.addEventListener('change', function(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        showToast('Please select a valid image file (PNG, JPG, WebP).', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = function(evt) {
        const rawDataUrl = evt.target.result;
        const img = new Image();
        img.onload = function() {
          try {
            const maxDim = 640;
            let w = img.width;
            let h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
              else { w = Math.round((w * maxDim) / h); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            const compressed = canvas.toDataURL('image/jpeg', 0.84);
            textEl.value = compressed;
            if (typeof onUpdate === 'function') onUpdate(compressed);
            showToast('Image loaded from file browser.');
          } catch (err) {
            textEl.value = rawDataUrl;
            if (typeof onUpdate === 'function') onUpdate(rawDataUrl);
            showToast('Image loaded from file browser.');
          }
        };
        img.onerror = function() {
          textEl.value = rawDataUrl;
          if (typeof onUpdate === 'function') onUpdate(rawDataUrl);
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Reusable Motion Brew VerifyFlow 3-Step Modal Wrapper
   */
  function launchVerifyFlowModal(cfg) {
    const useModal = Boolean(window.VH.admin && typeof window.VH.admin.openCrudModal === 'function');
    if (!useModal) return false;

    const subtitles = cfg.subtitles || [
      'Step 1: Core Configuration',
      'Step 2: Media & Details',
      'Step 3: Review & Publish',
      'Running verification checks...',
      'Verified & published to VarsityHub'
    ];
    const checks = cfg.checks || [
      'Validating Input Fields',
      'Syncing Institutional Records',
      'Updating Live Portal State'
    ];

    const bodyHtml = `
      <div class="vh-vf-header">
        <div>
          <span class="vh-pill-tag vh-pill-tag--green" style="margin-bottom:6px;">${window.VH.utils.escapeHTML(cfg.badge || 'VERIFY FLOW')}</span>
          <h3 class="text-2xl font-serif font-bold text-vh-dark" style="margin:2px 0 0 0;">${window.VH.utils.escapeHTML(cfg.title || 'Manage Record')}</h3>
          <p class="text-xs text-vh-muted" id="vfm-subtitle" style="margin-top:4px; transition:opacity 180ms ease;">${window.VH.utils.escapeHTML(subtitles[0])}</p>
        </div>
        <div class="vh-vf-status-circle" id="vfm-status-icon" aria-hidden="true">
          <span class="vh-vf-ring-pulse"></span>
          <svg id="vfm-icon-lock" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span id="vfm-icon-spin" class="vh-btn-spinner" style="display:none; border-color:rgba(14,129,64,0.25); border-top-color:#0e8140;"></span>
          <svg id="vfm-icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="display:none;"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
      </div>

      <div class="vh-vf-progress-row">
        <div class="vh-vf-segments" id="vfm-progress-bar">
          <div class="vh-vf-seg is-active" data-vfm-seg="1"><div class="vh-vf-seg-fill"></div></div>
          <div class="vh-vf-seg" data-vfm-seg="2"><div class="vh-vf-seg-fill"></div></div>
          <div class="vh-vf-seg" data-vfm-seg="3"><div class="vh-vf-seg-fill"></div></div>
        </div>
        <span class="text-[11px] font-bold text-vh-muted" id="vfm-step-caption">Step 1 of 3</span>
        <span class="vh-vf-timer" id="vfm-timer">00:00</span>
      </div>

      <div id="vfm-live-region" class="sr-only" aria-live="polite" style="position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0);"></div>

      <form id="${cfg.formId}" novalidate class="space-y-6" style="margin-top:14px;">
        <div class="vh-step-panel is-active" data-vfm-panel="1">${cfg.steps[0] || ''}</div>
        <div class="vh-step-panel" data-vfm-panel="2">${cfg.steps[1] || ''}</div>
        <div class="vh-step-panel" data-vfm-panel="3">${cfg.steps[2] || ''}</div>

        <div class="vh-step-panel" data-vfm-panel="4">
          <div class="vh-vf-checklist">
            <div class="vh-vf-check-highlight" id="vfm-check-highlight" style="top:8px;"></div>
            ${checks.map((c, idx) => `
              <div class="vh-vf-check-row">
                <span class="text-xs font-bold text-vh-dark">${idx + 1}. ${window.VH.utils.escapeHTML(c)}</span>
                <span class="vh-vf-check-badge" id="vfm-badge-${idx}">Queued</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="vh-step-panel" data-vfm-panel="5">
          <div class="vh-vf-complete-stage">
            <div class="vh-vf-seal-wrap">
              <span class="vh-vf-spark" style="--sx:-38px; --sy:-32px;"></span>
              <span class="vh-vf-spark" style="--sx:38px; --sy:-32px;"></span>
              <span class="vh-vf-spark" style="--sx:-42px; --sy:24px;"></span>
              <span class="vh-vf-spark" style="--sx:42px; --sy:24px;"></span>
              <span class="vh-vf-spark" style="--sx:0px; --sy:-44px;"></span>
              <svg class="vh-vf-seal" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1l2.4 2.1 3.1-.5 1.1 3 2.9 1.3-.3 3.1 2 2.4-2 2.4.3 3.1-2.9 1.3-1.1 3-3.1-.5L12 23l-2.4-2.1-3.1.5-1.1-3-2.9-1.3.3-3.1L.8 12l2-2.4-.3-3.1 2.9-1.3 1.1-3 3.1.5L12 1zm-1.2 14.2l5.2-5.2-1.4-1.4-3.8 3.8-1.8-1.8-1.4 1.4 3.2 3.2z"/>
              </svg>
            </div>
            <h4 class="text-xl font-serif font-bold text-vh-dark" id="vfm-complete-title">${window.VH.utils.escapeHTML(cfg.completeTitle || 'Saved & Verified')}</h4>
            <p class="text-xs text-vh-muted mt-1">${window.VH.utils.escapeHTML(cfg.completeDesc || 'All changes are now live across VarsityHub.')}</p>
            <button type="button" class="vh-vf-continue-btn" id="btn-vfm-continue">
              <svg class="vh-vf-countdown-ring" viewBox="0 0 18 18"><circle class="vh-vf-countdown-arc" cx="9" cy="9" r="7"/></svg>
              <span>Continue</span>
            </button>
          </div>
        </div>

        <div id="vfm-error-box" class="p-4 rounded-2xl bg-[#FEF2F2] border border-[#D93829] text-[#B91C1C] text-xs hidden"></div>

        <div class="flex justify-between items-center gap-3 pt-4 border-t border-vh-border-subtle" id="vfm-footer">
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-vfm-prev" style="display:none;">← Back</button>
          <div style="display:flex; align-items:center; gap:10px; margin-left:auto;">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-vfm-cancel">Cancel</button>
            <button type="button" class="vh-pill-btn text-xs" id="btn-vfm-next">Next Step →</button>
            <button type="submit" class="vh-pill-btn vh-save-btn text-xs" id="btn-vfm-submit" style="display:none;">
              <span>${window.VH.utils.escapeHTML(cfg.submitLabel || 'Verify & Save')}</span>
            </button>
          </div>
        </div>
      </form>
    `;

    window.VH.admin.openCrudModal({ bodyHtml });

    let step = 1;
    let sec = 0;
    const timerEl = document.getElementById('vfm-timer');
    const timerInt = setInterval(() => {
      sec++;
      if (timerEl) timerEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    }, 1000);

    const prevBtn = document.getElementById('btn-vfm-prev');
    const nextBtn = document.getElementById('btn-vfm-next');
    const subBtn = document.getElementById('btn-vfm-submit');
    const cancelBtn = document.getElementById('btn-vfm-cancel');
    const subEl = document.getElementById('vfm-subtitle');
    const capEl = document.getElementById('vfm-step-caption');
    const liveEl = document.getElementById('vfm-live-region');
    const errBox = document.getElementById('vfm-error-box');

    function setStep(s) {
      step = s;
      document.querySelectorAll(`#${cfg.formId} .vh-step-panel`).forEach(p => {
        p.classList.toggle('is-active', parseInt(p.getAttribute('data-vfm-panel'), 10) === step);
      });
      document.querySelectorAll('#vfm-progress-bar .vh-vf-seg').forEach(seg => {
        const n = parseInt(seg.getAttribute('data-vfm-seg'), 10);
        seg.classList.toggle('is-active', n === Math.min(3, step));
        seg.classList.toggle('is-done', n < step);
      });
      if (subEl && subtitles[step - 1]) subEl.textContent = subtitles[step - 1];
      if (capEl) capEl.textContent = step <= 3 ? `Step ${step} of 3` : (step === 4 ? 'Verifying...' : 'Verified');
      if (liveEl && subtitles[step - 1]) liveEl.textContent = subtitles[step - 1];
      const footer = document.getElementById('vfm-footer');
      if (footer) footer.style.display = step >= 4 ? 'none' : 'flex';
      if (prevBtn) prevBtn.style.display = step > 1 && step <= 3 ? 'inline-flex' : 'none';
      if (nextBtn) nextBtn.style.display = step < 3 ? 'inline-flex' : 'none';
      if (subBtn) subBtn.style.display = step === 3 ? 'inline-flex' : 'none';
    }

    const closeModal = () => {
      clearInterval(timerInt);
      window.VH.admin.closeCrudModal();
    };

    if (prevBtn) prevBtn.addEventListener('click', () => setStep(step - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => setStep(step + 1));
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    function showErrors(msg) {
      if (errBox) {
        errBox.textContent = msg;
        errBox.classList.remove('hidden');
      }
      showToast(msg, 'error');
    }

    function runVerifyFlow(onDone) {
      if (errBox) errBox.classList.add('hidden');
      setStep(4);
      const statusIcon = document.getElementById('vfm-status-icon');
      const lockIcon = document.getElementById('vfm-icon-lock');
      const spinIcon = document.getElementById('vfm-icon-spin');
      const checkIcon = document.getElementById('vfm-icon-check');
      const highlight = document.getElementById('vfm-check-highlight');
      if (statusIcon) statusIcon.classList.add('is-checking');
      if (lockIcon) lockIcon.style.display = 'none';
      if (spinIcon) spinIcon.style.display = 'inline-block';

      checks.forEach((_, idx) => {
        setTimeout(() => {
          if (highlight) highlight.style.top = (8 + idx * 54) + 'px';
          const badge = document.getElementById('vfm-badge-' + idx);
          if (badge) { badge.textContent = 'Checking'; badge.className = 'vh-vf-check-badge is-checking'; }
          setTimeout(() => {
            if (badge) { badge.textContent = 'Passed'; badge.className = 'vh-vf-check-badge is-passed'; }
          }, 240);
        }, 70 + idx * 310);
      });

      setTimeout(() => {
        clearInterval(timerInt);
        setStep(5);
        if (statusIcon) { statusIcon.classList.remove('is-checking'); statusIcon.classList.add('is-done'); }
        if (spinIcon) spinIcon.style.display = 'none';
        if (checkIcon) checkIcon.style.display = 'block';
        let closed = false;
        const finishAll = () => {
          if (closed) return;
          closed = true;
          closeModal();
          if (typeof onDone === 'function') onDone();
        };
        const contBtn = document.getElementById('btn-vfm-continue');
        if (contBtn) contBtn.addEventListener('click', finishAll);
        setTimeout(finishAll, 3200);
      }, 1080);
    }

    const formEl = document.getElementById(cfg.formId);
    if (formEl && typeof cfg.onSubmit === 'function') {
      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        cfg.onSubmit(formEl, runVerifyFlow, showErrors);
      });
    }

    if (typeof cfg.onMount === 'function') {
      cfg.onMount({ setStep, closeModal });
    }
    return true;
  }

  // =========================================================================
  // MODULE 1: MANAGE VIEWER PAGE (viewer-page)
  // =========================================================================
  window.VH.adminModules['viewer-page'] = function(mount) {
    const site = window.VH.records.site.get();
    const athletes = window.VH.records.athletes.list();

    mount.innerHTML = `
      <div class="space-y-6">
        
        <!-- ViewerPage Intro & Actions -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-vh-border-subtle">
            <div>
              <span class="vh-pill-tag mb-2">PUBLIC PORTAL CMS</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">Viewer Page Configuration</h2>
              <p class="text-xs text-vh-muted mt-1">Manage institutional branding, hero headlines, and featured star athletes for the public landing page.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2.5">
              <button type="button" class="vh-pill-btn text-xs" id="btn-viewer-page-wizard">
                <span>Step-by-Step Editor ✨</span>
              </button>
              <a href="../index.html" target="_blank" class="vh-pill-btn vh-pill-btn--outline text-xs">
                Preview Live Viewer Portal ↗
              </a>
            </div>
          </div>

          <form id="form-viewer-page" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">University / School Name *</label>
                <input type="text" id="vp-university-name" name="universityName" class="vh-input" value="${window.VH.utils.escapeHTML(site.universityName || '')}" required>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Athletics Department Title *</label>
                <input type="text" id="vp-dept-name" name="departmentName" class="vh-input" value="${window.VH.utils.escapeHTML(site.departmentName || '')}" required>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Navigation Logo Abbreviation *</label>
                <input type="text" id="vp-logo-text" name="logoText" class="vh-input" value="${window.VH.utils.escapeHTML(site.logoText || '')}" required>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Academic Season Label *</label>
                <input type="text" id="vp-season" name="season" class="vh-input" value="${window.VH.utils.escapeHTML(site.season || '2026-2027 Season')}" required>
              </div>

              <div class="md:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Hero Main Headline (H1) *</label>
                <input type="text" id="vp-hero-headline" name="heroHeadline" class="vh-input font-serif text-lg font-bold" value="${window.VH.utils.escapeHTML(site.heroHeadline || '')}" required>
                <p class="text-xs text-vh-muted mt-1">Rendered with editorial serif styling at the top of the viewer portal.</p>
              </div>

              <div class="md:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Hero Mission & Subtitle *</label>
                <textarea id="vp-hero-sub" name="heroSub" class="vh-textarea" rows="3" required>${window.VH.utils.escapeHTML(site.heroSub || '')}</textarea>
              </div>

              <div class="md:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Featured Star Athlete Spotlight</label>
                <select id="vp-featured-athlete" name="featuredAthleteId" class="vh-select">
                  <option value="">-- None (Default Showcase) --</option>
                  ${athletes.map(a => `
                    <option value="${a.id}" ${site.featuredAthleteId === a.id ? 'selected' : ''}>
                      ${window.VH.utils.escapeHTML(a.firstName + ' ' + a.lastName)} (#${a.jerseyNo} • ${a.categoryId.toUpperCase()} • ${a.position})
                    </option>
                  `).join('')}
                </select>
                <p class="text-xs text-vh-muted mt-1">Highlighted on the landing page Bento hero badge with live season metrics.</p>
              </div>

            </div>

            <div class="pt-6 border-t border-vh-border-subtle flex justify-end gap-3">
              <button type="submit" class="vh-pill-btn vh-save-btn" id="btn-save-viewer-page">
                <span>Save ViewerPage Settings</span>
              </button>
            </div>
          </form>
        </div>

        <!-- Live Preview Bento Card -->
        <div class="vh-card bg-[#F9FAF9] border border-vh-border rounded-bento p-8 shadow-none">
          <span class="text-xs uppercase font-bold tracking-wider text-vh-muted block mb-2">Live Theme Preview</span>
          <div class="p-8 bg-vh-card border border-vh-border rounded-2xl">
            <span class="vh-pill-tag mb-4">${window.VH.utils.escapeHTML(site.season || '2026-2027 SEASON')}</span>
            <h1 class="text-3xl font-serif font-bold text-vh-dark leading-tight mb-3">
              ${window.VH.utils.escapeHTML(site.heroHeadline || 'Pursuit of Athletic Excellence')}
            </h1>
            <p class="text-sm text-vh-muted max-w-2xl leading-relaxed">
              ${window.VH.utils.escapeHTML(site.heroSub || 'Empowering student-athletes through competitive spirit, discipline, and distinction.')}
            </p>
          </div>
        </div>

      </div>
    `;

    document.getElementById('form-viewer-page').addEventListener('submit', function(e) {
      e.preventDefault();
      const updated = {
        universityName: document.getElementById('vp-university-name').value.trim(),
        departmentName: document.getElementById('vp-dept-name').value.trim(),
        logoText: document.getElementById('vp-logo-text').value.trim(),
        season: document.getElementById('vp-season').value.trim(),
        heroHeadline: document.getElementById('vp-hero-headline').value.trim(),
        heroSub: document.getElementById('vp-hero-sub').value.trim(),
        featuredAthleteId: document.getElementById('vp-featured-athlete').value
      };

      const saveBtn = document.getElementById('btn-save-viewer-page');
      const finishSave = function() {
        window.VH.records.site.update(updated);
        showToast('ViewerPage settings successfully saved and published.');
        window.VH.adminModules['viewer-page'](mount);
      };
      if (window.VH.admin && typeof window.VH.admin.animateSaveButton === 'function') {
        window.VH.admin.animateSaveButton(saveBtn, finishSave);
      } else {
        finishSave();
      }
    });

    const wizardBtn = document.getElementById('btn-viewer-page-wizard');
    if (wizardBtn) {
      wizardBtn.addEventListener('click', function() {
        launchVerifyFlowModal({
          badge: 'PUBLIC PORTAL CMS',
          title: 'Edit Viewer Page Settings',
          formId: 'form-viewer-page-wizard',
          submitLabel: 'Verify & Publish Portal',
          completeTitle: 'Viewer Page Published',
          completeDesc: 'Institutional branding, hero headline, and featured spotlight are live.',
          subtitles: [
            'Step 1: Institutional Branding & Season',
            'Step 2: Hero Headline & Subtext',
            'Step 3: Spotlight Athlete Selection',
            'Verifying public portal configuration...',
            'Portal settings published'
          ],
          checks: ['Validating Branding & Season', 'Checking Hero Copy', 'Syncing Public Viewer Portal'],
          steps: [
            `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">University / Institution Name *</label><input type="text" id="vpw-univ" class="vh-input" value="${window.VH.utils.escapeHTML(site.universityName || '')}" required></div>
              <div><label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Athletics Department Name *</label><input type="text" id="vpw-dept" class="vh-input" value="${window.VH.utils.escapeHTML(site.departmentName || '')}" required></div>
              <div><label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Logo Abbreviation *</label><input type="text" id="vpw-logo" class="vh-input" maxlength="8" value="${window.VH.utils.escapeHTML(site.logoText || 'APEX')}" required></div>
              <div><label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Active Season Label *</label><input type="text" id="vpw-season" class="vh-input" value="${window.VH.utils.escapeHTML(site.season || '2026-2027 SEASON')}" required></div>
            </div>`,
            `<div class="space-y-4">
              <div><label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Main Hero Headline *</label><input type="text" id="vpw-headline" class="vh-input" value="${window.VH.utils.escapeHTML(site.heroHeadline || '')}" required></div>
              <div><label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Hero Subheadline Description *</label><textarea id="vpw-sub" rows="3" class="vh-textarea" required>${window.VH.utils.escapeHTML(site.heroSub || '')}</textarea></div>
            </div>`,
            `<div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Primary Spotlight Athlete</label>
              <select id="vpw-feat" class="vh-select">
                ${athletes.map(a => `<option value="${a.id}" ${site.featuredAthleteId === a.id ? 'selected' : ''}>${a.firstName} ${a.lastName} (#${a.jerseyNo} — ${a.position})</option>`).join('')}
              </select>
              <p class="text-xs text-vh-muted mt-2">Highlighted on the landing page Bento hero badge with live season metrics.</p>
            </div>`
          ],
          onSubmit: function(_formEl, runVerifyFlow) {
            const updated = {
              universityName: document.getElementById('vpw-univ').value.trim(),
              departmentName: document.getElementById('vpw-dept').value.trim(),
              logoText: document.getElementById('vpw-logo').value.trim(),
              season: document.getElementById('vpw-season').value.trim(),
              heroHeadline: document.getElementById('vpw-headline').value.trim(),
              heroSub: document.getElementById('vpw-sub').value.trim(),
              featuredAthleteId: document.getElementById('vpw-feat').value
            };
            window.VH.records.site.update(updated);
            showToast('ViewerPage settings successfully saved and published.');
            runVerifyFlow(() => window.VH.adminModules['viewer-page'](mount));
          }
        });
      });
    }
  };

  // =========================================================================
  // MODULE: MANAGE FEATURED PLAYERS (featured-players)
  // Manage homepage carousel cards, athlete selection from rosters, and game stats
  // =========================================================================
  window.VH.adminModules['featured-players'] = function(mount) {
    renderFeaturedPlayersModule(mount);
  };

  function renderFeaturedPlayersModule(mount) {
    const featuredList = (window.VH.records && window.VH.records.featuredPlayers)
      ? window.VH.records.featuredPlayers.listResolved()
      : [];
    const categories = (window.VH.records && window.VH.records.categories)
      ? window.VH.records.categories.list()
      : [];
    const athletes = (window.VH.records && window.VH.records.athletes)
      ? window.VH.records.athletes.list()
      : [];

    mount.innerHTML = `
      <div class="space-y-6">
        
        <!-- Module Header Card -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-vh-border-subtle">
            <div>
              <span class="vh-pill-tag mb-2">HOMEPAGE CAROUSEL CMS</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">Manage Featured Players</h2>
              <p class="text-xs text-vh-muted mt-1">Curate spotlight student-athletes for the public homepage carousel. Select athletes strictly from rosters by category and configure game performance metrics.</p>
            </div>
            <div class="flex items-center gap-3">
              <a href="../index.html" target="_blank" class="vh-pill-btn vh-pill-btn--outline text-xs">
                Live Viewer Portal ↗
              </a>
              <button type="button" class="vh-pill-btn vh-pill-btn--primary text-xs" id="btn-add-featured-player">
                ★ Feature Player from Rosters
              </button>
            </div>
          </div>

          <!-- Quick Summary Badges -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div class="p-4 rounded-xl bg-vh-bg border border-vh-border flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-vh-muted">Active in Carousel</span>
              <span class="text-xl font-bold text-vh-dark">${featuredList.length}</span>
            </div>
            <div class="p-4 rounded-xl bg-vh-bg border border-vh-border flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-vh-muted">Eligible Roster Athletes</span>
              <span class="text-xl font-bold text-vh-dark">${athletes.length}</span>
            </div>
            <div class="p-4 rounded-xl bg-vh-bg border border-vh-border flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-vh-muted">Display Format</span>
              <span class="text-xs font-bold text-[#52C872] bg-[#1E2E26] px-2.5 py-1 rounded-full">Unlimited Carousel (${featuredList.length} Active)</span>
            </div>
          </div>
        </div>

        <!-- Dynamic Form Container -->
        <div id="featured-player-form-container"></div>

        <!-- Current Featured Players Grid -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex justify-between items-center mb-6">
            <h3 class="text-lg font-serif font-bold text-vh-dark">Active Featured Carousel Cards (${featuredList.length})</h3>
            <span class="text-xs text-vh-muted">Cards appear on homepage carousel with smooth switching and game stats</span>
          </div>

          ${featuredList.length === 0 ? `
            <div class="p-12 text-center border-2 border-dashed border-vh-border rounded-xl">
              <div class="text-3xl mb-2">⭐</div>
              <h4 class="font-bold text-sm text-vh-dark mb-1">No Featured Players Selected</h4>
              <p class="text-xs text-vh-muted max-w-sm mx-auto mb-4">Select student-athletes from your active rosters to highlight their game performances on the viewer homepage.</p>
              <button type="button" class="vh-pill-btn vh-pill-btn--primary text-xs" onclick="window.VH.adminModules.openFeaturedPlayerForm()">
                Add First Featured Player
              </button>
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              ${featuredList.map((item, idx) => {
                const a = item.athlete || { firstName: 'Unknown', lastName: 'Athlete', jerseyNo: '?', position: 'Player' };
                const cat = item.category || { name: item.categoryId || 'Sport' };
                const stats = item.performanceStats || [];
                return `
                  <div class="vh-card bg-vh-bg border border-vh-border rounded-xl p-5 flex flex-col justify-between transition-transform hover:-translate-y-1">
                    <div>
                      <!-- Card Top Header -->
                      <div class="flex items-start justify-between gap-3 mb-4">
                        <div class="flex items-center gap-3">
                          <div class="w-10 h-10 rounded-lg bg-[#1E2E26] text-white flex items-center justify-center font-bold text-sm border-b-2 border-[#52C872]">
                            #${a.jerseyNo || '?'}
                          </div>
                          <div>
                            <div class="font-bold text-sm text-vh-dark leading-tight">${window.VH.utils.escapeHTML(a.firstName + ' ' + a.lastName)}</div>
                            <div class="text-[11px] font-semibold text-[#52C872]">${window.VH.utils.escapeHTML(a.position || 'Student-Athlete')}</div>
                          </div>
                        </div>
                        <span class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white border border-vh-border text-vh-dark">
                          ${window.VH.utils.escapeHTML(cat.name)}
                        </span>
                      </div>

                      <!-- Performance Box -->
                      <div class="p-3.5 rounded-xl bg-[#1E2E26] text-white mb-4">
                        <div class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#74DB8C] mb-1">
                          <span>★</span>
                          <span>${window.VH.utils.escapeHTML(item.performanceTitle || 'Game Performance')}</span>
                        </div>
                        <div class="text-xs font-semibold text-white/90 mb-2">
                          ${window.VH.utils.escapeHTML(item.performanceHighlight || 'Top Performer')}
                        </div>
                        <div class="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10 text-center">
                          ${stats.slice(0, 4).map(s => `
                            <div class="bg-white/5 rounded p-1">
                              <div class="text-[8px] uppercase tracking-wider text-white/60">${window.VH.utils.escapeHTML(s.label || '')}</div>
                              <div class="text-xs font-bold text-white">${window.VH.utils.escapeHTML(String(s.value || ''))}</div>
                            </div>
                          `).join('')}
                        </div>
                      </div>

                      ${item.quoteOrNotes ? `
                        <p class="text-[11px] text-gray-500 italic mb-4 line-clamp-2">"${window.VH.utils.escapeHTML(item.quoteOrNotes)}"</p>
                      ` : ''}
                    </div>

                    <!-- Actions -->
                    <div class="flex items-center justify-between pt-3 border-t border-vh-border-subtle">
                      <span class="text-[10px] font-bold uppercase text-gray-400">Slot #${idx + 1}</span>
                      <div class="flex items-center gap-2">
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-[11px] py-1 px-3" onclick="window.VH.adminModules.editFeaturedPlayer('${item.id}')">
                          Edit
                        </button>
                        <button type="button" class="vh-pill-btn bg-[#D93829] text-white border-[#D93829] text-[11px] py-1 px-3" onclick="window.VH.adminModules.deleteFeaturedPlayer('${item.id}')">
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

      </div>
    `;

    const addBtn = document.getElementById('btn-add-featured-player');
    if (addBtn && typeof addBtn.addEventListener === 'function') {
      addBtn.addEventListener('click', () => {
        openFeaturedPlayerForm(null, mount);
      });
    }
  }

  function openFeaturedPlayerForm(featId, mount) {
    const isEdit = Boolean(featId);
    const existing = isEdit ? window.VH.records.featuredPlayers.get(featId) : null;
    const categories = window.VH.records.categories.list();
    const athletes = window.VH.records.athletes.list();

    const container = document.getElementById('featured-player-form-container');
    if (!container) return;

    const initialCatId = existing ? (existing.categoryId || '') : (categories[0] ? categories[0].id : '');
    const initialAthId = existing ? (existing.athleteId || '') : '';

    const step1Html = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${athletes.length === 0 ? `
          <div class="md:col-span-2 p-4 rounded-xl border border-amber-300 bg-amber-50 text-xs text-amber-900">
            <strong>No roster athletes enrolled yet.</strong> Enroll a student-athlete in <em>Players &amp; Coaches</em> or import via <em>Import CSV Record</em> first before featuring a player.
          </div>
        ` : ''}
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">1. Select Sport Category *</label>
          <select id="feat-select-category" class="vh-select" required>
            ${categories.map(c => `<option value="${c.id}" ${c.id === initialCatId ? 'selected' : ''}>${window.VH.utils.escapeHTML(c.name)} (${window.VH.utils.escapeHTML(c.teamName)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">2. Select Player from Rosters *</label>
          <select id="feat-select-athlete" class="vh-select" required>
            <option value="">-- Choose Athlete from Roster --</option>
          </select>
        </div>
      </div>
      <div id="feat-player-performance-section" class="mt-4 ${initialAthId ? '' : 'hidden'}">
        <div id="feat-athlete-meta-card" class="p-4 rounded-xl bg-vh-bg border border-vh-border"></div>
      </div>
    `;

    const step2Html = `
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Performance Title / Headline *</label>
          <input type="text" id="feat-input-title" class="vh-input" placeholder="e.g. Conference Player of the Week" value="${existing ? window.VH.utils.escapeHTML(existing.performanceTitle || '') : ''}" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Game Performance Summary Highlight *</label>
          <input type="text" id="feat-input-highlight" class="vh-input" placeholder="e.g. 24.5 PPG • 7.8 APG • 48.6% FG" value="${existing ? window.VH.utils.escapeHTML(existing.performanceHighlight || '') : ''}" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Clutch Game Notes or Coach Quote</label>
          <textarea id="feat-input-quote" class="vh-textarea" rows="2" placeholder="Recorded 34 points and 8 assists against Metro State with 3 clutch fourth-quarter steals.">${existing ? window.VH.utils.escapeHTML(existing.quoteOrNotes || '') : ''}</textarea>
        </div>
      </div>
    `;

    const step3Html = `
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Key Game Performance Stats (Pills)</label>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${[0, 1, 2, 3].map(idx => `
            <div class="p-3 rounded-lg border border-vh-border bg-white">
              <input type="text" id="feat-stat-lbl-${idx + 1}" class="vh-input text-xs uppercase mb-1" placeholder="Stat ${idx + 1}" value="${existing && existing.performanceStats && existing.performanceStats[idx] ? window.VH.utils.escapeHTML(existing.performanceStats[idx].label) : ''}">
              <input type="text" id="feat-stat-val-${idx + 1}" class="vh-input font-bold" placeholder="Value" value="${existing && existing.performanceStats && existing.performanceStats[idx] ? window.VH.utils.escapeHTML(existing.performanceStats[idx].value) : ''}">
            </div>
          `).join('')}
        </div>
      </div>
    `;

    launchVerifyFlowModal({
      badge: isEdit ? 'CAROUSEL SPOTLIGHT' : 'UNLIMITED CAROUSEL CMS',
      title: isEdit ? 'Edit Featured Player Performance' : 'Feature Player on Viewer Homepage',
      formId: 'form-featured-player',
      submitLabel: isEdit ? 'Verify & Update Spotlight' : 'Verify & Publish to Carousel',
      completeTitle: isEdit ? 'Spotlight Updated' : 'Published to Homepage Carousel',
      completeDesc: 'Featured player card is live in the unlimited homepage carousel.',
      subtitles: [
        'Step 1: Select Sport Category & Roster Player',
        'Step 2: Spotlight Headline & Game Quote',
        'Step 3: Performance Stat Pills & Publish',
        'Verifying player spotlight & carousel sync...',
        'Featured player card published'
      ],
      checks: ['Verifying Roster Athlete', 'Formatting Performance Metrics', 'Publishing to Homepage Carousel'],
      steps: [step1Html, step2Html, step3Html],
      onMount: function() {
        const catSelect = document.getElementById('feat-select-category');
        const athSelect = document.getElementById('feat-select-athlete');
        const perfSection = document.getElementById('feat-player-performance-section');
        const metaCard = document.getElementById('feat-athlete-meta-card');

        function populateAthletes(catId, selectedAthId) {
          const filteredAth = athletes.filter(a => a.categoryId === catId);
          athSelect.innerHTML = `<option value="">-- Choose Athlete from Roster (${filteredAth.length} available) --</option>` +
            filteredAth.map(a => `
              <option value="${a.id}" ${a.id === selectedAthId ? 'selected' : ''}>
                ${a.jerseyNo ? '#' + a.jerseyNo + ' ' : ''}${window.VH.utils.escapeHTML(a.firstName + ' ' + a.lastName)} (${window.VH.utils.escapeHTML(a.position || 'Player')})
              </option>
            `).join('');
        }

        function updateAthleteMeta(athId) {
          if (!athId) { perfSection.classList.add('hidden'); metaCard.innerHTML = ''; return; }
          const ath = athletes.find(a => a.id === athId);
          if (!ath) { perfSection.classList.add('hidden'); metaCard.innerHTML = ''; return; }
          perfSection.classList.remove('hidden');
          const cat = categories.find(c => c.id === ath.categoryId) || { name: 'Sport' };
          metaCard.innerHTML = `
            <div class="flex items-center justify-between gap-4">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-[#1E2E26] text-white flex items-center justify-center font-bold text-lg flex-shrink-0">#${ath.jerseyNo || '?'}</div>
                <div>
                  <div class="text-base font-bold text-vh-dark leading-tight">${window.VH.utils.escapeHTML(ath.firstName + ' ' + ath.lastName)}</div>
                  <div class="text-xs text-gray-500 font-semibold mt-0.5">${window.VH.utils.escapeHTML(cat.name)} • ${window.VH.utils.escapeHTML(ath.position || 'Student-Athlete')} • ${window.VH.utils.escapeHTML(ath.yearLevel || 'Varsity')}</div>
                </div>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold text-[#52C872] bg-[#1E2E26]">✓ Roster Verified</span>
            </div>
          `;
          if (!isEdit) {
            const titleInput = document.getElementById('feat-input-title');
            const highlightInput = document.getElementById('feat-input-highlight');
            const quoteInput = document.getElementById('feat-input-quote');
            if (!titleInput.value) titleInput.value = `${ath.position || 'Varsity'} Key Performer & Playmaker`;
            if (ath.stats && typeof ath.stats === 'object') {
              const keys = Object.keys(ath.stats);
              [0, 1, 2, 3].forEach(i => {
                const l = document.getElementById('feat-stat-lbl-' + (i + 1));
                const v = document.getElementById('feat-stat-val-' + (i + 1));
                if (keys[i] && l && v && !l.value) { l.value = keys[i].toUpperCase(); v.value = String(ath.stats[keys[i]]); }
              });
              if (!highlightInput.value) highlightInput.value = keys.map(k => `${ath.stats[k]} ${k.toUpperCase()}`).join(' • ');
            } else if (!highlightInput.value) {
              highlightInput.value = '18 Games • 9.4 Rating • +24 Efficiency';
            }
            if (!quoteInput.value) quoteInput.value = ath.bio || 'Outstanding clutch execution and varsity leadership in conference fixtures.';
          }
        }

        if (catSelect && athSelect) {
          populateAthletes(initialCatId, initialAthId);
          if (initialAthId) updateAthleteMeta(initialAthId);
          catSelect.addEventListener('change', (e) => { populateAthletes(e.target.value, ''); updateAthleteMeta(''); });
          athSelect.addEventListener('change', (e) => updateAthleteMeta(e.target.value));
        }
      },
      onSubmit: function(_formEl, runVerifyFlow, showErrors) {
        const athId = document.getElementById('feat-select-athlete').value;
        const catId = document.getElementById('feat-select-category').value;
        if (!athId) { showErrors('Please select a player from the roster.'); return; }
        const statsArray = [1, 2, 3, 4].map(n => ({
          label: document.getElementById('feat-stat-lbl-' + n).value.trim(),
          value: document.getElementById('feat-stat-val-' + n).value.trim()
        })).filter(s => s.label && s.value);

        const data = {
          athleteId: athId,
          categoryId: catId,
          performanceTitle: document.getElementById('feat-input-title').value.trim() || 'Top Performer',
          performanceHighlight: document.getElementById('feat-input-highlight').value.trim() || 'Game Performance',
          performanceStats: statsArray,
          quoteOrNotes: document.getElementById('feat-input-quote').value.trim(),
          active: true
        };

        if (isEdit) {
          window.VH.records.featuredPlayers.update(featId, data);
          showToast('Featured player performance updated successfully.');
        } else {
          window.VH.records.featuredPlayers.create(data);
          showToast('Player featured on homepage carousel successfully.');
        }
        runVerifyFlow(() => renderFeaturedPlayersModule(mount));
      }
    });
  }

  window.VH.adminModules.editFeaturedPlayer = function(id) {
    const mount = document.getElementById('admin-main-mount');
    if (mount) {
      openFeaturedPlayerForm(id, mount);
      if (typeof window.scrollTo === 'function') window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  window.VH.adminModules.deleteFeaturedPlayer = function(id) {
    const item = window.VH.records.featuredPlayers.get(id);
    if (!item) return;
    const athlete = (window.VH.records.athletes && window.VH.records.athletes.get(item.athleteId)) || { firstName: 'Featured', lastName: 'Player' };

    window.VH.admin.confirmDelete(
      `Remove ${athlete.firstName} ${athlete.lastName} from Featured?`,
      `Are you sure you want to remove this player from the public homepage carousel? The athlete will remain in the varsity roster.`,
      function() {
        window.VH.records.featuredPlayers.delete(id);
        showToast(`${athlete.firstName} ${athlete.lastName} removed from Featured.`);
        const mount = document.getElementById('admin-main-mount');
        if (mount) renderFeaturedPlayersModule(mount);
      }
    );
  };

  window.VH.adminModules.openFeaturedPlayerForm = function() {
    const mount = document.getElementById('admin-main-mount');
    if (mount) {
      openFeaturedPlayerForm(null, mount);
      if (typeof window.scrollTo === 'function') window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  // =========================================================================
  // MODULE 2: PLAYERS & COACHES (people)
  // =========================================================================
  window.VH.adminModules['people'] = function(mount) {
    renderPeopleModule(mount);
  };

  window.VH.adminModules.switchPeopleTab = function(tab, mount) {
    currentPeopleTab = tab === 'coaches' ? 'coaches' : 'athletes';
    const targetMount = mount || document.getElementById('admin-main-mount');
    if (targetMount) renderPeopleModule(targetMount);
  };

  function renderPeopleModule(mount) {
    const athletes = window.VH.records.athletes.list();
    const coaches = window.VH.records.coaches.list();
    const categories = window.VH.records.categories.list();
    const today = new Date().toISOString().split('T')[0];

    mount.innerHTML = `
      <div class="space-y-6">

        <!-- Top Header & Tabs -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div class="flex items-center gap-3">
              <button 
                type="button" 
                id="btn-tab-athletes"
                class="vh-pill-btn text-xs ${currentPeopleTab === 'athletes' ? '' : 'vh-pill-btn--outline'}"
              >
                <span>Student Athletes (${athletes.length})</span>
              </button>
              <button 
                type="button" 
                id="btn-tab-coaches"
                class="vh-pill-btn text-xs ${currentPeopleTab === 'coaches' ? '' : 'vh-pill-btn--outline'}"
              >
                <span>Coaching Staff (${coaches.length})</span>
              </button>
            </div>
            <div>
              <button type="button" id="btn-add-person" class="vh-pill-btn text-xs">
                <span>+ Add ${currentPeopleTab === 'athletes' ? 'Student Athlete' : 'Coach'}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Mount for Modal / Form Drawer -->
        <div id="people-form-container"></div>

        <!-- People Content Mount -->
        <div id="people-content-container">
          ${currentPeopleTab === 'athletes' 
            ? renderAthletesTable(athletes, categories, today) 
            : renderCoachesTable(coaches, categories)}
        </div>

      </div>
    `;

    // Tab bindings
    document.getElementById('btn-tab-athletes').addEventListener('click', () => {
      currentPeopleTab = 'athletes';
      renderPeopleModule(mount);
    });
    document.getElementById('btn-tab-coaches').addEventListener('click', () => {
      currentPeopleTab = 'coaches';
      renderPeopleModule(mount);
    });

    // Add button
    document.getElementById('btn-add-person').addEventListener('click', () => {
      if (currentPeopleTab === 'athletes') {
        openAthleteForm(null, mount);
      } else {
        openCoachForm(null, mount);
      }
    });

    // Bind Filter handlers
    bindPeopleFilters(mount);
  }

  function renderAthletesTable(athletes, categories, today) {
    let filtered = athletes;

    if (activeAthleteFilter.search) {
      const q = activeAthleteFilter.search.toLowerCase();
      filtered = filtered.filter(a => 
        (a.firstName + ' ' + a.lastName).toLowerCase().includes(q) ||
        String(a.jerseyNo).includes(q) ||
        (a.position || '').toLowerCase().includes(q)
      );
    }

    if (activeAthleteFilter.category !== 'ALL') {
      filtered = filtered.filter(a => a.categoryId === activeAthleteFilter.category);
    }

    if (activeAthleteFilter.clearance !== 'ALL') {
      filtered = filtered.filter(a => {
        const clr = window.VH.services.clearance.getClearance(a, today);
        return clr.status === activeAthleteFilter.clearance;
      });
    }

    return `
      <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none space-y-6">
        
        <!-- Filter Bar -->
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div class="sm:col-span-5">
            <input 
              type="text" 
              id="filter-athlete-search" 
              placeholder="Search athlete name, jersey, or position..." 
              value="${window.VH.utils.escapeHTML(activeAthleteFilter.search)}"
              class="vh-input text-xs py-2.5"
            >
          </div>
          <div class="sm:col-span-4">
            <select id="filter-athlete-category" class="vh-select text-xs py-2.5">
              <option value="ALL">All Athletic Disciplines (${categories.length})</option>
              ${categories.map(c => `
                <option value="${c.id}" ${activeAthleteFilter.category === c.id ? 'selected' : ''}>
                  ${window.VH.utils.escapeHTML(c.name)} (${c.teamName})
                </option>
              `).join('')}
            </select>
          </div>
          <div class="sm:col-span-3">
            <select id="filter-athlete-clearance" class="vh-select text-xs py-2.5">
              <option value="ALL">All Medical Statuses</option>
              <option value="Cleared" ${activeAthleteFilter.clearance === 'Cleared' ? 'selected' : ''}>Cleared Only</option>
              <option value="Pending" ${activeAthleteFilter.clearance === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="Injured" ${activeAthleteFilter.clearance === 'Injured' ? 'selected' : ''}>Injured</option>
              <option value="Expired" ${activeAthleteFilter.clearance === 'Expired' ? 'selected' : ''}>Expired</option>
            </select>
          </div>
        </div>

        <!-- Athlete Roster Table -->
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-vh-border-subtle text-xs uppercase font-bold tracking-wider text-vh-muted">
                <th class="py-3 px-4">Athlete</th>
                <th class="py-3 px-4">Discipline</th>
                <th class="py-3 px-4">Position</th>
                <th class="py-3 px-4">Physique / BMI</th>
                <th class="py-3 px-4">Clearance</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-vh-border-subtle">
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="6" class="py-8 text-center text-vh-muted">
                    No athlete records match the selected criteria.
                  </td>
                </tr>
              ` : filtered.map(a => {
                const bmiEval = window.VH.services.bmi.evaluate(a.weightKg, a.heightCm);
                const clr = window.VH.services.clearance.getClearance(a, today);
                const cat = categories.find(c => c.id === a.categoryId) || { name: a.categoryId };

                let clrClass = 'bg-[#F9FAF9] text-vh-muted border-vh-border-subtle';
                if (clr.isCleared) {
                  clrClass = 'bg-vh-dark text-white border-vh-dark';
                } else if (clr.status === 'Injured') {
                  clrClass = 'bg-[#D93829] text-white border-[#D93829]';
                } else if (clr.status === 'Pending' || clr.status === 'Expired') {
                  clrClass = 'bg-[#E3A008] text-white border-[#E3A008]';
                }

                return `
                  <tr class="hover:bg-[#F9FAF9] transition-colors">
                    <td class="py-4 px-4">
                      <div class="flex items-center gap-3">
                        <div class="vh-player-avatar vh-player-avatar-sm">
                          ${a.photo ? `
                            <img src="${a.photo}" alt="${a.firstName} ${a.lastName}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                            <div class="vh-player-avatar-fallback hidden text-xs">${a.firstName[0]}${a.lastName[0]}</div>
                          ` : `
                            <div class="vh-player-avatar-fallback text-xs">${a.firstName[0]}${a.lastName[0]}</div>
                          `}
                        </div>
                        <div>
                          <div class="font-bold text-vh-dark">${window.VH.utils.escapeHTML(a.firstName + ' ' + a.lastName)}</div>
                          <div class="text-xs text-vh-muted">#${a.jerseyNo} • ${a.heightCm} cm • ${a.yearLevel || 'Student-Athlete'}</div>
                        </div>
                      </div>
                    </td>
                    <td class="py-4 px-4 font-semibold text-xs">
                      <div>${window.VH.utils.escapeHTML(cat.name)}</div>
                      <div class="text-[11px] font-bold text-[#14532D]">${window.VH.utils.escapeHTML(a.division || (a.gender === 'Female' ? "Women's" : (a.gender === 'Male' ? "Men's" : (cat.genderDivision || cat.gender || "Men's"))))}</div>
                    </td>
                    <td class="py-4 px-4 text-xs">
                      ${window.VH.utils.escapeHTML(a.position || '—')}
                    </td>
                    <td class="py-4 px-4 text-xs">
                      <div>${a.heightCm} cm / ${a.weightKg} kg</div>
                      <div class="mt-1">
                        <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border border-vh-border-subtle ${
                          bmiEval.category === 'Normal' ? 'bg-[#F0FDF4] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }">
                          BMI ${bmiEval.bmi || '—'} (${bmiEval.category})
                        </span>
                      </div>
                    </td>
                    <td class="py-4 px-4">
                      <span class="inline-block px-3 py-1 rounded-full text-xs font-bold border ${clrClass}">
                        ${clr.status}
                      </span>
                      ${!clr.isCleared ? `<div class="text-[10px] text-vh-muted mt-1 max-w-[160px] truncate" title="${clr.reason}">${clr.reason}</div>` : ''}
                    </td>
                    <td class="py-4 px-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs py-1 px-3" onclick="window.VH.adminModules.editAthlete('${a.id}')">
                          Edit
                        </button>
                        <button type="button" class="vh-pill-btn bg-[#D93829] text-white border-[#D93829] text-xs py-1 px-3" onclick="window.VH.adminModules.deleteAthlete('${a.id}')">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

      </div>
    `;
  }

  function renderCoachesTable(coaches, categories) {
    let filtered = coaches;

    if (activeCoachFilter.search) {
      const q = activeCoachFilter.search.toLowerCase();
      filtered = filtered.filter(c => 
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.title || '').toLowerCase().includes(q)
      );
    }

    if (activeCoachFilter.category !== 'ALL') {
      filtered = filtered.filter(c => c.categoryId === activeCoachFilter.category);
    }
    if (activeCoachFilter.division && activeCoachFilter.division !== 'ALL') {
      filtered = filtered.filter(c => String(c.division || 'All').toLowerCase() === activeCoachFilter.division.toLowerCase());
    }

    const divisionCoverageRows = [];
    categories.forEach(cat => {
      const gStr = String(cat.genderDivision || cat.gender || '');
      const hasM = /\bmen'?s?\b/i.test(gStr);
      const hasW = /\bwomen'?s?\b/i.test(gStr);
      const isCoed = /co-?ed/i.test(gStr);
      const divs = (hasM && hasW) || isCoed ? ["Men's", "Women's"] : [hasW ? "Women's" : "Men's"];
      divs.forEach(divLbl => {
        const assigned = coaches.filter(ch => {
          if (ch.categoryId !== cat.id || ch.active === false) return false;
          const chDiv = ch.division || ch.genderDivision || '';
          if (!chDiv || chDiv === 'All' || /co-?ed/i.test(chDiv)) return true;
          return String(chDiv).toLowerCase() === divLbl.toLowerCase();
        });
        divisionCoverageRows.push({
          sport: cat.name,
          division: divLbl,
          coaches: assigned
        });
      });
    });

    return `
      <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none space-y-6">
        
        <!-- Sport & Division Coach Coverage Summary -->
        <div class="border border-vh-border bg-[#F8FAFC] p-5" id="admin-coach-division-coverage">
          <div class="text-xs font-bold uppercase tracking-wider text-vh-dark mb-3">Coaching Staff Assignment by Sport &amp; Division</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            ${divisionCoverageRows.map(row => `
              <div class="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-vh-border text-xs">
                <span class="font-bold text-vh-dark">${window.VH.utils.escapeHTML(row.sport)} (${window.VH.utils.escapeHTML(row.division)})</span>
                ${row.coaches.length > 0
                  ? `<span class="font-bold text-[#14532D]">${window.VH.utils.escapeHTML(row.coaches.map(m => m.name).join(', '))}</span>`
                  : `<span class="font-semibold text-[#B45309]">No coach assigned</span>`}
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div class="sm:col-span-6">
            <input 
              type="text" 
              id="filter-coach-search" 
              placeholder="Search coach by name, email, or role..." 
              value="${window.VH.utils.escapeHTML(activeCoachFilter.search)}"
              class="vh-input text-xs py-2.5"
            >
          </div>
          <div class="sm:col-span-3">
            <select id="filter-coach-category" class="vh-select text-xs py-2.5">
              <option value="ALL">All Disciplines</option>
              ${categories.map(c => `
                <option value="${c.id}" ${activeCoachFilter.category === c.id ? 'selected' : ''}>
                  ${window.VH.utils.escapeHTML(c.name)}
                </option>
              `).join('')}
            </select>
          </div>
          <div class="sm:col-span-3">
            <select id="filter-coach-division" class="vh-select text-xs py-2.5">
              <option value="ALL">All Divisions</option>
              <option value="Men's" ${activeCoachFilter.division === "Men's" ? 'selected' : ''}>Men's Division</option>
              <option value="Women's" ${activeCoachFilter.division === "Women's" ? 'selected' : ''}>Women's Division</option>
              <option value="Co-Ed" ${activeCoachFilter.division === 'Co-Ed' ? 'selected' : ''}>Co-Ed</option>
            </select>
          </div>
        </div>

        <!-- Coach Roster Table -->
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-vh-border-subtle text-xs uppercase font-bold tracking-wider text-vh-muted">
                <th class="py-3 px-4">Coach</th>
                <th class="py-3 px-4">Assigned Discipline</th>
                <th class="py-3 px-4">Title / Role</th>
                <th class="py-3 px-4">Contact</th>
                <th class="py-3 px-4">Office & Exp</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-vh-border-subtle">
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="6" class="py-8 text-center text-vh-muted">
                    No coaches found matching criteria.
                  </td>
                </tr>
              ` : filtered.map(c => {
                const cat = categories.find(cat => cat.id === c.categoryId) || { name: c.categoryId || 'General' };
                return `
                  <tr class="hover:bg-[#F9FAF9] transition-colors">
                    <td class="py-4 px-4 font-bold text-vh-dark">
                      ${window.VH.utils.escapeHTML(c.name)}
                    </td>
                    <td class="py-4 px-4 text-xs font-semibold">
                      <div>${window.VH.utils.escapeHTML(cat.name)}</div>
                      <div class="text-[11px] font-bold text-[#14532D]">${window.VH.utils.escapeHTML(c.division || c.genderDivision || 'Unassigned Division')}</div>
                    </td>
                    <td class="py-4 px-4 text-xs">
                      ${window.VH.utils.escapeHTML(c.title || 'Head Coach')}
                    </td>
                    <td class="py-4 px-4 text-xs">
                      <div>${window.VH.utils.escapeHTML(c.email || '—')}</div>
                      <div class="text-vh-muted">${window.VH.utils.escapeHTML(c.phone || '')}</div>
                    </td>
                    <td class="py-4 px-4 text-xs">
                      <div>${window.VH.utils.escapeHTML(c.office || 'Athletics Complex')}</div>
                      <div class="text-vh-muted">${c.experience || '—'} yrs exp</div>
                    </td>
                    <td class="py-4 px-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs py-1 px-3" onclick="window.VH.athleteIdCard && window.VH.athleteIdCard.openCoachIdCardModal('${c.id}')">
                          ID Card
                        </button>
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs py-1 px-3" onclick="window.VH.adminModules.editCoach('${c.id}')">
                          Edit
                        </button>
                        <button type="button" class="vh-pill-btn bg-[#D93829] text-white border-[#D93829] text-xs py-1 px-3" onclick="window.VH.adminModules.deleteCoach('${c.id}')">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

      </div>
    `;
  }

  function bindPeopleFilters(mount) {
    if (currentPeopleTab === 'athletes') {
      const search = document.getElementById('filter-athlete-search');
      const cat = document.getElementById('filter-athlete-category');
      const clr = document.getElementById('filter-athlete-clearance');

      if (search) {
        search.addEventListener('input', (e) => {
          activeAthleteFilter.search = e.target.value;
          const container = document.getElementById('people-content-container');
          if (container) {
            container.innerHTML = renderAthletesTable(
              window.VH.records.athletes.list(), 
              window.VH.records.categories.list(), 
              new Date().toISOString().split('T')[0]
            );
          }
        });
      }
      if (cat) {
        cat.addEventListener('change', (e) => {
          activeAthleteFilter.category = e.target.value;
          const container = document.getElementById('people-content-container');
          if (container) {
            container.innerHTML = renderAthletesTable(
              window.VH.records.athletes.list(), 
              window.VH.records.categories.list(), 
              new Date().toISOString().split('T')[0]
            );
          }
        });
      }
      if (clr) {
        clr.addEventListener('change', (e) => {
          activeAthleteFilter.clearance = e.target.value;
          const container = document.getElementById('people-content-container');
          if (container) {
            container.innerHTML = renderAthletesTable(
              window.VH.records.athletes.list(), 
              window.VH.records.categories.list(), 
              new Date().toISOString().split('T')[0]
            );
          }
        });
      }
    } else {
      const search = document.getElementById('filter-coach-search');
      const cat = document.getElementById('filter-coach-category');
      const divSel = document.getElementById('filter-coach-division');
      const refreshCoaches = () => {
        const container = document.getElementById('people-content-container');
        if (container) {
          container.innerHTML = renderCoachesTable(
            window.VH.records.coaches.list(),
            window.VH.records.categories.list()
          );
        }
      };
      if (search) {
        search.addEventListener('input', (e) => {
          activeCoachFilter.search = e.target.value;
          refreshCoaches();
        });
      }
      if (cat) {
        cat.addEventListener('change', (e) => {
          activeCoachFilter.category = e.target.value;
          refreshCoaches();
        });
      }
      if (divSel) {
        divSel.addEventListener('change', (e) => {
          activeCoachFilter.division = e.target.value;
          refreshCoaches();
        });
      }
    }
  }

  // --- Athlete Create & Edit Form with LIVE AUTO-CALCULATING BMI ---
  function openAthleteForm(athleteId, mount) {
    const isEdit = Boolean(athleteId);
    const athlete = isEdit ? window.VH.records.athletes.get(athleteId) : {
      firstName: '',
      lastName: '',
      categoryId: window.VH.records.categories.list()[0]?.id || 'basketball',
      jerseyNo: '',
      position: '',
      yearLevel: 'Freshman',
      dateOfBirth: '2005-01-15',
      heightCm: 180,
      weightKg: 75,
      status: 'Active',
      clearanceState: 'Cleared',
      validUntil: new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
      injuredUntil: '',
      stats: {}
    };

    const categories = window.VH.records.categories.list();
    const container = document.getElementById('people-form-container');
    const useModal = Boolean(window.VH.admin && typeof window.VH.admin.openCrudModal === 'function');
    if (!useModal && !container) return;

    // Helper to render dynamic category stats inputs
    function buildStatsInputs(catId, currentStats) {
      const schema = window.VH.services.stats.getSchema(catId);
      if (!schema || schema.length === 0) {
        return '<p class="text-xs text-vh-muted">No custom metrics configured for this sport.</p>';
      }
      return `
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          ${schema.map(f => {
            const val = currentStats && currentStats[f.key] !== undefined ? currentStats[f.key] : '';
            return `
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">
                  ${window.VH.utils.escapeHTML(f.label)} ${f.unit ? `(${f.unit})` : ''}
                </label>
                <input 
                  type="number" 
                  name="stat_${f.key}" 
                  class="vh-input text-xs stat-input-field" 
                  data-stat-key="${f.key}"
                  step="${f.step || 'any'}"
                  min="${f.min !== undefined ? f.min : ''}"
                  max="${f.max !== undefined ? f.max : ''}"
                  value="${val}"
                >
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    const formBodyHtml = `
      <!-- VerifyFlow Header: Title, Rolling Subtitle, Round Status Icon -->
      <div class="vh-vf-header">
        <div>
          <span class="vh-pill-tag vh-pill-tag--green" style="margin-bottom:6px;">${isEdit ? 'ATHLETE VERIFICATION' : 'VERIFY FLOW ENROLLMENT'}</span>
          <h3 class="text-2xl font-serif font-bold text-vh-dark" style="margin:2px 0 0 0;">
            ${isEdit ? `Edit Athlete: ${window.VH.utils.escapeHTML(athlete.firstName)} ${window.VH.utils.escapeHTML(athlete.lastName)}` : 'Add New Student Athlete'}
          </h3>
          <p class="text-xs text-vh-muted" id="vf-subtitle" style="margin-top:4px; transition:opacity 180ms ease;">
            Step 1: Identity & Varsity Roster Assignment
          </p>
        </div>
        <div class="vh-vf-status-circle" id="vf-status-icon" aria-hidden="true">
          <span class="vh-vf-ring-pulse"></span>
          <svg id="vf-icon-lock" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span id="vf-icon-spin" class="vh-btn-spinner" style="display:none; border-color:rgba(14,129,64,0.25); border-top-color:#0e8140;"></span>
          <svg id="vf-icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="display:none;"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
      </div>

      <!-- Three-Segment Pill Progress Bar + Step Caption + Rolling mm:ss Timer -->
      <div class="vh-vf-progress-row">
        <div class="vh-vf-segments" id="vf-progress-bar">
          <div class="vh-vf-seg is-active" data-vf-seg="1"><div class="vh-vf-seg-fill"></div></div>
          <div class="vh-vf-seg" data-vf-seg="2"><div class="vh-vf-seg-fill"></div></div>
          <div class="vh-vf-seg" data-vf-seg="3"><div class="vh-vf-seg-fill"></div></div>
        </div>
        <span class="text-[11px] font-bold text-vh-muted" id="vf-step-caption">Step 1 of 3</span>
        <span class="vh-vf-timer" id="vf-timer">00:00</span>
      </div>

      <div id="vf-live-region" class="sr-only" aria-live="polite" style="position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0);"></div>

      <form id="form-athlete" class="space-y-6" style="margin-top:14px;">
        <!-- STEP 1: IDENTITY & TEAM -->
        <div class="vh-step-panel is-active" data-step-panel="1">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">First Name *</label>
              <input type="text" name="firstName" class="vh-input" value="${window.VH.utils.escapeHTML(athlete.firstName)}" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Last Name *</label>
              <input type="text" name="lastName" class="vh-input" value="${window.VH.utils.escapeHTML(athlete.lastName)}" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Sports Category / Discipline *</label>
              <select name="categoryId" id="athlete-form-category" class="vh-select" required>
                ${categories.map(c => `
                  <option value="${c.id}" ${athlete.categoryId === c.id ? 'selected' : ''}>
                    ${window.VH.utils.escapeHTML(c.name)} (${c.teamName})
                  </option>
                `).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Athlete Division *</label>
              ${(() => {
                const resolvedAthDiv = athlete.division || (athlete.gender && String(athlete.gender).toLowerCase() === 'female' ? "Women's" : (athlete.gender && String(athlete.gender).toLowerCase() === 'male' ? "Men's" : "Men's"));
                return `
                  <select name="division" id="athlete-form-division" class="vh-select" required>
                    <option value="Men's" ${resolvedAthDiv === "Men's" ? 'selected' : ''}>Men's Division</option>
                    <option value="Women's" ${resolvedAthDiv === "Women's" ? 'selected' : ''}>Women's Division</option>
                    <option value="Co-Ed" ${resolvedAthDiv === 'Co-Ed' ? 'selected' : ''}>Co-Ed</option>
                  </select>
                `;
              })()}
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Jersey Number (0-99) *</label>
              <input type="number" name="jerseyNo" class="vh-input" min="0" max="99" value="${athlete.jerseyNo}" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Position / Specialization *</label>
              <input type="text" name="position" class="vh-input" value="${window.VH.utils.escapeHTML(athlete.position || '')}" placeholder="e.g. Point Guard, Outside Hitter" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Academic Year Level *</label>
              <select name="yearLevel" class="vh-select" required>
                <option value="Freshman" ${athlete.yearLevel === 'Freshman' ? 'selected' : ''}>Freshman</option>
                <option value="Sophomore" ${athlete.yearLevel === 'Sophomore' ? 'selected' : ''}>Sophomore</option>
                <option value="Junior" ${athlete.yearLevel === 'Junior' ? 'selected' : ''}>Junior</option>
                <option value="Senior" ${athlete.yearLevel === 'Senior' ? 'selected' : ''}>Senior</option>
                <option value="Graduate" ${athlete.yearLevel === 'Graduate' ? 'selected' : ''}>Graduate</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Date of Birth *</label>
              <input type="date" name="dateOfBirth" class="vh-input" value="${athlete.dateOfBirth || ''}" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Portal Email (Optional)</label>
              <input type="email" name="email" class="vh-input" value="${window.VH.utils.escapeHTML(athlete.email || '')}" placeholder="auto: first.last@student.apex.edu">
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Portal Password (Optional)</label>
              <input type="text" name="passwordHash" class="vh-input font-mono text-xs" value="${window.VH.utils.escapeHTML(athlete.passwordHash || athlete.password || '')}" placeholder="default: athlete2026">
            </div>
          </div>
        </div>

        <!-- STEP 2: PHYSICAL & PHOTO UPLOAD -->
        <div class="vh-step-panel" data-step-panel="2">
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div class="p-4 rounded-2xl bg-[#F9FAF9] border border-vh-border">
              <span class="text-xs uppercase font-bold tracking-wider text-vh-dark block mb-3">Live Auto-Calculating BMI Readout</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Height (cm) *</label>
                  <input type="number" id="athlete-height-cm" name="heightCm" class="vh-input text-sm" min="100" max="250" value="${athlete.heightCm || 180}" required>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Weight (kg) *</label>
                  <input type="number" id="athlete-weight-kg" name="weightKg" class="vh-input text-sm" min="30" max="250" value="${athlete.weightKg || 75}" required>
                </div>
              </div>
              <div id="live-bmi-indicator" class="mt-4 p-3 rounded-xl bg-vh-card border border-vh-border flex items-center justify-between">
                <div>
                  <span class="text-xs text-vh-muted">Calculated Clinical Status:</span>
                  <div class="font-serif font-bold text-lg text-vh-dark mt-0.5" id="live-bmi-val">BMI: --</div>
                </div>
                <div id="live-bmi-chip" class="px-3 py-1 rounded-full text-xs font-bold">Evaluating...</div>
              </div>
              <p class="text-[11px] text-vh-muted mt-2" id="live-bmi-rec"></p>
            </div>

            <!-- ATHLETE HEADSHOT PHOTO SLOT WITH FILE BROWSE & CROP LAYOUT PREVIEW -->
            <div class="p-4 rounded-2xl bg-[#F9FAF9] border border-vh-border flex flex-col gap-4">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted">Player Photo & Crop Layout</label>
                  <span class="text-[10px] text-gray-400 font-semibold" id="athlete-photo-status">
                    ${athlete.photo ? 'Custom Photo Active' : 'Slot Only (Silhouette)'}
                  </span>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <input type="text" name="photo" id="athlete-photo-input" class="vh-input text-xs py-2" style="flex:1; min-width:160px;" placeholder="Upload file or paste image URL..." value="${window.VH.utils.escapeHTML(athlete.photo || '')}">
                  <label class="vh-file-browse-btn" for="athlete-photo-file">
                    <span>📁 Browse Photo</span>
                    <input type="file" id="athlete-photo-file" accept="image/*" style="display:none;">
                  </label>
                  <button type="button" id="btn-clear-athlete-photo" class="vh-pill-btn vh-pill-btn--outline" style="padding:8px 12px; font-size:11px;">Clear</button>
                </div>
              </div>

              <!-- Display Mode Question + Interactive Crop Controls + Live Roster Card Preview -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-200/70 items-start">
                <!-- Left: How should this photo be displayed? + Crop Sliders -->
                <div class="space-y-3">
                  <div>
                    <span class="text-[11px] font-bold text-[#1E2E26] block mb-1.5">How would you like to display this photo?</span>
                    <div class="vh-mb-switch" style="width:100%; display:grid; grid-template-columns:1fr 1fr;">
                      <button type="button" id="btn-fit-contain" class="vh-mb-switch-btn ${(athlete.photoFit?.mode || 'contain') === 'contain' ? 'is-active' : ''}" style="${(athlete.photoFit?.mode || 'contain') === 'contain' ? 'background:#1E2E26; color:#fff;' : ''}">Full Fit (No Crop)</button>
                      <button type="button" id="btn-fit-cover" class="vh-mb-switch-btn ${athlete.photoFit?.mode === 'cover' ? 'is-active' : ''}" style="${athlete.photoFit?.mode === 'cover' ? 'background:#1E2E26; color:#fff;' : ''}">Portrait Crop</button>
                    </div>
                  </div>

                  <div id="athlete-crop-controls" class="space-y-2 p-3 rounded-xl bg-white border border-[#E2E6E3]">
                    <div class="flex justify-between items-center text-[11px]">
                      <span class="font-bold text-vh-muted">Zoom</span>
                      <span class="font-mono font-bold text-vh-dark" id="crop-zoom-val">${(athlete.photoFit?.zoom || 1).toFixed(2)}x</span>
                    </div>
                    <input type="range" id="crop-zoom-range" min="1" max="2.2" step="0.05" value="${athlete.photoFit?.zoom || 1}" style="width:100%; accent-color:#0e8140;">

                    <div class="flex justify-between items-center text-[11px]">
                      <span class="font-bold text-vh-muted">Horizontal Pan (X)</span>
                      <span class="font-mono font-bold text-vh-dark" id="crop-x-val">${athlete.photoFit?.posX ?? 50}%</span>
                    </div>
                    <input type="range" id="crop-x-range" min="0" max="100" step="1" value="${athlete.photoFit?.posX ?? 50}" style="width:100%; accent-color:#0e8140;">

                    <div class="flex justify-between items-center text-[11px]">
                      <span class="font-bold text-vh-muted">Vertical Focus (Y)</span>
                      <span class="font-mono font-bold text-vh-dark" id="crop-y-val">${athlete.photoFit?.posY ?? (athlete.photoFit?.mode === 'cover' ? 20 : 100)}%</span>
                    </div>
                    <input type="range" id="crop-y-range" min="0" max="100" step="1" value="${athlete.photoFit?.posY ?? (athlete.photoFit?.mode === 'cover' ? 20 : 100)}" style="width:100%; accent-color:#0e8140;">

                    <button type="button" id="btn-crop-reset" class="vh-pill-btn vh-pill-btn--outline" style="width:100%; padding:5px 10px; font-size:10px; margin-top:4px;">Reset Crop & Fit</button>
                  </div>
                </div>

                <!-- Right: Live Roster Card Preview (Exact match to Public Roster Card) -->
                <div>
                  <span class="text-[11px] font-bold text-[#1E2E26] block mb-1.5">Live Roster Card Preview</span>
                  <div class="vh-celtic-card" style="max-width:230px; margin:0 auto; pointer-events:none;">
                    <div class="vh-celtic-upper" style="min-height:155px;">
                      <div class="vh-celtic-rail" style="width:52px;">
                        <div class="vh-celtic-jersey" style="width:38px; height:36px; font-size:16px;" id="preview-roster-jersey">${athlete.jerseyNo !== '' && athlete.jerseyNo !== undefined ? athlete.jerseyNo : '00'}</div>
                        <div class="vh-celtic-stats-stack" style="padding:6px 0 6px 8px; gap:4px;">
                          <div class="vh-celtic-stat"><span class="vh-celtic-stat-lbl">HT</span><span class="vh-celtic-stat-val" style="font-size:10px;">${Math.floor((athlete.heightCm || 180) / 30.48)}-${Math.round(((athlete.heightCm || 180) % 30.48) / 2.54)}</span></div>
                          <div class="vh-celtic-stat"><span class="vh-celtic-stat-lbl">WT</span><span class="vh-celtic-stat-val" style="font-size:10px;">${Math.round((athlete.weightKg || 75) * 2.20462)}</span></div>
                        </div>
                      </div>
                      <div class="vh-celtic-photo-slot vh-player-avatar" style="height:155px; min-height:155px;" id="athlete-photo-preview-wrap">
                        ${athlete.photo ? `
                          <img id="athlete-photo-preview-img" src="${athlete.photo}" alt="Preview" class="vh-celtic-photo-img" style="max-height:148px; object-fit:${athlete.photoFit?.mode || 'contain'}; object-position:${athlete.photoFit?.posX ?? 50}% ${athlete.photoFit?.posY ?? 100}%; transform:scale(${athlete.photoFit?.zoom || 1}); transform-origin:${athlete.photoFit?.posX ?? 50}% ${athlete.photoFit?.posY ?? 100}%;">
                          <div id="athlete-photo-preview-silhouette" class="vh-celtic-silhouette" style="display:none; width:100px; height:120px;"><svg viewBox="0 0 160 180" fill="currentColor"><path d="M80 16 C63 16 50 29 50 47 C50 61 58 72 70 77 C68 83 67 90 64 96 C50 102 26 112 10 132 C3 141 0 155 0 172 L0 180 L160 180 L160 172 C160 155 157 141 150 132 C134 112 110 102 96 96 C93 90 92 83 90 77 C102 72 110 61 110 47 C110 29 97 16 80 16 Z" /></svg></div>
                        ` : `
                          <div id="athlete-photo-preview-silhouette" class="vh-celtic-silhouette" style="width:100px; height:120px;"><svg viewBox="0 0 160 180" fill="currentColor"><path d="M80 16 C63 16 50 29 50 47 C50 61 58 72 70 77 C68 83 67 90 64 96 C50 102 26 112 10 132 C3 141 0 155 0 172 L0 180 L160 180 L160 172 C160 155 157 141 150 132 C134 112 110 102 96 96 C93 90 92 83 90 77 C102 72 110 61 110 47 C110 29 97 16 80 16 Z" /></svg></div>
                        `}
                      </div>
                    </div>
                    <div class="vh-celtic-divider"></div>
                    <div class="vh-celtic-footer" style="padding:8px 12px;">
                      <div class="vh-celtic-first-name" style="font-size:10px;">${window.VH.utils.escapeHTML(athlete.firstName || 'PLAYER')}</div>
                      <div class="vh-celtic-last-name" style="font-size:15px;">${window.VH.utils.escapeHTML(athlete.lastName || 'NAME')}</div>
                      <div class="vh-celtic-position" style="font-size:9px;">${window.VH.utils.escapeHTML(athlete.position || 'POSITION')}</div>
                    </div>
                  </div>
                  <span id="athlete-photo-preview-desc" class="text-[10px] text-gray-500 block text-center mt-1.5">${athlete.photo ? 'Adjust sliders to frame photo on roster card' : 'Athletic silhouette slot active'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- STEP 3: CLEARANCE & STATS -->
        <div class="vh-step-panel" data-step-panel="3">
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div class="p-4 rounded-2xl bg-[#F9FAF9] border border-vh-border space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-vh-dark block">Medical Clearance Protocol</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Roster Status *</label>
                  <select name="status" class="vh-select text-xs" required>
                    <option value="Active" ${athlete.status === 'Active' ? 'selected' : ''}>Active</option>
                    <option value="Injured" ${athlete.status === 'Injured' ? 'selected' : ''}>Injured</option>
                    <option value="Suspended" ${athlete.status === 'Suspended' ? 'selected' : ''}>Suspended</option>
                    <option value="Inactive" ${athlete.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Clearance Certificate *</label>
                  <select name="clearanceState" class="vh-select text-xs" required>
                    <option value="Cleared" ${athlete.clearanceState === 'Cleared' ? 'selected' : ''}>Cleared</option>
                    <option value="Pending" ${athlete.clearanceState === 'Pending' ? 'selected' : ''}>Pending Review</option>
                    <option value="Rejected" ${athlete.clearanceState === 'Rejected' ? 'selected' : ''}>Rejected</option>
                    <option value="Incomplete" ${athlete.clearanceState === 'Incomplete' ? 'selected' : ''}>Incomplete</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Clearance Valid Until *</label>
                  <input type="date" name="validUntil" class="vh-input text-xs" value="${athlete.validUntil || ''}" required>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Injured Until (If Injured)</label>
                  <input type="date" name="injuredUntil" class="vh-input text-xs" value="${athlete.injuredUntil || ''}">
                </div>
              </div>
            </div>

            <div class="p-4 rounded-2xl bg-[#F9FAF9] border border-vh-border space-y-3">
              <div class="flex justify-between items-center">
                <span class="text-xs uppercase font-bold tracking-wider text-vh-dark block">Dynamic Discipline Metrics</span>
                <span class="text-[11px] text-vh-muted">Auto-adapts to selected sport</span>
              </div>
              <div id="dynamic-stats-mount">
                ${buildStatsInputs(athlete.categoryId, athlete.stats)}
              </div>
            </div>
          </div>
        </div>

        <!-- VERIFYFLOW STAGE 4: SOFT CHECKLIST WITH LAYOUTID HIGHLIGHT -->
        <div class="vh-step-panel" data-step-panel="4" id="vf-checklist-panel">
          <div class="vh-vf-checklist">
            <div class="vh-vf-check-highlight" id="vf-check-highlight" style="top:8px;"></div>
            <div class="vh-vf-check-row" data-vf-row="0">
              <span class="text-xs font-bold text-vh-dark">1. Identity & Jersey Assignment</span>
              <span class="vh-vf-check-badge" id="vf-badge-0">Queued</span>
            </div>
            <div class="vh-vf-check-row" data-vf-row="1">
              <span class="text-xs font-bold text-vh-dark">2. BMI & Physical Readiness</span>
              <span class="vh-vf-check-badge" id="vf-badge-1">Queued</span>
            </div>
            <div class="vh-vf-check-row" data-vf-row="2">
              <span class="text-xs font-bold text-vh-dark">3. Medical Clearance & Roster Sync</span>
              <span class="vh-vf-check-badge" id="vf-badge-2">Queued</span>
            </div>
          </div>
        </div>

        <!-- VERIFYFLOW STAGE 5: SCALLOPED SEAL, SPARKS & COUNTDOWN CONTINUE -->
        <div class="vh-step-panel" data-step-panel="5" id="vf-complete-panel">
          <div class="vh-vf-complete-stage">
            <div class="vh-vf-seal-wrap">
              <span class="vh-vf-spark" style="--sx:-38px; --sy:-32px;"></span>
              <span class="vh-vf-spark" style="--sx:38px; --sy:-32px;"></span>
              <span class="vh-vf-spark" style="--sx:-42px; --sy:24px;"></span>
              <span class="vh-vf-spark" style="--sx:42px; --sy:24px;"></span>
              <span class="vh-vf-spark" style="--sx:0px; --sy:-44px;"></span>
              <svg class="vh-vf-seal" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1l2.4 2.1 3.1-.5 1.1 3 2.9 1.3-.3 3.1 2 2.4-2 2.4.3 3.1-2.9 1.3-1.1 3-3.1-.5L12 23l-2.4-2.1-3.1.5-1.1-3-2.9-1.3.3-3.1L.8 12l2-2.4-.3-3.1 2.9-1.3 1.1-3 3.1.5L12 1zm-1.2 14.2l5.2-5.2-1.4-1.4-3.8 3.8-1.8-1.8-1.4 1.4 3.2 3.2z"/>
              </svg>
            </div>
            <h4 class="text-xl font-serif font-bold text-vh-dark" id="vf-complete-title">Athlete Enrolled & Verified</h4>
            <p class="text-xs text-vh-muted mt-1">Roster, BMI evaluation, and medical clearance records are synced.</p>
            <button type="button" class="vh-vf-continue-btn" id="btn-vf-continue">
              <svg class="vh-vf-countdown-ring" viewBox="0 0 18 18"><circle class="vh-vf-countdown-arc" cx="9" cy="9" r="7"/></svg>
              <span>Continue to Roster</span>
            </button>
          </div>
        </div>

        <!-- Error Alert Banner -->
        <div id="athlete-form-errors" class="p-4 rounded-2xl bg-[#FEF2F2] border border-[#D93829] text-[#B91C1C] text-xs hidden"></div>

        <!-- Step Navigation & Verify Submit Footer -->
        <div class="flex justify-between items-center gap-3 pt-4 border-t border-vh-border-subtle" id="vf-footer-controls">
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-athlete-step-prev" style="display:none;">
            ← Back
          </button>
          <div style="display:flex; align-items:center; gap:10px; margin-left:auto;">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-athlete-cancel-bottom">
              Cancel
            </button>
            <button type="button" class="vh-pill-btn text-xs" id="btn-athlete-step-next">
              Next Step →
            </button>
            <button type="submit" class="vh-pill-btn vh-save-btn text-xs" id="btn-athlete-save-submit" style="display:none;">
              <span>${isEdit ? 'Verify & Update Athlete' : 'Verify & Enroll Athlete'}</span>
            </button>
          </div>
        </div>
      </form>
    `;

    if (useModal) {
      window.VH.admin.openCrudModal({
        bodyHtml: formBodyHtml
      });
    } else {
      container.innerHTML = `<div class="vh-card bg-vh-card border-2 border-vh-dark rounded-bento p-8 shadow-none mb-6">${formBodyHtml}</div>`;
    }

    // VerifyFlow Timer & Step Controller
    let currentStep = 1;
    const totalSteps = 3;
    let elapsedSec = 0;
    const timerEl = document.getElementById('vf-timer');
    const timerInterval = setInterval(() => {
      elapsedSec++;
      if (timerEl) {
        const m = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const s = String(elapsedSec % 60).padStart(2, '0');
        timerEl.textContent = `${m}:${s}`;
      }
    }, 1000);

    const prevBtn = document.getElementById('btn-athlete-step-prev');
    const nextBtn = document.getElementById('btn-athlete-step-next');
    const saveBtn = document.getElementById('btn-athlete-save-submit');
    const subtitleEl = document.getElementById('vf-subtitle');
    const captionEl = document.getElementById('vf-step-caption');
    const liveEl = document.getElementById('vf-live-region');

    const STEP_SUBTITLES = {
      1: 'Step 1: Identity & Varsity Roster Assignment',
      2: 'Step 2: Physical Metrics, BMI & Photo Upload',
      3: 'Step 3: Medical Clearance & Dynamic Discipline Stats',
      4: 'Running automated verification checks...',
      5: 'Verification complete — record synced to VarsityHub'
    };

    function setAthleteStep(step) {
      currentStep = step;
      document.querySelectorAll('#form-athlete .vh-step-panel').forEach(p => {
        p.classList.toggle('is-active', parseInt(p.getAttribute('data-step-panel'), 10) === currentStep);
      });
      document.querySelectorAll('#vf-progress-bar .vh-vf-seg').forEach(seg => {
        const s = parseInt(seg.getAttribute('data-vf-seg'), 10);
        seg.classList.toggle('is-active', s === Math.min(3, currentStep));
        seg.classList.toggle('is-done', s < currentStep);
      });
      if (subtitleEl && STEP_SUBTITLES[currentStep]) {
        subtitleEl.textContent = STEP_SUBTITLES[currentStep];
      }
      if (captionEl) {
        captionEl.textContent = currentStep <= 3 ? `Step ${currentStep} of 3` : (currentStep === 4 ? 'Verifying...' : 'Verified');
      }
      if (liveEl && STEP_SUBTITLES[currentStep]) {
        liveEl.textContent = STEP_SUBTITLES[currentStep];
      }
      const footer = document.getElementById('vf-footer-controls');
      if (footer) footer.style.display = currentStep >= 4 ? 'none' : 'flex';
      if (prevBtn) prevBtn.style.display = currentStep > 1 && currentStep <= 3 ? 'inline-flex' : 'none';
      if (nextBtn) nextBtn.style.display = currentStep < totalSteps ? 'inline-flex' : 'none';
      if (saveBtn) saveBtn.style.display = currentStep === totalSteps ? 'inline-flex' : 'none';
    }

    if (prevBtn) prevBtn.addEventListener('click', () => setAthleteStep(currentStep - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => setAthleteStep(currentStep + 1));

    // Realtime BMI Calculation logic
    const heightInput = document.getElementById('athlete-height-cm');
    const weightInput = document.getElementById('athlete-weight-kg');
    const bmiValEl = document.getElementById('live-bmi-val');
    const bmiChipEl = document.getElementById('live-bmi-chip');
    const bmiRecEl = document.getElementById('live-bmi-rec');

    function updateLiveBMI() {
      const h = heightInput.value;
      const w = weightInput.value;
      const evaluation = window.VH.services.bmi.evaluate(w, h);

      if (evaluation.bmi !== null) {
        bmiValEl.textContent = `BMI: ${evaluation.bmi} (${evaluation.category})`;
        bmiChipEl.textContent = evaluation.category;
        bmiRecEl.textContent = evaluation.recommendation;

        if (evaluation.category === 'Normal') {
          bmiChipEl.className = 'px-3 py-1 rounded-full text-xs font-bold bg-[#1E2E26] text-white';
        } else if (evaluation.category === 'Underweight') {
          bmiChipEl.className = 'px-3 py-1 rounded-full text-xs font-bold bg-[#E3A008] text-white';
        } else if (evaluation.category === 'Overweight') {
          bmiChipEl.className = 'px-3 py-1 rounded-full text-xs font-bold bg-[#EA580C] text-white';
        } else {
          bmiChipEl.className = 'px-3 py-1 rounded-full text-xs font-bold bg-[#D93829] text-white';
        }
      } else {
        bmiValEl.textContent = 'BMI: --';
        bmiChipEl.textContent = 'Enter Height & Weight';
        bmiChipEl.className = 'px-3 py-1 rounded-full text-xs font-bold bg-gray-200 text-gray-700';
        bmiRecEl.textContent = 'Please enter valid non-zero values for height and weight.';
      }
    }

    if (heightInput && typeof heightInput.addEventListener === 'function') {
      heightInput.addEventListener('input', updateLiveBMI);
    }
    if (weightInput && typeof weightInput.addEventListener === 'function') {
      weightInput.addEventListener('input', updateLiveBMI);
    }
    if (heightInput && weightInput && bmiValEl) {
      updateLiveBMI();
    }

    // Photo input live preview, Crop Layout & Display Mode controls
    const photoInput = document.getElementById('athlete-photo-input');
    const photoWrap = document.getElementById('athlete-photo-preview-wrap');
    const photoStatus = document.getElementById('athlete-photo-status');
    const photoDesc = document.getElementById('athlete-photo-preview-desc');
    const clearPhotoBtn = document.getElementById('btn-clear-athlete-photo');
    const btnContain = document.getElementById('btn-fit-contain');
    const btnCover = document.getElementById('btn-fit-cover');
    const zoomRange = document.getElementById('crop-zoom-range');
    const xRange = document.getElementById('crop-x-range');
    const yRange = document.getElementById('crop-y-range');
    const btnCropReset = document.getElementById('btn-crop-reset');

    const photoFitState = {
      mode: (athlete.photoFit && athlete.photoFit.mode === 'cover') ? 'cover' : 'contain',
      zoom: (athlete.photoFit && Number(athlete.photoFit.zoom)) || 1,
      posX: (athlete.photoFit && athlete.photoFit.posX !== undefined) ? Number(athlete.photoFit.posX) : 50,
      posY: (athlete.photoFit && athlete.photoFit.posY !== undefined) ? Number(athlete.photoFit.posY) : ((athlete.photoFit && athlete.photoFit.mode === 'cover') ? 20 : 100)
    };

    const applyCropStylesToPreview = () => {
      const zVal = document.getElementById('crop-zoom-val');
      const xVal = document.getElementById('crop-x-val');
      const yVal = document.getElementById('crop-y-val');
      if (zVal) zVal.textContent = photoFitState.zoom.toFixed(2) + 'x';
      if (xVal) xVal.textContent = photoFitState.posX + '%';
      if (yVal) yVal.textContent = photoFitState.posY + '%';

      const prevImg = document.getElementById('athlete-photo-preview-img');
      if (prevImg) {
        prevImg.style.objectFit = photoFitState.mode;
        prevImg.style.objectPosition = `${photoFitState.posX}% ${photoFitState.posY}%`;
        prevImg.style.transform = `scale(${photoFitState.zoom})`;
        prevImg.style.transformOrigin = `${photoFitState.posX}% ${photoFitState.posY}%`;
      }
    };

    const setFitMode = (mode) => {
      photoFitState.mode = mode === 'cover' ? 'cover' : 'contain';
      if (btnContain) {
        btnContain.classList.toggle('is-active', photoFitState.mode === 'contain');
        btnContain.style.background = photoFitState.mode === 'contain' ? '#1E2E26' : 'transparent';
        btnContain.style.color = photoFitState.mode === 'contain' ? '#fff' : '#64746B';
      }
      if (btnCover) {
        btnCover.classList.toggle('is-active', photoFitState.mode === 'cover');
        btnCover.style.background = photoFitState.mode === 'cover' ? '#1E2E26' : 'transparent';
        btnCover.style.color = photoFitState.mode === 'cover' ? '#fff' : '#64746B';
      }
      if (photoFitState.mode === 'cover' && photoFitState.posY === 100) {
        photoFitState.posY = 20;
        if (yRange) yRange.value = 20;
      } else if (photoFitState.mode === 'contain' && photoFitState.posY === 20) {
        photoFitState.posY = 100;
        if (yRange) yRange.value = 100;
      }
      applyCropStylesToPreview();
    };

    if (btnContain) btnContain.addEventListener('click', () => setFitMode('contain'));
    if (btnCover) btnCover.addEventListener('click', () => setFitMode('cover'));
    if (zoomRange) zoomRange.addEventListener('input', (e) => { photoFitState.zoom = parseFloat(e.target.value) || 1; applyCropStylesToPreview(); });
    if (xRange) xRange.addEventListener('input', (e) => { photoFitState.posX = parseInt(e.target.value, 10) || 50; applyCropStylesToPreview(); });
    if (yRange) yRange.addEventListener('input', (e) => { photoFitState.posY = parseInt(e.target.value, 10); applyCropStylesToPreview(); });
    if (btnCropReset) {
      btnCropReset.addEventListener('click', () => {
        photoFitState.mode = 'contain';
        photoFitState.zoom = 1;
        photoFitState.posX = 50;
        photoFitState.posY = 100;
        if (zoomRange) zoomRange.value = 1;
        if (xRange) xRange.value = 50;
        if (yRange) yRange.value = 100;
        setFitMode('contain');
      });
    }

    const updatePhotoSlotPreview = (val) => {
      const v = (val || '').trim();
      if (!photoWrap) return;
      if (v) {
        photoWrap.innerHTML = `
          <img id="athlete-photo-preview-img" src="${v}" alt="Preview" class="vh-celtic-photo-img" style="max-height:148px; object-fit:${photoFitState.mode}; object-position:${photoFitState.posX}% ${photoFitState.posY}%; transform:scale(${photoFitState.zoom}); transform-origin:${photoFitState.posX}% ${photoFitState.posY}%;" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
          <div class="vh-celtic-silhouette" style="display:none; width:100px; height:120px;">
            <svg viewBox="0 0 160 180" fill="currentColor">
              <path d="M80 16 C63 16 50 29 50 47 C50 61 58 72 70 77 C68 83 67 90 64 96 C50 102 26 112 10 132 C3 141 0 155 0 172 L0 180 L160 180 L160 172 C160 155 157 141 150 132 C134 112 110 102 96 96 C93 90 92 83 90 77 C102 72 110 61 110 47 C110 29 97 16 80 16 Z" />
            </svg>
          </div>
        `;
        if (photoStatus) photoStatus.textContent = 'Custom Photo Active';
        if (photoDesc) photoDesc.textContent = 'Adjust sliders to frame photo on roster card';
      } else {
        photoWrap.innerHTML = `
          <div class="vh-celtic-silhouette" style="width:100px; height:120px;">
            <svg viewBox="0 0 160 180" fill="currentColor">
              <path d="M80 16 C63 16 50 29 50 47 C50 61 58 72 70 77 C68 83 67 90 64 96 C50 102 26 112 10 132 C3 141 0 155 0 172 L0 180 L160 180 L160 172 C160 155 157 141 150 132 C134 112 110 102 96 96 C93 90 92 83 90 77 C102 72 110 61 110 47 C110 29 97 16 80 16 Z" />
            </svg>
          </div>
        `;
        if (photoStatus) photoStatus.textContent = 'Slot Only (Silhouette)';
        if (photoDesc) photoDesc.textContent = 'Athletic silhouette slot active';
      }
    };

    if (photoInput && typeof photoInput.addEventListener === 'function') {
      photoInput.addEventListener('input', (e) => updatePhotoSlotPreview(e.target.value));
    }
    bindFileImageUpload('athlete-photo-file', 'athlete-photo-input', updatePhotoSlotPreview);
    if (clearPhotoBtn && photoInput && typeof clearPhotoBtn.addEventListener === 'function') {
      clearPhotoBtn.addEventListener('click', () => {
        photoInput.value = '';
        updatePhotoSlotPreview('');
      });
    }

    // Category change updates dynamic stats
    const categorySelect = document.getElementById('athlete-form-category');
    if (categorySelect && typeof categorySelect.addEventListener === 'function') {
      categorySelect.addEventListener('change', (e) => {
        const mountStats = document.getElementById('dynamic-stats-mount');
        if (mountStats) {
          mountStats.innerHTML = buildStatsInputs(e.target.value, {});
        }
      });
    }

    // Close / Cancel bindings
    const closeForm = () => {
      clearInterval(timerInterval);
      if (useModal && window.VH.admin && typeof window.VH.admin.closeCrudModal === 'function') {
        window.VH.admin.closeCrudModal();
      } else if (container) {
        container.innerHTML = '';
      }
    };
    const btnCancelTop = document.getElementById('btn-athlete-form-cancel');
    const btnCancelBottom = document.getElementById('btn-athlete-cancel-bottom');
    if (btnCancelTop && typeof btnCancelTop.addEventListener === 'function') {
      btnCancelTop.addEventListener('click', closeForm);
    }
    if (btnCancelBottom && typeof btnCancelBottom.addEventListener === 'function') {
      btnCancelBottom.addEventListener('click', closeForm);
    }

    // Form submit -> VerifyFlow Checklist -> Scalloped Seal & Continue
    const formAthlete = document.getElementById('form-athlete');
    if (formAthlete && typeof formAthlete.addEventListener === 'function') {
      formAthlete.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const errBox = document.getElementById('athlete-form-errors');

      // Collect form data
      const selectedDiv = form.division ? form.division.value : "Men's";
      const data = {
        firstName: form.firstName.value.trim(),
        lastName: form.lastName.value.trim(),
        categoryId: form.categoryId.value,
        division: selectedDiv,
        gender: selectedDiv === "Women's" ? 'Female' : (selectedDiv === "Men's" ? 'Male' : ''),
        jerseyNo: parseInt(form.jerseyNo.value, 10),
        position: form.position.value.trim(),
        yearLevel: form.yearLevel.value,
        dateOfBirth: form.dateOfBirth.value,
        photo: form.photo ? form.photo.value.trim() : (athlete.photo || ''),
        photoFit: { ...photoFitState },
        heightCm: parseFloat(form.heightCm.value),
        weightKg: parseFloat(form.weightKg.value),
        status: form.status.value,
        clearanceState: form.clearanceState.value,
        validUntil: form.validUntil.value,
        injuredUntil: form.injuredUntil.value || null,
        email: form.email ? form.email.value.trim().toLowerCase() : (athlete.email || ''),
        passwordHash: form.passwordHash ? form.passwordHash.value.trim() : (athlete.passwordHash || ''),
        stats: {}
      };

      // Collect dynamic stats
      form.querySelectorAll('.stat-input-field').forEach(input => {
        const key = input.getAttribute('data-stat-key');
        if (input.value !== '') {
          data.stats[key] = parseFloat(input.value);
        }
      });

      // Validation
      const valResult = window.VH.validators.athlete(data);
      if (!valResult.valid) {
        if (window.VH.toast) {
          window.VH.toast.error('Validation Error', valResult.errors[0] || 'Please check required fields.');
        }
        errBox.innerHTML = `<strong>Please correct the following errors:</strong><ul class="list-disc pl-5 mt-1">${valResult.errors.map(err => `<li>${err}</li>`).join('')}</ul>`;
        errBox.classList.remove('hidden');
        return;
      }

      errBox.classList.add('hidden');

      // Save record using existing logic
      let savedAth = null;
      if (isEdit) {
        savedAth = window.VH.records.athletes.update(athleteId, Object.assign({}, data, data.clearanceState === 'Cleared' ? { clearedTimestamp: new Date().toISOString() } : {}));
      } else {
        savedAth = window.VH.records.athletes.create(data);
      }
      if (savedAth && window.VH.coachOps && typeof window.VH.coachOps.syncClearanceToAvailability === 'function') {
        window.VH.coachOps.syncClearanceToAvailability(savedAth, 'Admin Roster Update');
      }

      // Run VerifyFlow Stage 4 (Checklist) -> Stage 5 (Scalloped Seal & Continue)
      setAthleteStep(4);
      const statusIcon = document.getElementById('vf-status-icon');
      const lockIcon = document.getElementById('vf-icon-lock');
      const spinIcon = document.getElementById('vf-icon-spin');
      const checkIcon = document.getElementById('vf-icon-check');
      const highlight = document.getElementById('vf-check-highlight');
      if (statusIcon) statusIcon.classList.add('is-checking');
      if (lockIcon) lockIcon.style.display = 'none';
      if (spinIcon) spinIcon.style.display = 'inline-block';

      const runCheck = (idx, delay) => {
        setTimeout(() => {
          if (highlight) highlight.style.top = (8 + idx * 54) + 'px';
          const badge = document.getElementById('vf-badge-' + idx);
          if (badge) {
            badge.textContent = 'Checking';
            badge.className = 'vh-vf-check-badge is-checking';
          }
          setTimeout(() => {
            if (badge) {
              badge.textContent = 'Passed';
              badge.className = 'vh-vf-check-badge is-passed';
            }
          }, 260);
        }, delay);
      };

      runCheck(0, 80);
      runCheck(1, 400);
      runCheck(2, 720);

      setTimeout(() => {
        clearInterval(timerInterval);
        setAthleteStep(5);
        if (statusIcon) {
          statusIcon.classList.remove('is-checking');
          statusIcon.classList.add('is-done');
        }
        if (spinIcon) spinIcon.style.display = 'none';
        if (checkIcon) checkIcon.style.display = 'block';
        const compTitle = document.getElementById('vf-complete-title');
        if (compTitle) {
          compTitle.textContent = isEdit
            ? `${data.firstName} ${data.lastName} Updated & Verified`
            : `${data.firstName} ${data.lastName} Enrolled & Verified`;
        }
        showToast(isEdit
          ? `Athlete ${data.firstName} ${data.lastName} successfully updated.`
          : `Athlete ${data.firstName} ${data.lastName} enrolled successfully.`);

        let autoDone = false;
        const finishAll = () => {
          if (autoDone) return;
          autoDone = true;
          closeForm();
          renderPeopleModule(mount);
        };
        const contBtn = document.getElementById('btn-vf-continue');
        if (contBtn) contBtn.addEventListener('click', finishAll);
        setTimeout(finishAll, 3500);
      }, 1150);
      });
    }
  }

  // --- Coach Create & Edit Step-by-Step VerifyFlow Modal ---
  function openCoachForm(coachId, mount) {
    const isEdit = Boolean(coachId);
    const coach = isEdit ? window.VH.records.coaches.get(coachId) : {
      name: '',
      categoryId: window.VH.records.categories.list()[0]?.id || 'cat_basketball',
      division: "Men's",
      coachRank: 'head',
      title: 'Head Coach',
      email: '',
      phone: '',
      experience: 5,
      experienceYears: 5,
      office: 'Athletics Center, Rm 101'
    };

    const categories = window.VH.records.categories.list();
    const esc = window.VH.utils.escapeHTML;
    const coachDiv = coach.division || coach.genderDivision || "Men's";
    const expVal = coach.experience !== undefined ? coach.experience : (coach.experienceYears || 5);
    const linkedAccount = (isEdit && window.VH.rbac && typeof window.VH.rbac.getUsers === 'function')
      ? window.VH.rbac.getUsers(u => u.role === 'coach' && (u.coachRecordId === coachId || (coach.email && u.email && u.email.toLowerCase() === coach.email.toLowerCase())))[0]
      : null;
    const linkedUserPw = linkedAccount && linkedAccount.passwordHash ? linkedAccount.passwordHash : '';

    const coachStep1 = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="sm:col-span-2">
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Coach Full Name *</label>
          <input type="text" name="name" id="coach-form-name" class="vh-input" value="${esc(coach.name)}" placeholder="e.g., Coach Jordan Mercer" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Assigned Discipline *</label>
          <select name="categoryId" id="coach-form-cat" class="vh-select" required>
            ${categories.map(c => `
              <option value="${c.id}" ${coach.categoryId === c.id ? 'selected' : ''}>
                ${esc(c.name)} (${esc(c.teamName)})
              </option>
            `).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Assigned Division *</label>
          <select name="division" id="coach-form-div" class="vh-select" required>
            <option value="Men's" ${coachDiv === "Men's" ? 'selected' : ''}>Men's Division</option>
            <option value="Women's" ${coachDiv === "Women's" ? 'selected' : ''}>Women's Division</option>
            <option value="Co-Ed" ${coachDiv === 'Co-Ed' ? 'selected' : ''}>Co-Ed Division</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Coaching Rank *</label>
          <select name="coachRank" id="coach-form-rank" class="vh-select">
            <option value="head" ${(coach.coachRank || 'head') === 'head' ? 'selected' : ''}>Head Coach</option>
            <option value="assistant" ${coach.coachRank === 'assistant' ? 'selected' : ''}>Assistant Coach</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Title / Academic Position *</label>
          <input type="text" name="title" id="coach-form-title" class="vh-input" value="${esc(coach.title || 'Head Coach')}" required>
        </div>
      </div>
    `;

    const coachStep2 = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Official Email Address *</label>
          <input type="email" name="email" id="coach-form-email" class="vh-input" value="${esc(coach.email || '')}" placeholder="e.g., j.mercer@apex.edu" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Contact Phone Number</label>
          <input type="text" name="phone" class="vh-input" value="${esc(coach.phone || '')}" placeholder="(555) 234-8910">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Coaching Experience (Years)</label>
          <input type="number" name="experience" class="vh-input" min="0" max="60" value="${expVal}">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Office Location / Department</label>
          <input type="text" name="office" class="vh-input" value="${esc(coach.office || 'Athletics Complex, Rm 101')}">
        </div>
      </div>
    `;

    const coachStep3 = `
      <div class="space-y-4">
        <div class="p-4 bg-[#F8FAFC] border border-vh-border text-xs space-y-1.5" id="coach-vfm-review">
          <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#14532D] mb-1">APPOINTMENT &amp; ACCESS PREVIEW</div>
          <div><strong>Name:</strong> <span id="rev-coach-name">${esc(coach.name || '—')}</span></div>
          <div><strong>Sport &amp; Division:</strong> <span id="rev-coach-sport">—</span></div>
          <div><strong>Position &amp; Email:</strong> <span id="rev-coach-contact">—</span></div>
        </div>
        <div class="p-4 bg-[#F0FDF4] border border-[#BBF7D0] text-xs space-y-3">
          <label class="flex items-center gap-2 font-bold text-[#14532D] cursor-pointer">
            <input type="checkbox" name="provisionPortal" id="coach-form-provision" checked>
            <span>Enable / Sync Personal Coach Portal Login &amp; Division Scope</span>
          </label>
          <div id="coach-portal-pw-wrap">
            <label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Portal Password * (min 6 chars)</label>
            <input type="text" name="portalPassword" id="coach-form-password" class="vh-input text-xs" value="${esc(linkedUserPw || 'coach2026')}" placeholder="Minimum 6 characters">
          </div>
        </div>
      </div>
    `;

    launchVerifyFlowModal({
      badge: isEdit ? 'STAFF UPDATE' : 'NEW COACHING APPOINTMENT',
      title: isEdit ? `Edit Coach: ${coach.name}` : 'Add New Coach',
      formId: 'form-coach',
      submitLabel: isEdit ? 'Verify & Update Coach' : 'Verify & Appoint Coach',
      completeTitle: isEdit ? 'Coach Record Updated' : 'Coach Appointed',
      completeDesc: 'Coaching staff directory and division assignment have been updated.',
      subtitles: [
        'Step 1: Coach Identity, Sport & Division Scope',
        'Step 2: Contact Details, Office & Experience',
        'Step 3: Portal Access & Appointment Confirmation',
        'Verifying credentials & division scope...',
        'Coaching staff appointment live'
      ],
      checks: [
        'Validating Staff Email & Credentials',
        'Locking Assigned Sport & Division Scope',
        'Updating Directory & Coach Portal Access'
      ],
      steps: [coachStep1, coachStep2, coachStep3],
      onMount: () => {
        const refreshReview = () => {
          const nameEl = document.getElementById('coach-form-name');
          const catEl = document.getElementById('coach-form-cat');
          const divEl = document.getElementById('coach-form-div');
          const titleEl = document.getElementById('coach-form-title');
          const emailEl = document.getElementById('coach-form-email');
          const rName = document.getElementById('rev-coach-name');
          const rSport = document.getElementById('rev-coach-sport');
          const rContact = document.getElementById('rev-coach-contact');
          const catObj = catEl ? categories.find(c => c.id === catEl.value) : null;
          if (rName) rName.textContent = String((nameEl && nameEl.value) || '').trim() || '—';
          if (rSport) rSport.textContent = `${catObj ? catObj.name : ''} (${divEl && divEl.value ? divEl.value : coachDiv})`;
          if (rContact) rContact.textContent = `${String((titleEl && titleEl.value) || '').trim() || 'Head Coach'} • ${String((emailEl && emailEl.value) || '').trim() || 'No email entered'}`;
        };
        ['coach-form-name', 'coach-form-cat', 'coach-form-div', 'coach-form-title', 'coach-form-email'].forEach(id => {
          const el = document.getElementById(id);
          if (el && typeof el.addEventListener === 'function') {
            el.addEventListener('input', refreshReview);
            el.addEventListener('change', refreshReview);
          }
        });
        refreshReview();
      },
      onSubmit: function(form, runVerifyFlow, showErrors) {
        const data = {
          name: form.name.value.trim(),
          categoryId: form.categoryId.value,
          division: form.division ? form.division.value : "Men's",
          coachRank: form.coachRank ? form.coachRank.value : 'head',
          title: form.title.value.trim(),
          email: form.email.value.trim(),
          phone: form.phone.value.trim(),
          experience: parseInt(form.experience.value, 10) || 0,
          experienceYears: parseInt(form.experience.value, 10) || 0,
          office: form.office.value.trim(),
          active: true
        };

        if (!data.name) {
          showErrors('Coach full name is required.');
          return;
        }
        const emailVal = window.VH.validators.email(data.email);
        if (!emailVal.valid) {
          showErrors(emailVal.error);
          return;
        }
        const pwVal = form.portalPassword ? form.portalPassword.value.trim() : 'coach2026';
        if ((form.provisionPortal ? form.provisionPortal.checked : true) && pwVal.length < 6) {
          showErrors('Coach portal password must be at least 6 characters.');
          return;
        }

        const prevEmail = isEdit ? coach.email : '';
        let savedCoachId = coachId;
        if (isEdit) {
          window.VH.records.coaches.update(coachId, data);
        } else {
          const created = window.VH.records.coaches.create(data);
          if (created && created.id) savedCoachId = created.id;
        }

        const shouldProvision = form.provisionPortal ? form.provisionPortal.checked : true;
        if (shouldProvision && window.VH.rbac && typeof window.VH.rbac.getUsers === 'function') {
          const linkedUser = window.VH.rbac.getUsers(u =>
            u.role === 'coach' && (
              u.coachRecordId === savedCoachId ||
              (prevEmail && u.email && u.email.toLowerCase() === prevEmail.toLowerCase()) ||
              (u.email && u.email.toLowerCase() === data.email.toLowerCase())
            )
          )[0];

          if (linkedUser && typeof window.VH.rbac.updateCoachAccount === 'function') {
            window.VH.rbac.updateCoachAccount(linkedUser.id, {
              name: data.name,
              email: data.email,
              previousEmail: prevEmail,
              password: pwVal,
              coachRank: data.coachRank,
              categoryId: data.categoryId,
              divisionId: data.division
            });
          } else if (!linkedUser && typeof window.VH.rbac.createCoachAccount === 'function') {
            window.VH.rbac.createCoachAccount({
              coachRecordId: savedCoachId,
              name: data.name,
              email: data.email,
              password: pwVal,
              coachRank: data.coachRank,
              categoryId: data.categoryId,
              divisionId: data.division
            });
          }
        }

        showToast(isEdit ? `Coach ${data.name} record updated.` : `Coach ${data.name} appointed successfully.`);
        runVerifyFlow(() => renderPeopleModule(mount || document.getElementById('admin-main-mount')));
      }
    });
  }

  window.VH.adminModules.openCoachForm = openCoachForm;

  // Global triggers for Actions in table rows
  window.VH.adminModules.editAthlete = function(id) {
    const mount = document.getElementById('admin-main-mount');
    openAthleteForm(id, mount);
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  window.VH.adminModules.deleteAthlete = function(id) {
    const athlete = window.VH.records.athletes.get(id);
    if (!athlete) return;

    window.VH.admin.confirmDelete(
      `Delete Athlete: ${athlete.firstName} ${athlete.lastName}?`,
      `Are you sure you want to permanently delete athlete record ${athlete.firstName} ${athlete.lastName} (#${athlete.jerseyNo})? This action cannot be reversed.`,
      function() {
        window.VH.records.athletes.remove(id);
        if (window.VH.records.featuredPlayers) {
          window.VH.records.featuredPlayers.list(fp => fp.athleteId === id).forEach(fp => {
            window.VH.records.featuredPlayers.remove(fp.id);
          });
        }
        if (window.VH.admin && typeof window.VH.admin.refreshSidebarBadges === 'function') {
          window.VH.admin.refreshSidebarBadges();
        }
        showToast(`Athlete ${athlete.firstName} ${athlete.lastName} removed.`);
        const mount = document.getElementById('admin-main-mount');
        renderPeopleModule(mount);
      }
    );
  };

  window.VH.adminModules.editCoach = function(id) {
    const mount = document.getElementById('admin-main-mount');
    openCoachForm(id, mount);
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  window.VH.adminModules.deleteCoach = function(id) {
    const coach = window.VH.records.coaches.get(id);
    if (!coach) return;

    window.VH.admin.confirmDelete(
      `Delete Coach: ${coach.name}?`,
      `Are you sure you want to remove ${coach.name} from the varsity directory?`,
      function() {
        window.VH.records.coaches.remove(id);
        if (window.VH.rbac && typeof window.VH.rbac.removeCoachAccount === 'function') {
          window.VH.rbac.removeCoachAccount(id, coach.email);
        }
        showToast(`Coach ${coach.name} deleted and removed from login access.`);
        const mount = document.getElementById('admin-main-mount');
        renderPeopleModule(mount);
      }
    );
  };

  // =========================================================================
  // MODULE 3: CATEGORIES (categories)
  // =========================================================================
  window.VH.adminModules['categories'] = function(mount) {
    renderCategoriesModule(mount);
  };

  function renderCategoriesModule(mount) {
    const categories = window.VH.records.categories.list();
    const athletes = window.VH.records.athletes.list();
    const coaches = window.VH.records.coaches.list();

    mount.innerHTML = `
      <div class="space-y-6">

        <!-- Header Strip -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span class="vh-pill-tag mb-1">VARSITY DISCIPLINES</span>
            <h2 class="text-2xl font-serif font-bold text-vh-dark">Athletic Categories (${categories.length})</h2>
            <p class="text-xs text-vh-muted mt-1">Configure sanctioned varsity sports, conference team identifiers, and gender divisions.</p>
          </div>
          <button type="button" id="btn-add-category" class="vh-pill-btn text-xs">
            <span>+ Add New Category</span>
          </button>
        </div>

        <!-- Form Drawer Container -->
        <div id="category-form-container"></div>

        <!-- Categories Bento Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${categories.map(cat => {
            const catAthletes = athletes.filter(a => a.categoryId === cat.id);
            const coach = coaches.find(c => c.categoryId === cat.id);
            const schema = cat.statSchema || window.VH.services.stats.getSchema(cat.id);
            const iconSvg = (window.VH.viewer && window.VH.viewer.getSportIconSvg) 
              ? window.VH.viewer.getSportIconSvg(cat.icon || cat.id || cat.name) 
              : '🏅';

            return `
              <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none flex flex-col justify-between">
                <div>
                  <!-- Mini Gradient & Low-Opacity Image Card Preview -->
                  <div class="relative w-full h-28 rounded-2xl overflow-hidden mb-5 border border-vh-border-subtle" style="background: ${cat.gradient || 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)'};">
                    <img 
                      src="${cat.image || 'assets/news-basketball.jpg'}" 
                      alt="${window.VH.utils.escapeHTML(cat.name)}" 
                      class="absolute inset-0 w-full h-full object-cover opacity-25 filter contrast-125"
                      onerror="this.onerror=null; this.src='assets/hero-athletes.jpg'"
                    >
                    <div class="absolute inset-0" style="background: ${cat.gradient || 'linear-gradient(145deg, rgba(30, 58, 42, 0.88) 0%, rgba(13, 24, 18, 0.95) 100%)'};"></div>
                    <div class="absolute inset-0 p-3.5 flex flex-col justify-between z-10 text-white">
                      <div class="flex items-center justify-between">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 border border-white/25 text-white uppercase tracking-wider">
                          ${cat.code || cat.id.toUpperCase()}
                        </span>
                        <span class="text-[10px] font-mono text-white/80 bg-black/30 px-2 py-0.5 rounded-full">
                          Public Card Preview
                        </span>
                      </div>
                      <div class="flex items-center gap-2.5">
                        <div class="w-7 h-7 flex items-center justify-center text-white flex-shrink-0">
                          ${iconSvg}
                        </div>
                        <div>
                          <div class="text-sm font-bold text-white leading-tight">${window.VH.utils.escapeHTML(cat.name)}</div>
                          <div class="text-[10px] text-white/70">${window.VH.utils.escapeHTML(cat.teamName)}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between gap-2 mb-2">
                    <h3 class="text-xl font-serif font-bold text-vh-dark">${window.VH.utils.escapeHTML(cat.name)}</h3>
                    <span class="text-xs font-bold text-vh-muted uppercase tracking-wider">${cat.genderDivision || 'Varsity'}</span>
                  </div>

                  <p class="text-xs text-vh-muted leading-relaxed mb-4">
                    ${window.VH.utils.escapeHTML(cat.description || 'Official competitive sports program.')}
                  </p>

                  <div class="space-y-2 py-3 border-t border-b border-vh-border-subtle text-xs">
                    <div class="flex justify-between">
                      <span class="text-vh-muted">Enrolled Roster:</span>
                      <span class="font-bold text-vh-dark">${catAthletes.length} Athletes</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-vh-muted">Head Coach:</span>
                      <span class="font-bold text-vh-dark">${coach ? coach.name : 'Unassigned'}</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-vh-muted">Card Image:</span>
                      <span class="font-mono text-[11px] text-vh-muted truncate max-w-[150px]" title="${cat.image || ''}">${cat.image ? cat.image.split('/').pop() : 'Default'}</span>
                    </div>
                  </div>

                  <!-- Configured Stat Metrics -->
                  <div class="mt-4">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-vh-muted block mb-2">Tracked Stat Metrics</span>
                    <div class="flex flex-wrap gap-1.5">
                      ${schema.map(s => `
                        <span class="px-2 py-0.5 rounded-full text-[10px] bg-[#F9FAF9] border border-vh-border-subtle font-semibold text-vh-dark">
                          ${s.short || s.key}
                        </span>
                      `).join('')}
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-vh-border-subtle">
                  <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs py-1.5 px-4" onclick="window.VH.adminModules.editCategory('${cat.id}')">
                    Edit Category
                  </button>
                  <button type="button" class="vh-pill-btn bg-[#D93829] text-white border-[#D93829] text-xs py-1.5 px-4" onclick="window.VH.adminModules.deleteCategory('${cat.id}')">
                    Delete
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

      </div>
    `;

    document.getElementById('btn-add-category').addEventListener('click', () => {
      openCategoryForm(null, mount);
    });
  }

  function openCategoryForm(catId, mount) {
    const isEdit = Boolean(catId);
    const category = isEdit ? window.VH.records.categories.get(catId) : {
      name: '',
      code: '',
      teamName: 'Apex ',
      genderDivision: "Men's",
      description: '',
      image: 'assets/news-basketball.jpg',
      gradient: 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)',
      icon: 'basketball'
    };

    const container = document.getElementById('category-form-container');
    if (!container) return;

    const currentImage = category.image || 'assets/news-basketball.jpg';
    const currentGradient = category.gradient || 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)';
    const currentIcon = category.icon || 'basketball';
    const rawDiv = String(category.genderDivision || category.gender || "Men's");
    const currentDiv = (/co-?ed|&/i.test(rawDiv))
      ? 'Co-ed'
      : (/\bwomen/i.test(rawDiv) ? "Women's" : "Men's");

    const catStep1 = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Sport Discipline Name *</label>
          <input type="text" name="name" id="cat-input-name" class="vh-input" value="${window.VH.utils.escapeHTML(category.name)}" placeholder="e.g. Football, Basketball" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Category Code / Acronym *</label>
          <input type="text" name="code" class="vh-input uppercase" value="${window.VH.utils.escapeHTML(category.code)}" placeholder="e.g. FB, BB, VB" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Varsity Team Nickname *</label>
          <input type="text" name="teamName" class="vh-input" value="${window.VH.utils.escapeHTML(category.teamName)}" placeholder="e.g. Apex Titans" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Gender Division *</label>
          <select name="genderDivision" class="vh-select" required>
            <option value="Men's" ${currentDiv === "Men's" ? 'selected' : ''}>Men's Division</option>
            <option value="Women's" ${currentDiv === "Women's" ? 'selected' : ''}>Women's Division</option>
            <option value="Co-ed" ${currentDiv === "Co-ed" ? 'selected' : ''}>Co-educational / Open</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Sport Icon *</label>
          <select name="icon" id="cat-input-icon" class="vh-select" required>
            <option value="basketball" ${currentIcon === 'basketball' ? 'selected' : ''}>Basketball (Court Ball)</option>
            <option value="volleyball" ${currentIcon === 'volleyball' ? 'selected' : ''}>Volleyball (Spike Ball)</option>
            <option value="football" ${currentIcon === 'football' ? 'selected' : ''}>Football (Gridiron Oval)</option>
            <option value="running" ${currentIcon === 'running' || currentIcon === 'track' ? 'selected' : ''}>Track & Field (Hurdles / Runner)</option>
            <option value="soccer" ${currentIcon === 'soccer' ? 'selected' : ''}>Soccer (Association Ball)</option>
            <option value="swimming" ${currentIcon === 'swimming' ? 'selected' : ''}>Swimming (Water Waves)</option>
            <option value="tennis" ${currentIcon === 'tennis' ? 'selected' : ''}>Tennis (Racquet Ball)</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Discipline Description</label>
          <input type="text" name="description" class="vh-input" value="${window.VH.utils.escapeHTML(category.description || '')}" placeholder="Official collegiate program summary">
        </div>
      </div>
    `;

    const catStep2 = `
      <div class="space-y-4">
        <div>
          <div class="flex justify-between items-center mb-1">
            <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted">Sport Card Image URL / Path *</label>
            <span class="text-[11px] text-vh-muted">Rendered with low-opacity overlay</span>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <input type="text" name="image" id="cat-input-image" class="vh-input" style="flex:1; min-width:180px;" value="${window.VH.utils.escapeHTML(currentImage)}" placeholder="e.g. assets/sports-football.jpg" required>
            <label class="vh-file-browse-btn" for="cat-file-upload">
              <span>📁 Browse File</span>
              <input type="file" id="cat-file-upload" accept="image/*" style="display:none;">
            </label>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] font-bold uppercase tracking-wider text-vh-muted">Quick Assets:</span>
          <button type="button" class="cat-asset-preset px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EFF4F1] hover:bg-[#E2E6E3] text-[#1E2E26]" data-src="assets/news-basketball.jpg">Basketball</button>
          <button type="button" class="cat-asset-preset px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EFF4F1] hover:bg-[#E2E6E3] text-[#1E2E26]" data-src="assets/news-volleyball.jpg">Volleyball</button>
          <button type="button" class="cat-asset-preset px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EFF4F1] hover:bg-[#E2E6E3] text-[#1E2E26]" data-src="assets/sports-football.jpg">Football</button>
          <button type="button" class="cat-asset-preset px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EFF4F1] hover:bg-[#E2E6E3] text-[#1E2E26]" data-src="assets/sports-track.jpg">Track & Field</button>
          <button type="button" class="cat-asset-preset px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EFF4F1] hover:bg-[#E2E6E3] text-[#1E2E26]" data-src="assets/hero-athletes.jpg">Athletes Composite</button>
        </div>
      </div>
    `;

    const catStep3 = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        <div class="space-y-3">
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted">Card Gradient Background Style *</label>
          <select id="cat-select-gradient-preset" class="vh-select text-xs">
            <option value="">-- Choose Gradient Preset --</option>
            <option value="linear-gradient(145deg, #1E3828 0%, #0D1812 100%)">Emerald Varsity (Default)</option>
            <option value="linear-gradient(145deg, #163022 0%, #0A140E 100%)">Deep Pine</option>
            <option value="linear-gradient(145deg, #254432 0%, #0F1C15 100%)">Athletic Moss</option>
            <option value="linear-gradient(145deg, #1E2830 0%, #0B1116 100%)">Midnight Slate</option>
            <option value="linear-gradient(145deg, #163838 0%, #091A1A 100%)">Aquatic Teal</option>
            <option value="linear-gradient(145deg, #2A332E 0%, #111613 100%)">Apex Charcoal</option>
          </select>
          <input type="text" name="gradient" id="cat-input-gradient" class="vh-input text-xs font-mono" value="${window.VH.utils.escapeHTML(currentGradient)}" placeholder="linear-gradient(...)" required>
        </div>
        <div class="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F9FAF9] border border-vh-border">
          <span class="text-[10px] font-bold uppercase tracking-wider text-vh-muted mb-2">Live Public Card Preview</span>
          <div class="w-32 h-32 vh-sport-card" id="cat-preview-card" style="background: ${currentGradient};">
            <img id="cat-preview-img" src="${currentImage}" class="vh-sport-card-bg" alt="Preview" onerror="this.onerror=null; this.src='assets/hero-athletes.jpg'">
            <div class="vh-sport-card-overlay" id="cat-preview-overlay" style="background: ${currentGradient};"></div>
            <div class="vh-sport-card-content">
              <div class="vh-sport-card-icon" id="cat-preview-icon">
                ${(window.VH.viewer && window.VH.viewer.getSportIconSvg) ? window.VH.viewer.getSportIconSvg(currentIcon) : '🏅'}
              </div>
              <span class="vh-sport-card-title text-[11px]" id="cat-preview-title">${window.VH.utils.escapeHTML(category.name || 'Sport Name')}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    launchVerifyFlowModal({
      badge: isEdit ? 'DISCIPLINE CONFIGURATION' : 'NEW VARSITY SPORT',
      title: isEdit ? `Edit Category: ${category.name}` : 'Add Athletic Category',
      formId: 'form-category',
      submitLabel: isEdit ? 'Verify & Update Category' : 'Verify & Save Category',
      completeTitle: isEdit ? 'Category Updated' : 'Athletic Category Added',
      completeDesc: 'Sport discipline card and roster filter are live.',
      subtitles: [
        'Step 1: Sport Identity, Team Name & Division',
        'Step 2: Card Image & File Browse Upload',
        'Step 3: Gradient Theme & Live Card Preview',
        'Verifying discipline configuration...',
        'Athletic category saved'
      ],
      checks: ['Validating Sport Code & Team', 'Preparing Card Imagery', 'Syncing Discipline Directory'],
      steps: [catStep1, catStep2, catStep3],
      onMount: function() {
        const inputName = document.getElementById('cat-input-name');
        const inputImage = document.getElementById('cat-input-image');
        const inputGradient = document.getElementById('cat-input-gradient');
        const selectPreset = document.getElementById('cat-select-gradient-preset');
        const selectIcon = document.getElementById('cat-input-icon');
        const previewCard = document.getElementById('cat-preview-card');
        const previewImg = document.getElementById('cat-preview-img');
        const previewOverlay = document.getElementById('cat-preview-overlay');
        const previewTitle = document.getElementById('cat-preview-title');
        const previewIcon = document.getElementById('cat-preview-icon');

        function updateCardPreview() {
          if (previewTitle && inputName) previewTitle.textContent = inputName.value.trim() || 'Sport Name';
          if (previewImg && inputImage) previewImg.src = inputImage.value.trim() || 'assets/news-basketball.jpg';
          if (inputGradient) {
            const gradVal = inputGradient.value.trim() || 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)';
            if (previewCard) previewCard.style.background = gradVal;
            if (previewOverlay) previewOverlay.style.background = gradVal;
          }
          if (previewIcon && selectIcon && window.VH.viewer && window.VH.viewer.getSportIconSvg) {
            previewIcon.innerHTML = window.VH.viewer.getSportIconSvg(selectIcon.value);
          }
        }

        bindFileImageUpload('cat-file-upload', 'cat-input-image', function(src) {
          if (previewImg) previewImg.src = src || 'assets/hero-athletes.jpg';
        });

        if (inputName) inputName.addEventListener('input', updateCardPreview);
        if (inputImage) inputImage.addEventListener('input', updateCardPreview);
        if (inputGradient) inputGradient.addEventListener('input', updateCardPreview);
        if (selectIcon) selectIcon.addEventListener('change', updateCardPreview);
        if (selectPreset) {
          selectPreset.addEventListener('change', (e) => {
            if (e.target.value) { inputGradient.value = e.target.value; updateCardPreview(); }
          });
        }
        document.querySelectorAll('#form-category .cat-asset-preset').forEach(btn => {
          btn.addEventListener('click', () => {
            const src = btn.getAttribute('data-src');
            if (src && inputImage) { inputImage.value = src; updateCardPreview(); }
          });
        });
      },
      onSubmit: function(form, runVerifyFlow) {
        const data = {
          name: form.name.value.trim(),
          code: form.code.value.trim().toUpperCase(),
          teamName: form.teamName.value.trim(),
          genderDivision: form.genderDivision.value,
          gender: form.genderDivision.value,
          description: form.description.value.trim(),
          image: form.image.value.trim() || 'assets/news-basketball.jpg',
          gradient: form.gradient.value.trim() || 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)',
          icon: form.icon ? form.icon.value : (category.icon || 'basketball')
        };
        if (!data.id && !isEdit) data.id = window.VH.utils.slugify(data.name);

        if (isEdit) {
          window.VH.records.categories.update(catId, data);
          showToast(`Category ${data.name} updated.`);
        } else {
          window.VH.records.categories.create(data);
          showToast(`Category ${data.name} created successfully.`);
        }
        runVerifyFlow(() => renderCategoriesModule(mount));
      }
    });
  }

  window.VH.adminModules.openCategoryForm = openCategoryForm;
  window.VH.adminModules.editCategory = function(id) {
    const mount = document.getElementById('admin-main-mount');
    openCategoryForm(id, mount);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  window.VH.adminModules.deleteCategory = function(id) {
    const cat = window.VH.records.categories.get(id);
    if (!cat) return;

    window.VH.admin.confirmDelete(
      `Delete Category: ${cat.name}?`,
      `Are you sure you want to delete category "${cat.name}" (${cat.teamName})? This will also affect linked schedule records.`,
      function() {
        window.VH.records.categories.remove(id);
        showToast(`Category ${cat.name} deleted.`);
        const mount = document.getElementById('admin-main-mount');
        renderCategoriesModule(mount);
      }
    );
  };

  // =========================================================================
  // MODULE 4: GAME SCHEDULES (schedules)
  // =========================================================================
  window.VH.adminModules['schedules'] = function(mount) {
    renderSchedulesModule(mount);
  };

  function renderSchedulesModule(mount) {
    const games = window.VH.records.games.list();
    const categories = window.VH.records.categories.list();

    let filtered = games;
    if (activeScheduleFilter.category !== 'ALL') {
      filtered = filtered.filter(g => g.categoryId === activeScheduleFilter.category);
    }
    if (activeScheduleFilter.division && activeScheduleFilter.division !== 'ALL') {
      filtered = filtered.filter(g => {
        const cat = categories.find(c => c.id === g.categoryId);
        const gDiv = String(g.division || g.divisionId || (cat && (cat.genderDivision || cat.gender)) || '').toLowerCase();
        if (activeScheduleFilter.division === "Men's") return /\bmen'?s?\b/i.test(gDiv);
        if (activeScheduleFilter.division === "Women's") return /\bwomen'?s?\b/i.test(gDiv);
        if (activeScheduleFilter.division === 'Co-Ed') return gDiv.includes('co-ed') || gDiv.includes('coed');
        return true;
      });
    }
    if (activeScheduleFilter.status !== 'ALL') {
      filtered = filtered.filter(g => g.status === activeScheduleFilter.status);
    }

    // Sort by date desc
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    mount.innerHTML = `
      <div class="space-y-6">

        <!-- Controls Header -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-vh-border-subtle">
            <div>
              <span class="vh-pill-tag mb-1">SEASON CALENDAR</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">Game Schedules & Fixtures (${games.length})</h2>
              <p class="text-xs text-vh-muted mt-1">
                Manage upcoming matches, division classification (Men's / Women's), live scores, and automatic standings.
              </p>
            </div>
            <button type="button" id="btn-add-game" class="vh-pill-btn text-xs">
              <span>+ Schedule Match</span>
            </button>
          </div>

          <!-- Filter Bar -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Filter by Discipline</label>
              <select id="filter-game-category" class="vh-select text-xs">
                <option value="ALL">All Categories</option>
                ${categories.map(c => `
                  <option value="${c.id}" ${activeScheduleFilter.category === c.id ? 'selected' : ''}>
                    ${window.VH.utils.escapeHTML(c.name)}
                  </option>
                `).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Filter by Division</label>
              <select id="filter-game-division" class="vh-select text-xs">
                <option value="ALL" ${activeScheduleFilter.division === 'ALL' ? 'selected' : ''}>All Divisions</option>
                <option value="Men's" ${activeScheduleFilter.division === "Men's" ? 'selected' : ''}>Men's Division</option>
                <option value="Women's" ${activeScheduleFilter.division === "Women's" ? 'selected' : ''}>Women's Division</option>
                <option value="Co-Ed" ${activeScheduleFilter.division === 'Co-Ed' ? 'selected' : ''}>Co-Ed</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Filter by Game Status</label>
              <select id="filter-game-status" class="vh-select text-xs">
                <option value="ALL">All Match Statuses</option>
                <option value="Scheduled" ${activeScheduleFilter.status === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
                <option value="Live" ${activeScheduleFilter.status === 'Live' ? 'selected' : ''}>Live In-Progress</option>
                <option value="Completed" ${activeScheduleFilter.status === 'Completed' ? 'selected' : ''}>Completed (Final)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Form Drawer Container -->
        <div id="game-form-container"></div>

        <!-- Schedules Table / List -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none space-y-4">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-vh-border-subtle text-xs uppercase font-bold tracking-wider text-vh-muted">
                  <th class="py-3 px-4">Date & Time</th>
                  <th class="py-3 px-4">Discipline</th>
                  <th class="py-3 px-4">Matchup (Home vs Away)</th>
                  <th class="py-3 px-4">Venue</th>
                  <th class="py-3 px-4">Result / Status</th>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-vh-border-subtle">
                ${filtered.length === 0 ? `
                  <tr>
                    <td colspan="6" class="py-8 text-center text-vh-muted">
                      No game records found for the active filter.
                    </td>
                  </tr>
                ` : filtered.map(g => {
                  const cat = categories.find(c => c.id === g.categoryId) || { name: g.categoryId };
                  const isCompleted = g.status === 'Completed';
                  const isLive = g.status === 'Live';

                  let statusBadgeClass = 'bg-[#F9FAF9] text-vh-muted border-vh-border-subtle';
                  if (isCompleted) statusBadgeClass = 'bg-vh-dark text-white border-vh-dark';
                  if (isLive) statusBadgeClass = 'bg-[#D93829] text-white border-[#D93829] animate-pulse';

                  return `
                    <tr class="hover:bg-[#F9FAF9] transition-colors">
                      <td class="py-4 px-4 text-xs">
                        <div class="font-bold text-vh-dark">${window.VH.utils.formatDate(g.date)}</div>
                        <div class="text-vh-muted">${window.VH.utils.formatTime(g.time)}</div>
                      </td>
                      <td class="py-4 px-4 text-xs font-semibold">
                        <div>${window.VH.utils.escapeHTML(cat.name)}</div>
                        <span class="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold uppercase bg-[#F0FDF4] text-[#14532D] border border-[#BBF7D0]">
                          ${window.VH.utils.escapeHTML(g.division || g.divisionId || cat.genderDivision || cat.gender || "Men's")}
                        </span>
                      </td>
                      <td class="py-4 px-4">
                        <div class="font-bold text-sm text-vh-dark">
                          ${window.VH.utils.escapeHTML(g.homeTeam || 'Apex State')}
                          <span class="text-vh-muted font-normal text-xs mx-1">vs</span>
                          ${window.VH.utils.escapeHTML(g.awayTeam || g.opponent)}
                        </div>
                      </td>
                      <td class="py-4 px-4 text-xs text-vh-muted">
                        ${window.VH.utils.escapeHTML(g.venue || 'Campus Field')}
                      </td>
                      <td class="py-4 px-4">
                        <div class="inline-flex items-center gap-2">
                          <span class="px-2.5 py-1 rounded-full text-xs font-bold border ${statusBadgeClass}">
                            ${g.status}
                          </span>
                          ${(isCompleted || isLive) ? `
                            <span class="font-serif font-bold text-sm text-vh-dark">
                              ${g.homeScore !== null && g.homeScore !== undefined ? g.homeScore : 0} - ${g.awayScore !== null && g.awayScore !== undefined ? g.awayScore : 0}
                            </span>
                          ` : ''}
                        </div>
                      </td>
                      <td class="py-4 px-4 text-right">
                        <div class="inline-flex items-center gap-2">
                          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs py-1 px-3" onclick="window.VH.adminModules.editGame('${g.id}')">
                            Edit / Scores
                          </button>
                          <button type="button" class="vh-pill-btn bg-[#D93829] text-white border-[#D93829] text-xs py-1 px-3" onclick="window.VH.adminModules.deleteGame('${g.id}')">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;

    document.getElementById('btn-add-game').addEventListener('click', () => {
      openGameForm(null, mount);
    });

    document.getElementById('filter-game-category').addEventListener('change', (e) => {
      activeScheduleFilter.category = e.target.value;
      renderSchedulesModule(mount);
    });

    const filterDivEl = document.getElementById('filter-game-division');
    if (filterDivEl) {
      filterDivEl.addEventListener('change', (e) => {
        activeScheduleFilter.division = e.target.value;
        renderSchedulesModule(mount);
      });
    }

    document.getElementById('filter-game-status').addEventListener('change', (e) => {
      activeScheduleFilter.status = e.target.value;
      renderSchedulesModule(mount);
    });
  }

  function openGameForm(gameId, mount) {
    const isEdit = Boolean(gameId);
    const game = isEdit ? window.VH.records.games.get(gameId) : {
      categoryId: window.VH.records.categories.list()[0]?.id || 'cat_basketball',
      division: "Men's",
      date: new Date().toISOString().split('T')[0],
      time: '18:00',
      venue: 'Apex Main Fieldhouse',
      homeTeam: 'Apex State',
      opponent: '',
      status: 'Scheduled',
      homeScore: '',
      awayScore: '',
      notes: ''
    };

    const categories = window.VH.records.categories.list();
    const container = document.getElementById('game-form-container');
    if (!container) return;

    const currentDiv = game.division || game.divisionId || "Men's";
    const currentOpponentVal = String(game.awayTeam || game.opponent || '').trim();
    const esc = window.VH.utils.escapeHTML;

    function getOpponentBuckets(catId) {
      const allCats = window.VH.records.categories ? window.VH.records.categories.list() : [];
      const activeCat = allCats.find(c => c.id === catId);
      const homeSet = new Set(['apex', 'apex state', String((activeCat && activeCat.teamName) || '').trim().toLowerCase()]);
      allCats.forEach(c => { if (c.teamName) homeSet.add(String(c.teamName).trim().toLowerCase()); });

      const catSeen = new Set();
      const catOpponents = [];
      const addCatTeam = (name) => {
        const clean = String(name || '').trim();
        const low = clean.toLowerCase();
        if (!clean || homeSet.has(low) || catSeen.has(low)) return;
        catSeen.add(low);
        catOpponents.push(clean);
      };

      if (window.VH.records.teams) {
        window.VH.records.teams.list(t => t.categoryId === catId && !t.isHomeTeam).forEach(t => addCatTeam(t.name));
      }
      if (window.VH.records.standings) {
        const st = window.VH.records.standings.get(catId);
        if (st && Array.isArray(st.teams)) {
          st.teams.filter(t => !t.isHomeTeam).forEach(t => addCatTeam(t.team));
        }
      }
      if (window.VH.records.games) {
        window.VH.records.games.list(g => g.categoryId === catId).forEach(g => {
          addCatTeam(g.awayTeam || g.opponent);
          addCatTeam(g.homeTeam);
        });
      }

      const otherSeen = new Set();
      const otherOpponents = [];
      const addOtherTeam = (name) => {
        const clean = String(name || '').trim();
        const low = clean.toLowerCase();
        if (!clean || homeSet.has(low) || catSeen.has(low) || otherSeen.has(low)) return;
        otherSeen.add(low);
        otherOpponents.push(clean);
      };
      if (window.VH.records.teams) {
        window.VH.records.teams.list(t => !t.isHomeTeam).forEach(t => addOtherTeam(t.name));
      }
      if (window.VH.records.games) {
        window.VH.records.games.list().forEach(g => {
          addOtherTeam(g.awayTeam || g.opponent);
          addOtherTeam(g.homeTeam);
        });
      }
      ['Coast Mariners', 'Valley Phoenix', 'Metro Rangers', 'State Cougars', 'Summit Timberwolves', 'Summit FC'].forEach(addOtherTeam);

      return { catOpponents, otherOpponents };
    }

    function buildOpponentOptionsHtml(catId, selectedName) {
      const { catOpponents, otherOpponents } = getOpponentBuckets(catId);
      const selLow = String(selectedName || '').trim().toLowerCase();
      const allKnown = catOpponents.concat(otherOpponents);
      const hasMatch = selLow && allKnown.some(t => t.toLowerCase() === selLow);
      const isCustom = Boolean(selLow && !hasMatch);

      let html = `<option value="">-- Select Opponent Team --</option>`;
      if (catOpponents.length > 0) {
        html += `<optgroup label="Registered Sport Opponents">`;
        html += catOpponents.map(name => `<option value="${esc(name)}" ${name.toLowerCase() === selLow ? 'selected' : ''}>${esc(name)}</option>`).join('');
        html += `</optgroup>`;
      }
      if (otherOpponents.length > 0) {
        html += `<optgroup label="Conference Opponents">`;
        html += otherOpponents.map(name => `<option value="${esc(name)}" ${name.toLowerCase() === selLow ? 'selected' : ''}>${esc(name)}</option>`).join('');
        html += `</optgroup>`;
      }
      html += `<option value="__CUSTOM__" ${isCustom ? 'selected' : ''}>+ Enter Custom Opponent...</option>`;
      return { html, isCustom };
    }

    const initialOpp = buildOpponentOptionsHtml(game.categoryId, currentOpponentVal);

    const gameStep1 = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Discipline *</label>
          <select name="categoryId" id="game-category-select" class="vh-select" required>
            ${categories.map(c => `<option value="${c.id}" ${game.categoryId === c.id ? 'selected' : ''}>${esc(c.name)} (${esc(c.teamName)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Division *</label>
          <select name="division" class="vh-select" required>
            <option value="Men's" ${currentDiv === "Men's" ? 'selected' : ''}>Men's Division</option>
            <option value="Women's" ${currentDiv === "Women's" ? 'selected' : ''}>Women's Division</option>
            <option value="Co-Ed" ${currentDiv === 'Co-Ed' ? 'selected' : ''}>Co-Ed Division</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Home Team *</label>
          <input type="text" name="homeTeam" id="game-home-team-input" class="vh-input" value="${esc(game.homeTeam || 'Apex State')}" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Away Team / Opponent *</label>
          <select name="opponentSelect" id="game-opponent-select" class="vh-select" required>
            ${initialOpp.html}
          </select>
          <div id="game-opponent-custom-wrap" class="mt-2 ${initialOpp.isCustom ? '' : 'hidden'}">
            <input type="text" name="opponentCustom" id="game-opponent-custom" class="vh-input text-xs" value="${esc(initialOpp.isCustom ? currentOpponentVal : '')}" placeholder="Enter custom opponent team name">
          </div>
        </div>
      </div>
    `;

    const gameStep2 = `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Match Date *</label>
          <input type="date" name="date" class="vh-input" value="${game.date || ''}" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Scheduled Time *</label>
          <input type="time" name="time" class="vh-input" value="${game.time || '18:00'}" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Competition Venue *</label>
          <input type="text" name="venue" class="vh-input" value="${window.VH.utils.escapeHTML(game.venue || '')}" required>
        </div>
      </div>
    `;

    const gameStep3 = `
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Match Status *</label>
            <select name="status" id="game-form-status" class="vh-select" required>
              <option value="Scheduled" ${game.status === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="Live" ${game.status === 'Live' ? 'selected' : ''}>Live In-Progress</option>
              <option value="Completed" ${game.status === 'Completed' ? 'selected' : ''}>Completed (Final)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Home Score</label>
            <input type="number" id="game-home-score" name="homeScore" class="vh-input" value="${game.homeScore !== undefined && game.homeScore !== null ? game.homeScore : ''}">
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Away Score</label>
            <input type="number" id="game-away-score" name="awayScore" class="vh-input" value="${game.awayScore !== undefined && game.awayScore !== null ? game.awayScore : ''}">
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Notes / Game Highlights</label>
          <input type="text" name="notes" class="vh-input" value="${window.VH.utils.escapeHTML(game.notes || '')}" placeholder="Optional match recap or broadcast notes">
        </div>
      </div>
    `;

    launchVerifyFlowModal({
      badge: isEdit ? 'FIXTURE MANAGEMENT' : 'NEW COMPETITION',
      title: isEdit ? 'Edit Match & Enter Scores' : 'Schedule Match Fixture',
      formId: 'form-game',
      submitLabel: isEdit ? 'Verify & Update Fixture' : 'Verify & Save Match',
      completeTitle: isEdit ? 'Fixture Updated' : 'Match Fixture Scheduled',
      completeDesc: 'Schedule calendar and conference standings have been updated.',
      subtitles: [
        'Step 1: Sport Discipline & Matchup',
        'Step 2: Date, Time & Competition Venue',
        'Step 3: Match Status & Scoreboard',
        'Verifying fixture & recalculating standings...',
        'Match fixture synced'
      ],
      checks: ['Validating Matchup & Venue', 'Checking Schedule Conflict', 'Recalculating Standings'],
      steps: [gameStep1, gameStep2, gameStep3],
      onMount: function() {
        const catSel = document.getElementById('game-category-select');
        const oppSel = document.getElementById('game-opponent-select');
        const customWrap = document.getElementById('game-opponent-custom-wrap');
        const customInp = document.getElementById('game-opponent-custom');
        const homeInp = document.getElementById('game-home-team-input');

        const toggleCustomOpp = () => {
          if (!oppSel || !customWrap) return;
          const useCustom = oppSel.value === '__CUSTOM__';
          customWrap.classList.toggle('hidden', !useCustom);
          if (customInp) customInp.required = useCustom;
        };

        if (oppSel && typeof oppSel.addEventListener === 'function') {
          oppSel.addEventListener('change', toggleCustomOpp);
        }
        if (catSel && typeof catSel.addEventListener === 'function') {
          catSel.addEventListener('change', (e) => {
            const nextCatId = e.target.value;
            const prevOpp = oppSel && oppSel.value !== '__CUSTOM__' ? oppSel.value : '';
            const nextOpts = buildOpponentOptionsHtml(nextCatId, prevOpp);
            if (oppSel) oppSel.innerHTML = nextOpts.html;
            toggleCustomOpp();
            if (!isEdit && homeInp) {
              const catObj = categories.find(c => c.id === nextCatId);
              if (catObj && catObj.teamName && (!homeInp.value || homeInp.value === 'Apex State' || categories.some(c => c.teamName === homeInp.value))) {
                homeInp.value = catObj.teamName;
              }
            }
          });
        }
        toggleCustomOpp();
      },
      onSubmit: function(form, runVerifyFlow, showErrors) {
        const hScoreVal = form.homeScore.value;
        const aScoreVal = form.awayScore.value;
        const oppSelVal = form.opponentSelect ? form.opponentSelect.value : '';
        const oppCustomVal = form.opponentCustom ? form.opponentCustom.value.trim() : '';
        const resolvedOpponent = oppSelVal === '__CUSTOM__' ? oppCustomVal : oppSelVal.trim();
        if (!resolvedOpponent) {
          if (typeof showErrors === 'function') showErrors('Please select an opponent team from the dropdown.');
          return;
        }
        const data = {
          categoryId: form.categoryId.value,
          division: form.division ? form.division.value : "Men's",
          homeTeam: form.homeTeam.value.trim(),
          awayTeam: resolvedOpponent,
          opponent: resolvedOpponent,
          date: form.date.value,
          time: form.time.value,
          venue: form.venue.value.trim(),
          status: form.status.value,
          homeScore: hScoreVal !== '' ? parseInt(hScoreVal, 10) : null,
          awayScore: aScoreVal !== '' ? parseInt(aScoreVal, 10) : null,
          notes: form.notes.value.trim()
        };

        if (isEdit) {
          window.VH.records.games.update(gameId, data);
        } else {
          window.VH.records.games.create(data);
        }
        recalculateCategoryStandings(data.categoryId);
        showToast('Match fixture saved. Standings updated.');
        runVerifyFlow(() => renderSchedulesModule(mount));
      }
    });
  }

  window.VH.adminModules.openGameForm = openGameForm;

  function recalculateCategoryStandings(categoryId) {
    if (!categoryId) return;
    const allGames = window.VH.records.games.list();
    const calculatedTeams = window.VH.services.standings.calculateFromGames(allGames, categoryId);

    // Preserve any custom teams added in Manage Teams for this category
    if (window.VH.records.teams) {
      const registeredTeams = window.VH.records.teams.list(t => t.categoryId === categoryId);
      registeredTeams.forEach(rt => {
        const exists = calculatedTeams.some(ct => String(ct.team || '').toLowerCase() === String(rt.name || '').toLowerCase());
        if (!exists && rt.name) {
          const pf = Number(rt.pointsFor) || 0;
          const pa = Number(rt.pointsAgainst) || 0;
          calculatedTeams.push({
            team: rt.name,
            played: Number(rt.played) || 0,
            won: Number(rt.won) || 0,
            lost: Number(rt.lost) || 0,
            drawn: Number(rt.drawn) || 0,
            pointsFor: pf,
            pointsAgainst: pa,
            diff: pf - pa,
            pts: Number(rt.pts) || 0,
            isHomeTeam: Boolean(rt.isHomeTeam)
          });
        }
      });
    }

    const existingStandings = window.VH.records.standings.get(categoryId) || {};
    const overrides = existingStandings.overrides || {};
    const finalRankings = window.VH.services.standings.applyOverrides(calculatedTeams, overrides);

    window.VH.records.standings.save(categoryId, {
      teams: finalRankings,
      overrides: overrides,
      lastUpdated: new Date().toISOString()
    });
  }

  window.VH.adminModules.editGame = function(id) {
    const mount = document.getElementById('admin-main-mount');
    openGameForm(id, mount);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  window.VH.adminModules.deleteGame = function(id) {
    const game = window.VH.records.games.get(id);
    if (!game) return;

    window.VH.admin.confirmDelete(
      `Delete Game Fixture?`,
      `Are you sure you want to delete fixture between ${game.homeTeam} and ${game.opponent} on ${game.date}?`,
      function() {
        const catId = game.categoryId;
        window.VH.records.games.remove(id);
        if (game.status === 'Completed') {
          recalculateCategoryStandings(catId);
        }
        showToast('Game fixture deleted.');
        const mount = document.getElementById('admin-main-mount');
        renderSchedulesModule(mount);
      }
    );
  };

  // =========================================================================
  // MODULE 5: RANKS & STANDINGS (ranks)
  // =========================================================================
  window.VH.adminModules['ranks'] = function(mount) {
    renderRanksModule(mount);
  };

  function renderRanksModule(mount) {
    const categories = window.VH.records.categories.list();
    if (!currentRanksCategory && categories.length > 0) {
      currentRanksCategory = categories[0].id;
    }

    const currentCat = categories.find(c => c.id === currentRanksCategory) || categories[0];
    const categoryId = currentCat ? currentCat.id : 'basketball';

    // Retrieve or calculate standings
    let standingsRecord = window.VH.records.standings.get(categoryId);
    if (!standingsRecord || !standingsRecord.teams) {
      recalculateCategoryStandings(categoryId);
      standingsRecord = window.VH.records.standings.get(categoryId) || { teams: [] };
    }

    const teams = standingsRecord.teams || [];
    const overrides = standingsRecord.overrides || {};
    const allGames = window.VH.records.games.list();
    const customTeams = (window.VH.records.teams && typeof window.VH.records.teams.list === 'function')
      ? window.VH.records.teams.list(t => t.categoryId === categoryId)
      : [];
    const byDivision = (window.VH.services.standings && typeof window.VH.services.standings.calculateByDivision === 'function')
      ? window.VH.services.standings.calculateByDivision(allGames, categoryId, (currentCat && currentCat.teamName) || 'APEX', overrides, customTeams)
      : { mens: teams, womens: [] };

    const renderRanksDivTable = (divisionLabel, divTeams) => `
      <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none space-y-4">
        <div class="flex flex-wrap justify-between items-center gap-2 mb-2">
          <div class="flex items-center gap-2.5 flex-wrap">
            <h3 class="text-xl font-serif font-bold text-vh-dark">
              ${window.VH.utils.escapeHTML(currentCat.name)} — ${divisionLabel}
            </h3>
            <span class="vh-pill-tag">${divisionLabel}</span>
          </div>
          <span class="text-xs text-vh-muted">
            Last updated: ${standingsRecord.lastUpdated ? window.VH.utils.formatDate(standingsRecord.lastUpdated) : 'Current'}
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-vh-border-subtle text-xs uppercase font-bold tracking-wider text-vh-muted">
                <th class="py-3 px-4">Rank</th>
                <th class="py-3 px-4">Team</th>
                <th class="py-3 px-3 text-center">P</th>
                <th class="py-3 px-3 text-center">W</th>
                <th class="py-3 px-3 text-center">L</th>
                <th class="py-3 px-3 text-center">D</th>
                <th class="py-3 px-3 text-center">PF</th>
                <th class="py-3 px-3 text-center">PA</th>
                <th class="py-3 px-3 text-center">GD</th>
                <th class="py-3 px-4 text-center font-bold text-vh-dark">PTS</th>
                <th class="py-3 px-4">Notes</th>
                <th class="py-3 px-4 text-right">Override</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-vh-border-subtle">
              ${divTeams.length === 0 ? `
                <tr>
                  <td colspan="12" class="py-8 text-center text-vh-muted">
                    No record yet for ${window.VH.utils.escapeHTML(currentCat.name)} (${divisionLabel}).
                  </td>
                </tr>
              ` : divTeams.map((t, idx) => {
                const hasOverride = overrides[t.team];
                return `
                  <tr class="hover:bg-[#F9FAF9] transition-colors ${t.isHomeTeam ? 'bg-[#F9FAF9] font-semibold' : ''}">
                    <td class="py-4 px-4 font-bold text-vh-dark">
                      #${t.rank || idx + 1}
                    </td>
                    <td class="py-4 px-4">
                      <div class="font-bold text-vh-dark flex items-center gap-2">
                        <span>${window.VH.utils.escapeHTML(t.team)}</span>
                        ${t.isHomeTeam ? '<span class="px-2 py-0.5 rounded-full text-[10px] bg-vh-dark text-white font-bold">HOME</span>' : ''}
                      </div>
                    </td>
                    <td class="py-4 px-3 text-center text-xs">${t.played}</td>
                    <td class="py-4 px-3 text-center text-xs font-semibold text-[#15803D]">${t.won}</td>
                    <td class="py-4 px-3 text-center text-xs text-[#B91C1C]">${t.lost}</td>
                    <td class="py-4 px-3 text-center text-xs text-vh-muted">${t.drawn}</td>
                    <td class="py-4 px-3 text-center text-xs">${t.pointsFor}</td>
                    <td class="py-4 px-3 text-center text-xs">${t.pointsAgainst}</td>
                    <td class="py-4 px-3 text-center text-xs font-semibold ${t.diff >= 0 ? 'text-vh-dark' : 'text-[#B91C1C]'}">
                      ${t.diff > 0 ? '+' + t.diff : t.diff}
                    </td>
                    <td class="py-4 px-4 text-center font-bold text-base text-vh-dark">
                      ${t.pts}
                    </td>
                    <td class="py-4 px-4 text-xs">
                      ${hasOverride ? `
                        <span class="inline-block px-2 py-0.5 rounded-full text-[10px] bg-[#FEF2F2] text-[#B91C1C] border border-[#D93829]" title="${window.VH.utils.escapeHTML(hasOverride.reason || '')}">
                          Manual: ${window.VH.utils.escapeHTML(hasOverride.reason || 'Overridden')}
                        </span>
                      ` : '<span class="text-vh-muted">—</span>'}
                    </td>
                    <td class="py-4 px-4 text-right">
                      <button 
                        type="button" 
                        class="vh-pill-btn vh-pill-btn--outline text-xs py-1 px-3"
                        onclick="window.VH.adminModules.openStandingsOverrideModal('${encodeURIComponent(t.team)}')"
                      >
                        Override
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    mount.innerHTML = `
      <div class="space-y-6">

        <!-- Category Selector Strip -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-vh-border-subtle">
            <div>
              <span class="vh-pill-tag mb-1">CONFERENCE LEADERBOARDS</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">Ranks & Standings Management</h2>
              <p class="text-xs text-vh-muted mt-1">
                Auto-calculated from official game results by Men's &amp; Women's divisions with manual override capabilities.
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" class="vh-pill-btn text-xs" onclick="window.VH.admin.switchModule('manage-teams')">
                🛡️ Manage Teams & Logos →
              </button>
              <button type="button" id="btn-recalc-standings" class="vh-pill-btn vh-pill-btn--outline text-xs">
                🔄 Recalculate from Games
              </button>
              <button type="button" id="btn-reset-overrides" class="vh-pill-btn text-xs bg-[#D93829] text-white border-[#D93829]">
                Reset Overrides
              </button>
            </div>
          </div>

          <!-- Category Pills Tabs -->
          <div class="flex flex-wrap gap-2">
            ${categories.map(c => `
              <button 
                type="button" 
                class="vh-pill-btn text-xs ${c.id === categoryId ? 'bg-vh-dark text-white' : 'vh-pill-btn--outline'}"
                onclick="window.VH.adminModules.switchRanksCategory('${c.id}')"
              >
                ${window.VH.utils.escapeHTML(c.name)} (${c.code})
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Override Form Mount -->
        <div id="standings-override-container"></div>

        <!-- Men's & Women's Division Standings Tables -->
        ${renderRanksDivTable("Men's Division", byDivision.mens || [])}
        ${renderRanksDivTable("Women's Division", byDivision.womens || [])}

      </div>
    `;

    document.getElementById('btn-recalc-standings').addEventListener('click', () => {
      recalculateCategoryStandings(categoryId);
      showToast('Standings recalculated from completed match fixtures.');
      renderRanksModule(mount);
    });

    document.getElementById('btn-reset-overrides').addEventListener('click', () => {
      window.VH.admin.confirmDelete(
        'Reset Manual Overrides?',
        'Are you sure you want to clear all manual point/rank overrides for this category and revert purely to game scores?',
        function() {
          window.VH.records.standings.save(categoryId, {
            teams: [],
            overrides: {},
            lastUpdated: new Date().toISOString()
          });
          recalculateCategoryStandings(categoryId);
          showToast('Manual overrides cleared.');
          renderRanksModule(mount);
        }
      );
    });
  }

  window.VH.adminModules.switchRanksCategory = function(catId) {
    currentRanksCategory = catId;
    const mount = document.getElementById('admin-main-mount');
    renderRanksModule(mount);
  };

  window.VH.adminModules.openStandingsOverrideModal = function(encodedTeamName) {
    const teamName = decodeURIComponent(encodedTeamName);
    const container = document.getElementById('standings-override-container');
    if (!container) return;

    const standings = window.VH.records.standings.get(currentRanksCategory) || { teams: [] };
    const teamEntry = standings.teams.find(t => t.team === teamName) || {
      team: teamName,
      won: 0,
      lost: 0,
      drawn: 0,
      pts: 0,
      rank: 1
    };

    container.innerHTML = `
      <div class="vh-card bg-vh-card border-2 border-vh-dark rounded-bento p-8 shadow-none mb-6">
        <div class="flex justify-between items-center pb-4 mb-6 border-b border-vh-border-subtle">
          <div>
            <span class="vh-pill-tag mb-1">AUDIT OVERRIDE</span>
            <h3 class="text-2xl font-serif font-bold text-vh-dark">Manual Standings Override: ${window.VH.utils.escapeHTML(teamName)}</h3>
          </div>
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-override-cancel">✕ Close</button>
        </div>

        <form id="form-override" class="space-y-6">
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Wins</label>
              <input type="number" name="won" class="vh-input" value="${teamEntry.won}">
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Losses</label>
              <input type="number" name="lost" class="vh-input" value="${teamEntry.lost}">
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Draws</label>
              <input type="number" name="drawn" class="vh-input" value="${teamEntry.drawn}">
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Total Points</label>
              <input type="number" name="pts" class="vh-input" value="${teamEntry.pts}">
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Fixed Rank</label>
              <input type="number" name="rank" class="vh-input" value="${teamEntry.rank || ''}">
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Reason for Administrative Override *</label>
            <input type="text" name="reason" class="vh-input" placeholder="e.g. Conference Disciplinary Board Forfeit (Ref: CS-2026-9)" required>
          </div>

          <div class="flex justify-end gap-3 pt-4 border-t border-vh-border-subtle">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-override-cancel-bottom">Cancel</button>
            <button type="submit" class="vh-pill-btn text-xs"><span>Apply Override</span></button>
          </div>
        </form>
      </div>
    `;

    const closeForm = () => { container.innerHTML = ''; };
    document.getElementById('btn-override-cancel').addEventListener('click', closeForm);
    document.getElementById('btn-override-cancel-bottom').addEventListener('click', closeForm);

    document.getElementById('form-override').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const overrideData = {
        won: parseInt(form.won.value, 10),
        lost: parseInt(form.lost.value, 10),
        drawn: parseInt(form.drawn.value, 10),
        pts: parseInt(form.pts.value, 10),
        rank: form.rank.value ? parseInt(form.rank.value, 10) : undefined,
        reason: form.reason.value.trim()
      };

      window.VH.records.standings.saveOverride(currentRanksCategory, teamName, overrideData);
      recalculateCategoryStandings(currentRanksCategory);

      showToast(`Manual override applied to ${teamName}.`);
      closeForm();
      const mount = document.getElementById('admin-main-mount');
      renderRanksModule(mount);
    });
  };

  // =========================================================================
  // SUB-MODULE 5B: MANAGE TEAMS & LOGOS (manage-teams)
  // Add/edit teams in standings (reflects on main page) & team logos (reflects in game scheduling)
  // =========================================================================
  window.VH.adminModules['manage-teams'] = function(mount) {
    renderManageTeamsModule(mount);
  };

  function renderManageTeamsModule(mount) {
    const categories = window.VH.records.categories.list();
    if (!currentRanksCategory && categories.length > 0) {
      currentRanksCategory = categories[0].id;
    }
    const currentCat = categories.find(c => c.id === currentRanksCategory) || categories[0];
    const categoryId = currentCat ? currentCat.id : 'cat_basketball';

    let standingsRecord = window.VH.records.standings.get(categoryId);
    if (!standingsRecord || !standingsRecord.teams) {
      recalculateCategoryStandings(categoryId);
      standingsRecord = window.VH.records.standings.get(categoryId) || { teams: [] };
    }
    const teams = standingsRecord.teams || [];

    mount.innerHTML = `
      <div class="space-y-6">
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-vh-border-subtle">
            <div>
              <span class="vh-pill-tag vh-pill-tag--green mb-1">STANDINGS & SCHEDULE LOGOS</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">Manage Teams & Logos</h2>
              <p class="text-xs text-vh-muted mt-1">
                Add or edit teams in conference standings (reflected on the main portal) and upload custom team logos for Game Schedules.
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" onclick="window.VH.admin.switchModule('ranks')">
                ← Back to Standings
              </button>
              <button type="button" id="btn-add-managed-team" class="vh-pill-btn text-xs">
                + Add Team to Standings
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            ${categories.map(c => `
              <button 
                type="button" 
                class="vh-pill-btn text-xs ${c.id === categoryId ? 'bg-vh-dark text-white' : 'vh-pill-btn--outline'}"
                onclick="window.VH.adminModules.switchManageTeamsCategory('${c.id}')"
              >
                ${window.VH.utils.escapeHTML(c.name)} (${c.code})
              </button>
            `).join('')}
          </div>
        </div>

        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex justify-between items-center mb-6">
            <h3 class="text-xl font-serif font-bold text-vh-dark">${window.VH.utils.escapeHTML(currentCat ? currentCat.name : '')} Registered Teams (${teams.length})</h3>
            <span class="text-xs text-vh-muted">Logos sync to Game Scheduling & Public Standings</span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-vh-border-subtle text-xs uppercase font-bold tracking-wider text-vh-muted">
                  <th class="py-3 px-4">Logo</th>
                  <th class="py-3 px-4">Team Name</th>
                  <th class="py-3 px-3 text-center">P</th>
                  <th class="py-3 px-3 text-center">W</th>
                  <th class="py-3 px-3 text-center">L</th>
                  <th class="py-3 px-3 text-center">D</th>
                  <th class="py-3 px-3 text-center">GD</th>
                  <th class="py-3 px-4 text-center">PTS</th>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-vh-border-subtle">
                ${teams.length === 0 ? `
                  <tr>
                    <td colspan="9" class="py-8 text-center text-vh-muted text-xs">No teams in this conference yet. Click "+ Add Team to Standings" to add one.</td>
                  </tr>
                ` : teams.map(t => `
                  <tr class="hover:bg-[#F9FAF9] transition-colors">
                    <td class="py-3 px-4">
                      <div style="display:inline-flex; background:#16211B; padding:4px; border-radius:3px;">
                        ${window.VH.utils.getTeamBadge(t.team, 38)}
                      </div>
                    </td>
                    <td class="py-3 px-4">
                      <div class="font-bold text-vh-dark flex items-center gap-2">
                        <span>${window.VH.utils.escapeHTML(t.team)}</span>
                        ${t.isHomeTeam ? '<span class="px-2 py-0.5 rounded-full text-[10px] bg-vh-dark text-white font-bold">HOME</span>' : ''}
                      </div>
                    </td>
                    <td class="py-3 px-3 text-center text-xs">${t.played}</td>
                    <td class="py-3 px-3 text-center text-xs font-semibold text-[#15803D]">${t.won}</td>
                    <td class="py-3 px-3 text-center text-xs text-[#B91C1C]">${t.lost}</td>
                    <td class="py-3 px-3 text-center text-xs text-vh-muted">${t.drawn}</td>
                    <td class="py-3 px-3 text-center text-xs">${t.diff > 0 ? '+' + t.diff : t.diff}</td>
                    <td class="py-3 px-4 text-center font-bold text-vh-dark">${t.pts}</td>
                    <td class="py-3 px-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs py-1 px-3" onclick="window.VH.adminModules.editManagedTeam('${encodeURIComponent(t.team)}')">Edit & Logo</button>
                        <button type="button" class="vh-pill-btn text-xs py-1 px-3 bg-[#D93829] text-white border-[#D93829]" onclick="window.VH.adminModules.deleteManagedTeam('${encodeURIComponent(t.team)}')">Delete</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const addBtn = document.getElementById('btn-add-managed-team');
    if (addBtn) {
      addBtn.addEventListener('click', () => openManageTeamForm(null, categoryId, mount));
    }
  }

  function openManageTeamForm(existingTeamName, defaultCategoryId, mount) {
    const isEdit = Boolean(existingTeamName);
    const categories = window.VH.records.categories.list();
    const categoryId = defaultCategoryId || currentRanksCategory || (categories[0] ? categories[0].id : 'cat_basketball');
    const standingsRec = window.VH.records.standings.get(categoryId) || { teams: [] };
    const standingEntry = isEdit ? (standingsRec.teams || []).find(t => t.team === existingTeamName) : null;
    const storedTeam = (isEdit && window.VH.records.teams) ? window.VH.records.teams.findByName(existingTeamName) : null;

    const initial = {
      name: existingTeamName || '',
      categoryId: (storedTeam && storedTeam.categoryId) || categoryId,
      division: (storedTeam && storedTeam.division) || (standingEntry && standingEntry.division) || "Men's",
      logo: (storedTeam && storedTeam.logo) || '',
      isHomeTeam: standingEntry ? Boolean(standingEntry.isHomeTeam) : (storedTeam ? Boolean(storedTeam.isHomeTeam) : false),
      played: standingEntry ? standingEntry.played : 0,
      won: standingEntry ? standingEntry.won : 0,
      lost: standingEntry ? standingEntry.lost : 0,
      drawn: standingEntry ? standingEntry.drawn : 0,
      pointsFor: standingEntry ? standingEntry.pointsFor : 0,
      pointsAgainst: standingEntry ? standingEntry.pointsAgainst : 0,
      pts: standingEntry ? standingEntry.pts : 0
    };

    const step1 = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="sm:col-span-2">
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Team Name *</label>
          <input type="text" id="mt-name" class="vh-input" value="${window.VH.utils.escapeHTML(initial.name)}" placeholder="e.g. Valley Phoenix" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Sport Category *</label>
          <select id="mt-category" class="vh-select" required>
            ${categories.map(c => `<option value="${c.id}" ${initial.categoryId === c.id ? 'selected' : ''}>${window.VH.utils.escapeHTML(c.name)} (${c.code})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Division *</label>
          <select id="mt-division" class="vh-select" required>
            <option value="Men's" ${/women/i.test(initial.division) ? '' : 'selected'}>Men's Division</option>
            <option value="Women's" ${/women/i.test(initial.division) ? 'selected' : ''}>Women's Division</option>
          </select>
        </div>
        <div class="flex items-center gap-2 sm:col-span-2 pt-1">
          <input type="checkbox" id="mt-home" ${initial.isHomeTeam ? 'checked' : ''} style="width:18px; height:18px; accent-color:#0e8140;">
          <label for="mt-home" class="text-xs font-bold text-vh-dark cursor-pointer">Mark as Host / Home Varsity Team</label>
        </div>
      </div>
    `;

    const step2 = `
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Team Logo (Reflects in Standings & Game Scheduling)</label>
          <div class="flex items-center gap-2 flex-wrap">
            <input type="text" id="mt-logo" class="vh-input text-xs" style="flex:1; min-width:180px;" value="${window.VH.utils.escapeHTML(initial.logo)}" placeholder="Upload logo image or paste URL...">
            <label class="vh-file-browse-btn" for="mt-logo-file">
              <span>📁 Browse Logo</span>
              <input type="file" id="mt-logo-file" accept="image/*" style="display:none;">
            </label>
            <button type="button" id="btn-mt-clear-logo" class="vh-pill-btn vh-pill-btn--outline" style="padding:8px 12px; font-size:11px;">Clear</button>
          </div>
        </div>
        <div class="p-4 rounded-2xl bg-[#16211B] text-white flex items-center gap-4">
          <div id="mt-logo-preview" class="vh-team-badge" style="width:60px; height:60px; background:#FFFFFF; padding:4px;">
            ${initial.logo ? `<img src="${window.VH.utils.escapeHTML(initial.logo)}" style="width:100%; height:100%; object-fit:contain; border-radius:12px;">` : '<span class="text-xs font-bold text-[#1E2E26]">AUTO</span>'}
          </div>
          <div>
            <div class="text-xs font-bold">Live Schedule & Standings Badge Preview</div>
            <div class="text-[11px] text-white/75 mt-0.5">Custom logos appear on Game Schedule match cards and Conference Standings.</div>
          </div>
        </div>
      </div>
    `;

    const step3 = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Played</label><input type="number" id="mt-played" class="vh-input" min="0" value="${initial.played}"></div>
        <div><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Won</label><input type="number" id="mt-won" class="vh-input" min="0" value="${initial.won}"></div>
        <div><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Lost</label><input type="number" id="mt-lost" class="vh-input" min="0" value="${initial.lost}"></div>
        <div><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Drawn</label><input type="number" id="mt-drawn" class="vh-input" min="0" value="${initial.drawn}"></div>
        <div><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Points For</label><input type="number" id="mt-pf" class="vh-input" min="0" value="${initial.pointsFor}"></div>
        <div><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Points Against</label><input type="number" id="mt-pa" class="vh-input" min="0" value="${initial.pointsAgainst}"></div>
        <div class="sm:col-span-2"><label class="block text-[11px] font-bold uppercase text-vh-muted mb-1">Total Standings Points (PTS)</label><input type="number" id="mt-pts" class="vh-input font-bold" min="0" value="${initial.pts}"></div>
      </div>
    `;

    launchVerifyFlowModal({
      badge: isEdit ? 'EDIT TEAM & LOGO' : 'ADD CONFERENCE TEAM',
      title: isEdit ? `Edit Team: ${initial.name}` : 'Add Team to Standings',
      formId: 'form-manage-team',
      submitLabel: isEdit ? 'Verify & Update Team' : 'Verify & Save Team',
      completeTitle: isEdit ? 'Team & Logo Updated' : 'Team Added to Standings',
      completeDesc: 'Conference standings, main portal, and game schedule logos are synced.',
      subtitles: [
        'Step 1: Team Name & Conference',
        'Step 2: Team Logo Upload & Preview',
        'Step 3: Standings Record & Points',
        'Syncing team logo & conference standings...',
        'Team synced across Standings & Schedules'
      ],
      checks: ['Validating Team Record', 'Registering Team Crest Logo', 'Syncing Main Page Standings'],
      steps: [step1, step2, step3],
      onMount: function() {
        const logoInput = document.getElementById('mt-logo');
        const previewEl = document.getElementById('mt-logo-preview');
        const clearBtn = document.getElementById('btn-mt-clear-logo');
        const updateLogoPreview = (src) => {
          if (!previewEl) return;
          previewEl.innerHTML = (src && src.trim())
            ? `<img src="${src.trim()}" style="width:100%; height:100%; object-fit:contain; border-radius:12px;">`
            : '<span class="text-xs font-bold text-[#1E2E26]">AUTO</span>';
        };
        if (logoInput) logoInput.addEventListener('input', e => updateLogoPreview(e.target.value));
        bindFileImageUpload('mt-logo-file', 'mt-logo', updateLogoPreview);
        if (clearBtn && logoInput) {
          clearBtn.addEventListener('click', () => { logoInput.value = ''; updateLogoPreview(''); });
        }
      },
      onSubmit: function(_formEl, runVerifyFlow, showErrors) {
        const teamName = document.getElementById('mt-name').value.trim();
        const targetCat = document.getElementById('mt-category').value;
        const teamDiv = (document.getElementById('mt-division') ? document.getElementById('mt-division').value : "Men's") || "Men's";
        const logo = document.getElementById('mt-logo').value.trim();
        const isHome = document.getElementById('mt-home').checked;
        const played = parseInt(document.getElementById('mt-played').value, 10) || 0;
        const won = parseInt(document.getElementById('mt-won').value, 10) || 0;
        const lost = parseInt(document.getElementById('mt-lost').value, 10) || 0;
        const drawn = parseInt(document.getElementById('mt-drawn').value, 10) || 0;
        const pf = parseInt(document.getElementById('mt-pf').value, 10) || 0;
        const pa = parseInt(document.getElementById('mt-pa').value, 10) || 0;
        const pts = parseInt(document.getElementById('mt-pts').value, 10) || 0;

        if (!teamName) { showErrors('Please enter a team name.'); return; }

        // 1. Upsert into VH.records.teams (for Game Schedule & Standings logos)
        if (window.VH.records.teams) {
          const teamPayload = { name: teamName, categoryId: targetCat, division: teamDiv, logo, isHomeTeam: isHome, played, won, lost, drawn, pointsFor: pf, pointsAgainst: pa, pts };
          if (storedTeam && storedTeam.id) {
            window.VH.records.teams.update(storedTeam.id, teamPayload);
          } else {
            window.VH.records.teams.create(teamPayload);
          }
        }

        // 2. Sync into Standings for targetCat (reflects on Main Page & Public Standings)
        const rec = window.VH.records.standings.get(targetCat) || { teams: [], overrides: {} };
        const list = (rec.teams || []).slice();
        const matchName = isEdit ? existingTeamName : teamName;
        const idx = list.findIndex(t => String(t.team || '').toLowerCase() === String(matchName || '').toLowerCase());
        const rowObj = { team: teamName, division: teamDiv, played, won, lost, drawn, pointsFor: pf, pointsAgainst: pa, diff: pf - pa, pts, isHomeTeam: isHome };
        if (idx !== -1) list[idx] = Object.assign({}, list[idx], rowObj);
        else list.push(rowObj);

        list.sort((a, b) => (b.pts - a.pts) || (b.won - a.won) || (b.diff - a.diff) || (b.pointsFor - a.pointsFor));
        list.forEach((t, i) => { t.rank = i + 1; });
        window.VH.records.standings.save(targetCat, { teams: list, overrides: rec.overrides || {}, lastUpdated: new Date().toISOString() });

        currentRanksCategory = targetCat;
        showToast(`Team "${teamName}" saved and synced to standings & schedules.`);
        runVerifyFlow(() => renderManageTeamsModule(mount));
      }
    });
  }

  window.VH.adminModules.switchManageTeamsCategory = function(catId) {
    currentRanksCategory = catId;
    renderManageTeamsModule(document.getElementById('admin-main-mount'));
  };

  window.VH.adminModules.editManagedTeam = function(encodedName) {
    const teamName = decodeURIComponent(encodedName);
    openManageTeamForm(teamName, currentRanksCategory, document.getElementById('admin-main-mount'));
  };

  window.VH.adminModules.deleteManagedTeam = function(encodedName) {
    const teamName = decodeURIComponent(encodedName);
    window.VH.admin.confirmDelete(
      `Remove Team: ${teamName}?`,
      `Remove "${teamName}" from the conference standings and team logo directory?`,
      function() {
        const rec = window.VH.records.standings.get(currentRanksCategory) || { teams: [], overrides: {} };
        const filtered = (rec.teams || []).filter(t => t.team !== teamName);
        filtered.forEach((t, i) => { t.rank = i + 1; });
        window.VH.records.standings.save(currentRanksCategory, { teams: filtered, overrides: rec.overrides || {}, lastUpdated: new Date().toISOString() });

        if (window.VH.records.teams) {
          const found = window.VH.records.teams.findByName(teamName);
          if (found) window.VH.records.teams.remove(found.id);
        }
        showToast(`Team "${teamName}" removed.`);
        renderManageTeamsModule(document.getElementById('admin-main-mount'));
      }
    );
  };

  // =========================================================================
  // MODULE 6: STATS CONFIGURATION (stats)
  // =========================================================================
  window.VH.adminModules['stats'] = function(mount) {
    renderStatsModule(mount);
  };

  function renderStatsModule(mount) {
    const categories = window.VH.records.categories.list();
    if (!currentStatsCategory && categories.length > 0) {
      currentStatsCategory = categories[0].id;
    }

    const currentCat = categories.find(c => c.id === currentStatsCategory) || categories[0];
    const categoryId = currentCat ? currentCat.id : 'basketball';
    const schema = currentCat ? (currentCat.statSchema || window.VH.services.stats.getSchema(currentCat.id)) : [];
    const athletes = window.VH.records.athletes.list(a => a.categoryId === categoryId);

    // Compute leaderboards and aggregates
    const aggregates = window.VH.services.stats.aggregateCategoryStats(categoryId, athletes);

    mount.innerHTML = `
      <div class="space-y-6">

        <!-- Controls Header -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-vh-border-subtle">
            <div>
              <span class="vh-pill-tag mb-1">DYNAMIC SCHEMAS</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">Discipline Stats Configuration</h2>
              <p class="text-xs text-vh-muted mt-1">
                Category-driven metric formulas, leaderboards, and precision settings.
              </p>
            </div>
            <button type="button" id="btn-add-stat-metric" class="vh-pill-btn text-xs">
              <span>+ Add Metric to ${window.VH.utils.escapeHTML(currentCat.name)}</span>
            </button>
          </div>

          <!-- Category Selector Tabs -->
          <div class="flex flex-wrap gap-2">
            ${categories.map(c => `
              <button 
                type="button" 
                class="vh-pill-btn text-xs ${c.id === categoryId ? 'bg-vh-dark text-white' : 'vh-pill-btn--outline'}"
                onclick="window.VH.adminModules.switchStatsCategory('${c.id}')"
              >
                ${window.VH.utils.escapeHTML(c.name)}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Metric Form Mount -->
        <div id="stat-metric-form-container"></div>

        <!-- Schema Table & Leaderboards Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          <!-- Schema Definitions Table -->
          <div class="lg:col-span-7 vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none space-y-4">
            <h3 class="text-xl font-serif font-bold text-vh-dark">Active Metric Schema (${schema.length})</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-vh-border-subtle uppercase font-bold text-vh-muted">
                    <th class="py-2.5 px-3">Metric Key</th>
                    <th class="py-2.5 px-3">Display Name</th>
                    <th class="py-2.5 px-2">Short</th>
                    <th class="py-2.5 px-2">Unit</th>
                    <th class="py-2.5 px-2">Step</th>
                    <th class="py-2.5 px-2">Range</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-vh-border-subtle">
                  ${schema.map(f => `
                    <tr class="hover:bg-[#F9FAF9]">
                      <td class="py-3 px-3 font-mono font-bold text-vh-dark">${f.key}</td>
                      <td class="py-3 px-3 font-semibold text-vh-dark">${window.VH.utils.escapeHTML(f.label)}</td>
                      <td class="py-3 px-2 font-bold">${f.short || '—'}</td>
                      <td class="py-3 px-2 text-vh-muted">${f.unit || '—'}</td>
                      <td class="py-3 px-2">${f.step !== undefined ? f.step : '1'}</td>
                      <td class="py-3 px-2 text-vh-muted">${f.min !== undefined ? f.min : '0'} – ${f.max !== undefined ? f.max : '∞'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Live Discipline Leaders -->
          <div class="lg:col-span-5 vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none space-y-4">
            <h3 class="text-xl font-serif font-bold text-vh-dark">Discipline Leaders</h3>
            <p class="text-xs text-vh-muted">Aggregated across ${athletes.length} active roster profiles.</p>

            <div class="space-y-3">
              ${schema.map(f => {
                const metricAgg = aggregates.metrics[f.key];
                const topAthlete = metricAgg?.topAthlete;
                return `
                  <div class="p-3.5 rounded-2xl bg-[#F9FAF9] border border-vh-border-subtle flex items-center justify-between">
                    <div>
                      <div class="text-[11px] font-bold uppercase tracking-wider text-vh-muted">${window.VH.utils.escapeHTML(f.label)}</div>
                      <div class="font-bold text-sm text-vh-dark mt-0.5">
                        ${topAthlete ? `${window.VH.utils.escapeHTML(topAthlete.name)} (#${topAthlete.jerseyNo})` : 'No scores logged'}
                      </div>
                    </div>
                    <div class="text-right">
                      <div class="font-serif font-bold text-base text-vh-dark">
                        ${topAthlete ? window.VH.services.stats.formatStat(categoryId, f.key, topAthlete.value) : '—'}
                      </div>
                      <div class="text-[10px] text-vh-muted">
                        Avg: ${metricAgg ? window.VH.services.stats.formatStat(categoryId, f.key, metricAgg.average) : '—'}
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

        </div>

      </div>
    `;

    document.getElementById('btn-add-stat-metric').addEventListener('click', () => {
      openAddMetricForm(currentCat, mount);
    });
  }

  function openAddMetricForm(category, mount) {
    const container = document.getElementById('stat-metric-form-container');
    if (!container) return;

    container.innerHTML = `
      <div class="vh-card bg-vh-card border-2 border-vh-dark rounded-bento p-8 shadow-none mb-6">
        <div class="flex justify-between items-center pb-4 mb-6 border-b border-vh-border-subtle">
          <div>
            <span class="vh-pill-tag mb-1">SCHEMA EXTENSION</span>
            <h3 class="text-2xl font-serif font-bold text-vh-dark">Add Metric to ${window.VH.utils.escapeHTML(category.name)}</h3>
          </div>
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-metric-cancel">✕ Close</button>
        </div>

        <form id="form-stat-metric" class="space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Metric Key (camelCase) *</label>
              <input type="text" name="key" class="vh-input" placeholder="e.g. threePointersMade" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Display Label *</label>
              <input type="text" name="label" class="vh-input" placeholder="e.g. 3-Pointers Made" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Short Code *</label>
              <input type="text" name="short" class="vh-input uppercase" placeholder="e.g. 3PM" required>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1">Unit of Measure</label>
              <input type="text" name="unit" class="vh-input" placeholder="e.g. %, sec, pts">
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-4 border-t border-vh-border-subtle">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="btn-metric-cancel-bottom">Cancel</button>
            <button type="submit" class="vh-pill-btn text-xs"><span>Save Metric</span></button>
          </div>
        </form>
      </div>
    `;

    const closeForm = () => { container.innerHTML = ''; };
    document.getElementById('btn-metric-cancel').addEventListener('click', closeForm);
    document.getElementById('btn-metric-cancel-bottom').addEventListener('click', closeForm);

    document.getElementById('form-stat-metric').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const newField = {
        key: form.key.value.trim(),
        label: form.label.value.trim(),
        short: form.short.value.trim().toUpperCase(),
        unit: form.unit.value.trim(),
        type: 'number',
        step: 1,
        min: 0,
        max: 999
      };

      const currentSchema = Array.isArray(category.statSchema) 
        ? category.statSchema.slice() 
        : window.VH.services.stats.getSchema(category.id).slice();

      currentSchema.push(newField);
      window.VH.records.categories.update(category.id, { statSchema: currentSchema });

      showToast(`Metric ${newField.label} added to ${category.name}.`);
      closeForm();
      renderStatsModule(mount);
    });
  }

  window.VH.adminModules.switchStatsCategory = function(catId) {
    currentStatsCategory = catId;
    const mount = document.getElementById('admin-main-mount');
    renderStatsModule(mount);
  };

  // =========================================================================
  // MODULE 8: NEWS & PRESS (news)
  // =========================================================================
  window.VH.adminModules['news'] = function(mount) {
    renderNewsModule(mount);
  };

  function getFilteredNews() {
    const newsList = window.VH.records.news.list();
    let filtered = newsList.slice();
    if (activeNewsFilter.search) {
      const q = activeNewsFilter.search.toLowerCase();
      filtered = filtered.filter(item =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.author || '').toLowerCase().includes(q) ||
        (item.excerpt || '').toLowerCase().includes(q)
      );
    }
    if (activeNewsFilter.category !== 'ALL') {
      filtered = filtered.filter(item => (item.category || '').toLowerCase() === activeNewsFilter.category.toLowerCase());
    }
    return filtered;
  }

  function renderNewsArticlesMarkup(filtered) {
    if (filtered.length === 0) {
      return `
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-12 text-center text-vh-muted shadow-none">
          <p class="font-serif font-bold text-lg text-vh-dark mb-1">No articles found.</p>
          <p class="text-xs">Adjust search filters or click "+ Publish Article" above.</p>
        </div>
      `;
    }
    return filtered.map(item => `
      <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-6 shadow-none vh-admin-news-card hover:border-vh-dark">
        <div class="vh-admin-news-main">
          <img
            src="${item.image || 'assets/news-basketball.jpg'}"
            alt="${window.VH.utils.escapeHTML(item.title)}"
            class="vh-admin-news-thumb"
            onerror="this.onerror=null; this.src='assets/news-basketball.jpg'"
          >
          <div class="space-y-1.5 flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2.5 py-0.5 rounded-full bg-[#14281E] text-[#4ADE80] font-extrabold text-[10px] tracking-wider uppercase">
                ${window.VH.utils.escapeHTML(item.category || 'VARSITY')}
              </span>
              <span class="text-xs font-semibold text-vh-muted">
                ${window.VH.utils.formatDate(item.date || item.publishedAt)}
              </span>
            </div>
            <h3 class="font-serif font-bold text-lg text-vh-dark leading-snug">
              ${window.VH.utils.escapeHTML(item.title)}
            </h3>
            <p class="text-xs text-vh-muted line-clamp-2 leading-relaxed">
              ${window.VH.utils.escapeHTML(item.excerpt || item.content || '')}
            </p>
            <div class="text-[11px] font-semibold text-vh-dark pt-1">
              Author: <span class="text-vh-muted">${window.VH.utils.escapeHTML(item.author || 'Athletics Desk')}</span>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="vh-admin-news-actions">
          <button
            type="button"
            class="vh-pill-btn vh-pill-btn--outline text-xs py-1.5 px-3"
            onclick="window.VH.adminModules.editNews('${item.id}')"
          >
            Edit
          </button>
          <button
            type="button"
            class="vh-pill-btn vh-pill-btn--danger text-xs py-1.5 px-3"
            onclick="window.VH.adminModules.deleteNews('${item.id}')"
          >
            Delete
          </button>
        </div>
      </div>
    `).join('');
  }

  function renderNewsModule(mount) {
    const categories = ['ALL', 'Basketball', 'Volleyball', 'Administration', 'Soccer', 'Swimming', 'Track & Field', 'Tennis', 'General'];
    const filtered = getFilteredNews();

    mount.innerHTML = `
      <div class="space-y-6">

        <!-- Header Strip -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span class="vh-pill-tag mb-2">VARSITY PRESS CMS</span>
              <h2 class="text-2xl font-serif font-bold text-vh-dark">News &amp; Press Releases</h2>
              <p class="text-xs text-vh-muted mt-1">Publish, edit, and curate varsity announcements, match recaps, and medical directives.</p>
            </div>
            <div>
              <button type="button" id="btn-add-news" class="vh-pill-btn text-xs">
                <span>+ Publish Article</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Form Drawer Container -->
        <div id="news-form-container"></div>

        <!-- Filter Bar -->
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-6 shadow-none">
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div class="sm:col-span-7">
              <input
                type="text"
                id="filter-news-search"
                placeholder="Search articles by headline, author, or keywords..."
                value="${window.VH.utils.escapeHTML(activeNewsFilter.search)}"
                class="vh-input text-xs py-2.5"
              >
            </div>
            <div class="sm:col-span-3">
              <select id="filter-news-category" class="vh-select text-xs py-2.5">
                ${categories.map(c => `
                  <option value="${c}" ${activeNewsFilter.category.toLowerCase() === c.toLowerCase() ? 'selected' : ''}>
                    ${c === 'ALL' ? 'All Categories' : c}
                  </option>
                `).join('')}
              </select>
            </div>
            <div class="sm:col-span-2 text-right">
              <span id="news-count-badge" class="vh-pill-tag vh-pill-tag--dark text-xs">${filtered.length} Article${filtered.length === 1 ? '' : 's'}</span>
            </div>
          </div>
        </div>

        <!-- News Articles List -->
        <div id="news-content-container" class="space-y-4">
          ${renderNewsArticlesMarkup(filtered)}
        </div>

      </div>
    `;

    function refreshNewsListOnly() {
      const nextFiltered = getFilteredNews();
      const listEl = document.getElementById('news-content-container');
      const countEl = document.getElementById('news-count-badge');
      if (listEl) listEl.innerHTML = renderNewsArticlesMarkup(nextFiltered);
      if (countEl) countEl.textContent = `${nextFiltered.length} Article${nextFiltered.length === 1 ? '' : 's'}`;
    }

    // Bind event handlers without tearing down filter input focus on keystroke
    const btnAdd = document.getElementById('btn-add-news');
    if (btnAdd) {
      btnAdd.addEventListener('click', () => {
        openNewsForm(null, mount);
      });
    }

    const searchInput = document.getElementById('filter-news-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        activeNewsFilter.search = e.target.value;
        refreshNewsListOnly();
      });
    }

    const catSelect = document.getElementById('filter-news-category');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        activeNewsFilter.category = e.target.value;
        refreshNewsListOnly();
      });
    }
  }

  function openNewsForm(newsId, mount) {
    const isEdit = Boolean(newsId);
    const item = isEdit ? window.VH.records.news.get(newsId) : {
      title: '',
      category: 'Basketball',
      author: 'Sports Information Desk',
      date: new Date().toISOString().split('T')[0],
      image: 'assets/news-basketball.jpg',
      excerpt: '',
      content: ''
    };

    const PRESET_IMAGES = [
      { label: 'Basketball Action Spotlight', value: 'assets/news-basketball.jpg' },
      { label: 'Volleyball Airborne Spike', value: 'assets/news-volleyball.jpg' },
      { label: 'Medical Clearance Clipboard', value: 'assets/news-medical.jpg' },
      { label: 'Stadium Arena at Night', value: 'assets/stadium-night.jpg' },
      { label: 'Varsity Athletes Group', value: 'assets/hero-athletes.jpg' },
      { label: 'Varsity Team Huddle', value: 'assets/team-huddle.jpg' },
      { label: 'Stadium Facility Campus', value: 'assets/stadium-facility.jpg' }
    ];

    const newsStep1 = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="md:col-span-2">
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Headline Title *</label>
          <input type="text" name="title" class="vh-input font-serif text-base font-bold" placeholder="e.g. Jordan Hayes Crowned Conference Player of the Week" value="${window.VH.utils.escapeHTML(item.title || '')}" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Sport / Category *</label>
          <select name="category" class="vh-select" required>
            ${['Basketball', 'Volleyball', 'Administration', 'Soccer', 'Swimming', 'Track & Field', 'Tennis', 'General'].map(c => `<option value="${c}" ${(item.category || '').toLowerCase() === c.toLowerCase() ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Publication Date *</label>
          <input type="date" name="date" class="vh-input" value="${item.date || new Date().toISOString().split('T')[0]}" required>
        </div>
        <div class="md:col-span-2">
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Author / Byline *</label>
          <input type="text" name="author" class="vh-input" placeholder="e.g. Sports Information Desk" value="${window.VH.utils.escapeHTML(item.author || '')}" required>
        </div>
      </div>
    `;

    const newsStep2 = `
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Editorial Image *</label>
          <select name="imagePreset" id="news-img-preset" class="vh-select mb-2">
            ${PRESET_IMAGES.map(p => `<option value="${p.value}" ${item.image === p.value ? 'selected' : ''}>${p.label}</option>`).join('')}
            <option value="custom" ${!PRESET_IMAGES.some(p => p.value === item.image) ? 'selected' : ''}>Custom Image Path / URL</option>
          </select>
          <div class="flex items-center gap-2 mt-2">
            <input type="text" name="customImage" id="news-img-custom" class="vh-input text-xs ${PRESET_IMAGES.some(p => p.value === item.image) ? 'hidden' : ''}" style="flex:1;" placeholder="assets/... or https://..." value="${window.VH.utils.escapeHTML(item.image || 'assets/news-basketball.jpg')}">
            <label class="vh-file-browse-btn" for="news-file-upload">
              <span>📁 Browse File</span>
              <input type="file" id="news-file-upload" accept="image/*" style="display:none;">
            </label>
          </div>
        </div>
        <div class="p-4 rounded-2xl bg-[#F9FAF9] border border-vh-border-subtle flex items-center gap-5">
          <img id="news-img-preview" src="${item.image || 'assets/news-basketball.jpg'}" alt="Preview" class="w-32 h-20 rounded-xl object-cover border border-vh-border filter grayscale contrast-110" onerror="this.onerror=null; this.src='assets/news-basketball.jpg'">
          <div class="text-xs text-vh-muted">
            <span class="font-bold text-vh-dark block mb-0.5">Editorial Photo Preview</span>
            High contrast photography formatted for 3-column news cards.
          </div>
        </div>
      </div>
    `;

    const newsStep3 = `
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Summary / Card Excerpt (2-3 sentences) *</label>
          <textarea name="excerpt" rows="2" class="vh-textarea text-xs" placeholder="Brief excerpt displayed on the article card in the news grid..." required>${window.VH.utils.escapeHTML(item.excerpt || '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-2">Full Story / Article Content *</label>
          <textarea name="content" rows="5" class="vh-textarea text-xs" placeholder="Complete journalistic article story, quotes, and match breakdown..." required>${window.VH.utils.escapeHTML(item.content || item.excerpt || '')}</textarea>
        </div>
      </div>
    `;

    launchVerifyFlowModal({
      badge: isEdit ? 'EDIT ARTICLE' : 'NEW PRESS RELEASE',
      title: isEdit ? 'Edit Varsity News Article' : 'Publish New Varsity Press Story',
      formId: 'form-news-article',
      submitLabel: isEdit ? 'Verify & Update Article' : 'Verify & Publish Article',
      completeTitle: isEdit ? 'Article Updated' : 'Press Story Published',
      completeDesc: 'Your varsity news article is now live on the News & Press feed.',
      subtitles: [
        'Step 1: Headline, Category & Desk Author',
        'Step 2: Editorial Photo & File Upload',
        'Step 3: Summary Excerpt & Full Story',
        'Verifying editorial formatting & publishing...',
        'Article published to Varsity Press'
      ],
      checks: ['Validating Headline & Metadata', 'Formatting Editorial Media', 'Publishing to News Feed'],
      steps: [newsStep1, newsStep2, newsStep3],
      onMount: function() {
        const presetSelect = document.getElementById('news-img-preset');
        const customInput = document.getElementById('news-img-custom');
        const previewImg = document.getElementById('news-img-preview');
        if (presetSelect && customInput && previewImg) {
          presetSelect.addEventListener('change', () => {
            if (presetSelect.value === 'custom') {
              customInput.classList.remove('hidden');
              previewImg.src = customInput.value || 'assets/news-basketball.jpg';
            } else {
              customInput.classList.add('hidden');
              previewImg.src = presetSelect.value;
            }
          });
          customInput.addEventListener('input', () => {
            previewImg.src = customInput.value || 'assets/news-basketball.jpg';
          });
        }
        bindFileImageUpload('news-file-upload', 'news-img-custom', function(src) {
          if (presetSelect) presetSelect.value = 'custom';
          if (customInput) customInput.classList.remove('hidden');
          if (previewImg) previewImg.src = src || 'assets/news-basketball.jpg';
        });
      },
      onSubmit: function(form, runVerifyFlow, showErrors) {
        const presetSelect = document.getElementById('news-img-preset');
        const customInput = document.getElementById('news-img-custom');
        const selectedImg = (presetSelect && presetSelect.value === 'custom' && customInput) ? customInput.value.trim() : (presetSelect ? presetSelect.value : 'assets/news-basketball.jpg');

        const payload = {
          title: form.title.value.trim(),
          category: form.category.value.trim(),
          date: form.date.value,
          publishedAt: form.date.value,
          author: form.author.value.trim(),
          image: selectedImg || 'assets/news-basketball.jpg',
          excerpt: form.excerpt.value.trim(),
          content: form.content.value.trim()
        };

        if (!payload.title || !payload.content) {
          showErrors('Please provide both title and article content.');
          return;
        }
        if (isEdit) {
          window.VH.records.news.update(newsId, payload);
          showToast(`Article "${payload.title}" updated.`);
        } else {
          window.VH.records.news.create(payload);
          showToast(`Article "${payload.title}" published successfully.`);
        }
        runVerifyFlow(() => renderNewsModule(mount));
      }
    });
  }

  window.VH.adminModules.editNews = function(id) {
    const mount = document.getElementById('admin-main-mount');
    openNewsForm(id, mount);
  };

  window.VH.adminModules.deleteNews = function(id) {
    const article = window.VH.records.news.get(id);
    if (!article) return;

    window.VH.admin.confirmDelete(
      `Delete Article: ${article.title}?`,
      `Are you sure you want to permanently delete "${article.title}"? This cannot be undone.`,
      function() {
        window.VH.records.news.delete(id);
        showToast(`Article "${article.title}" deleted.`);
        const mount = document.getElementById('admin-main-mount');
        renderNewsModule(mount);
      }
    );
  };

  // =========================================================================
  // MODULE 9: ADMIN MAILBOX (Clearance Applications + Coach Approvals & Reports)
  // =========================================================================
  let activeMailboxFilter = 'ALL';
  let activeMailboxType = 'ALL'; // 'ALL' | 'clearance' | 'schedule_approval' | 'athlete_report'
  let activeMailboxView = 'LATEST'; // 'LATEST' | 'ALL'
  const LATEST_INBOX_LIMIT = 8;

  window.VH.adminModules['mailbox'] = function(mount) {
    renderMailboxModule(mount);
  };

  function renderMailboxModule(mount) {
    const cr = window.VH.clearanceRequests;
    const ops = window.VH.coachOps;
    const esc = window.VH.utils.escapeHTML;
    const clearanceReqs = cr ? cr.getAdminInbox().map(r => Object.assign({}, r, {
      _mailboxKind: 'clearance',
      _submittedAt: r.submittedAt,
      _title: r.athleteName,
      _sub: (r.clearanceTypeLabel || 'New Player') + ' • ' + (r.attachment ? r.attachment.name : 'Document'),
      _badge: 'CLEARANCE',
      _unread: Boolean(r.unread),
      _finalized: Boolean(r.responseSentAt)
    })) : [];
    const coachReports = ops && typeof ops.getAdminCoachReports === 'function'
      ? ops.getAdminCoachReports().map(r => {
          const isSched = r.kind === 'schedule_approval';
          const ts = r.trainingSummary || {};
          return Object.assign({}, r, {
            _mailboxKind: r.kind,
            _submittedAt: r.createdAt,
            _title: isSched
              ? `${ts.title || 'Training Schedule'} (${r.categoryName || ''}${r.divisionId ? ' · ' + r.divisionId : ''})`
              : `${r.athleteName} ${r.jerseyNo ? '(#' + r.jerseyNo + ')' : ''}`,
            _sub: isSched
              ? `Coach ${r.coachName} • ${r.joiningAthletes ? r.joiningAthletes.length : 0} joining, ${r.excludedAthletes ? r.excludedAthletes.length : 0} excluded`
              : `Coach ${r.coachName} • ${r.requestedStatusLabel || r.reportType}`,
            _badge: isSched ? 'SCHEDULE APPROVAL' : (r.reportType === 'injury' ? 'INJURY REPORT' : 'VIOLATION REPORT'),
            _unread: Boolean(r.unreadByAdmin),
            _finalized: Boolean(r.reviewedAt)
          });
        })
      : [];

    const allRequests = clearanceReqs.concat(coachReports).sort((a, b) => new Date(b._submittedAt) - new Date(a._submittedAt));
    const unreadCount = (cr ? cr.getUnreadCount('admin') : 0) + (ops && typeof ops.getUnreadAdminReportCount === 'function' ? ops.getUnreadAdminReportCount() : 0);
    const pendingCount = allRequests.filter(r => r.status === 'pending').length;

    const typeFiltered = activeMailboxType === 'ALL'
      ? allRequests
      : allRequests.filter(r => r._mailboxKind === activeMailboxType);
    const statusFiltered = activeMailboxFilter === 'ALL'
      ? typeFiltered
      : typeFiltered.filter(r => r.status === activeMailboxFilter);
    const filtered = activeMailboxView === 'LATEST'
      ? statusFiltered.slice(0, LATEST_INBOX_LIMIT)
      : statusFiltered;

    mount.innerHTML = `
      <div class="vh-card bg-vh-card border border-vh-border p-6 sm:p-8 shadow-none">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 mb-6 border-b border-vh-border-subtle">
          <div>
            <span class="vh-pill-tag mb-1.5">APPROVALS, COACH REPORTS &amp; CLEARANCE INBOX</span>
            <h2 class="text-2xl font-serif font-bold text-vh-dark">Admin Mailbox</h2>
            <p class="text-xs text-vh-muted mt-1">
              Review athlete medical clearances, approve coach training schedules before delivery, and act on coach injury or rule-violation reports.
            </p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">${pendingCount} PENDING</span>
            <span class="vh-pill-tag" style="background:${unreadCount > 0 ? '#14532D' : '#F8FAFC'}; color:${unreadCount > 0 ? '#FFFFFF' : '#475569'};">
              ${unreadCount} UNREAD
            </span>
            ${allRequests.length > 0 ? `
              <button type="button" id="btn-admin-mark-all-read" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:6px 12px; min-height:34px;" onclick="window.VH.adminModules.markAllMailboxRead()">
                Mark All Read
              </button>
              <button type="button" id="btn-admin-clear-mailbox" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:6px 12px; min-height:34px; color:#B91C1C; border-color:#FECACA;" onclick="window.VH.adminModules.clearAdminMailbox()">
                Clear Mailbox
              </button>
            ` : ''}
          </div>
        </div>

        <div class="flex flex-wrap gap-2 mb-4">
          ${[
            { k: 'ALL', l: `All Requests (${allRequests.length})` },
            { k: 'schedule_approval', l: `Schedule Approvals (${coachReports.filter(r => r._mailboxKind === 'schedule_approval').length})` },
            { k: 'athlete_report', l: `Athlete Reports (${coachReports.filter(r => r._mailboxKind === 'athlete_report').length})` },
            { k: 'clearance', l: `Medical Clearances (${clearanceReqs.length})` }
          ].map(t => `
            <button
              type="button"
              id="btn-mailbox-type-${t.k}"
              class="vh-pill-btn text-xs ${activeMailboxType === t.k ? '' : 'vh-pill-btn--outline'}"
              style="padding:6px 12px; min-height:34px;"
              onclick="window.VH.adminModules.setMailboxType('${t.k}')"
            >${t.l}</button>
          `).join('')}
        </div>

        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div class="flex items-center gap-2 flex-wrap">
            ${['ALL', 'pending', 'approved', 'declined'].map(f => `
              <button
                type="button"
                class="vh-pill-btn text-xs ${activeMailboxFilter === f ? '' : 'vh-pill-btn--outline'}"
                style="padding:7px 14px; min-height:36px;"
                onclick="window.VH.adminModules.setMailboxFilter('${f}')"
              >
                <span>${f === 'ALL' ? `All Statuses (${typeFiltered.length})` : f.toUpperCase()}</span>
              </button>
            `).join('')}
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              id="btn-mailbox-view-latest"
              class="vh-pill-btn text-xs ${activeMailboxView === 'LATEST' ? '' : 'vh-pill-btn--outline'}"
              style="padding:7px 14px; min-height:36px;"
              onclick="window.VH.adminModules.setMailboxView('LATEST')"
            >
              Latest Inbox (${Math.min(LATEST_INBOX_LIMIT, statusFiltered.length)})
            </button>
            <button
              type="button"
              id="btn-mailbox-view-all"
              class="vh-pill-btn text-xs ${activeMailboxView === 'ALL' ? '' : 'vh-pill-btn--outline'}"
              style="padding:7px 14px; min-height:36px;"
              onclick="window.VH.adminModules.setMailboxView('ALL')"
            >
              All Inbox (${statusFiltered.length})
            </button>
          </div>
        </div>

        ${activeMailboxView === 'LATEST' && statusFiltered.length > LATEST_INBOX_LIMIT ? `
          <div class="mb-4 px-3 py-2 bg-[#F8FAFC] border border-vh-border text-xs text-vh-muted flex justify-between items-center">
            <span>Showing latest ${filtered.length} of ${statusFiltered.length} requests.</span>
            <button type="button" class="font-bold text-[#14532D] hover:underline" onclick="window.VH.adminModules.setMailboxView('ALL')">Show All Inbox →</button>
          </div>
        ` : ''}

        ${filtered.length === 0 ? `
          <div class="p-12 text-center bg-[#F8FAFC] border border-vh-border">
            <div class="text-sm font-bold text-vh-dark">No inbox requests to display</div>
            <p class="text-xs text-vh-muted mt-1">
              Schedule approvals, coach athlete incident reports, and medical clearance applications will appear here.
            </p>
          </div>
        ` : `
          <div class="overflow-x-auto border border-vh-border">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-vh-border bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-vh-muted">
                  <th class="py-3 px-4">Type</th>
                  <th class="py-3 px-4">Subject / Applicant</th>
                  <th class="py-3 px-4">Details</th>
                  <th class="py-3 px-4">Submitted</th>
                  <th class="py-3 px-4">Status</th>
                  <th class="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-vh-border-subtle text-sm">
                ${filtered.map(req => {
                  const isClearance = req._mailboxKind === 'clearance';
                  const athlete = req.athleteId ? window.VH.records.athletes.get(req.athleteId) : null;
                  const chipStyle = req.status === 'approved'
                    ? 'background:#F0FDF4; color:#15803D; border:1px solid #BBF7D0;'
                    : (req.status === 'declined'
                      ? 'background:#FEF2F2; color:#B91C1C; border:1px solid #FECACA;'
                      : 'background:#FEF3C7; color:#92400E; border:1px solid #FDE68A;');
                  const typeStyle = req._mailboxKind === 'schedule_approval'
                    ? 'background:#EFF6FF; color:#1D4ED8; border:1px solid #BFDBFE;'
                    : (req._mailboxKind === 'athlete_report'
                      ? 'background:#FEF2F2; color:#B91C1C; border:1px solid #FECACA;'
                      : 'background:#F0FDF4; color:#14532D; border:1px solid #BBF7D0;');
                  const openFn = isClearance
                    ? `window.VH.adminModules.openClearanceRequest('${esc(req.id)}')`
                    : `window.VH.adminModules.openCoachReportRequest('${esc(req.id)}')`;
                  return `
                    <tr class="hover:bg-[#F9FAF9] ${req._unread ? 'bg-[#F0FDF4]' : ''}">
                      <td class="py-3.5 px-4">
                        <span style="font-size:10px; font-weight:800; padding:2px 7px; border-radius:3px; ${typeStyle}">${esc(req._badge)}</span>
                      </td>
                      <td class="py-3.5 px-4">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="font-bold text-vh-dark">${esc(req._title)}</span>
                          ${req._unread ? '<span style="font-size:10px; font-weight:800; padding:2px 6px; background:#14532D; color:#FFFFFF; border-radius:3px;">NEW</span>' : ''}
                          ${isClearance && !athlete ? '<span style="font-size:10px; font-weight:700; color:#B91C1C;">(Record Deleted)</span>' : ''}
                        </div>
                      </td>
                      <td class="py-3.5 px-4 text-xs text-vh-dark">${esc(req._sub)}</td>
                      <td class="py-3.5 px-4 text-xs text-vh-muted">${window.VH.utils.formatDate(req._submittedAt, 'short')}</td>
                      <td class="py-3.5 px-4">
                        <span style="font-size:10px; font-weight:800; text-transform:uppercase; padding:3px 9px; border-radius:3px; ${chipStyle}">
                          ${esc(req.status)}
                        </span>
                      </td>
                      <td class="py-3.5 px-4 text-right">
                        <button type="button" class="vh-pill-btn text-xs" style="padding:6px 14px; min-height:36px;" onclick="${openFn}">
                          <span>${req._finalized ? 'View Record' : 'Review Request →'}</span>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  window.VH.adminModules.setMailboxType = function(typeKey) {
    activeMailboxType = typeKey || 'ALL';
    const mount = document.getElementById('admin-main-mount');
    if (mount) renderMailboxModule(mount);
  };

  window.VH.adminModules.setMailboxFilter = function(filter) {
    activeMailboxFilter = filter || 'ALL';
    const mount = document.getElementById('admin-main-mount');
    if (mount) renderMailboxModule(mount);
  };

  window.VH.adminModules.setMailboxView = function(view) {
    activeMailboxView = view === 'ALL' ? 'ALL' : 'LATEST';
    const mount = document.getElementById('admin-main-mount');
    if (mount) renderMailboxModule(mount);
  };

  window.VH.adminModules.markAllMailboxRead = function() {
    if (window.VH.clearanceRequests) {
      window.VH.clearanceRequests.markAllRead('admin');
    }
    if (window.VH.coachOps && typeof window.VH.coachOps.getAdminCoachReports === 'function') {
      window.VH.coachOps.getAdminCoachReports().forEach(r => {
        if (r.unreadByAdmin) window.VH.coachOps.markAdminCoachReportRead(r.id);
      });
    }
    if (window.VH.admin && typeof window.VH.admin.updateMailboxBadge === 'function') {
      window.VH.admin.updateMailboxBadge();
    }
    showToast('All Admin Mailbox items marked as read.');
    const mount = document.getElementById('admin-main-mount');
    if (mount) renderMailboxModule(mount);
  };

  window.VH.adminModules.clearAdminMailbox = function() {
    if (!window.VH.clearanceRequests) return;
    const res = window.VH.clearanceRequests.clearMailbox('admin');
    if (window.VH.coachOps && window.VH.coachOps.KEYS && window.VH.coachOps.KEYS.COACH_REPORTS) {
      try {
        const cur = JSON.parse(window.localStorage.getItem(window.VH.coachOps.KEYS.COACH_REPORTS) || '[]');
        const pendingReports = Array.isArray(cur) ? cur.filter(r => r.status === 'pending') : [];
        window.localStorage.setItem(window.VH.coachOps.KEYS.COACH_REPORTS, JSON.stringify(pendingReports));
      } catch (e) {}
    }
    if (window.VH.admin && typeof window.VH.admin.updateMailboxBadge === 'function') {
      window.VH.admin.updateMailboxBadge();
    }
    if (res.pendingKept > 0) {
      showToast(`Cleared finalized items. ${res.pendingKept} pending request(s) kept for review.`);
    } else {
      showToast('Admin Mailbox cleared.');
    }
    const mount = document.getElementById('admin-main-mount');
    if (mount) renderMailboxModule(mount);
  };

  window.VH.adminModules.openCoachReportRequest = function(reportId) {
    const ops = window.VH.coachOps;
    if (!ops || typeof ops.getAdminCoachReports !== 'function') return;
    const rec = ops.markAdminCoachReportRead(reportId) || ops.getAdminCoachReports().find(r => r.id === reportId);
    if (!rec) return;
    if (window.VH.admin && typeof window.VH.admin.updateMailboxBadge === 'function') {
      window.VH.admin.updateMailboxBadge();
    }

    const esc = window.VH.utils.escapeHTML;
    const isSched = rec.kind === 'schedule_approval';
    const isFinalized = Boolean(rec.reviewedAt);
    const ts = rec.trainingSummary || {};
    const joining = Array.isArray(rec.joiningAthletes) ? rec.joiningAthletes : [];
    const excluded = Array.isArray(rec.excludedAthletes) ? rec.excludedAthletes : [];

    const existing = document.getElementById('vh-admin-req-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'vh-admin-req-modal';
    modal.className = 'vh-anim-modal-backdrop';
    modal.innerHTML = `
      <div class="vh-anim-modal-card" style="max-width:680px; max-height:90vh; overflow-y:auto;">
        <div class="flex justify-between items-center pb-4 mb-5 border-b border-vh-border">
          <div>
            <span class="vh-pill-tag">${isSched ? 'COACH TRAINING SCHEDULE APPROVAL' : (rec.reportType === 'injury' ? 'COACH INJURY REPORT' : 'COACH RULE VIOLATION / DISCIPLINE REQUEST')}</span>
            <h3 class="text-xl font-bold text-vh-dark mt-1">${esc(isSched ? (ts.title || 'Training Schedule Request') : `${rec.athleteName} ${rec.jerseyNo ? '(#' + rec.jerseyNo + ')' : ''}`)}</h3>
            <p class="text-xs text-vh-muted mt-0.5">Submitted by Coach ${esc(rec.coachName)} • ${window.VH.utils.formatDate(rec.createdAt, 'short')}</p>
          </div>
          <button type="button" class="vh-cat-modal-close" id="admin-creq-close" aria-label="Close modal">✕</button>
        </div>

        ${isSched ? `
          <div class="p-4 mb-4 bg-[#F8FAFC] border border-vh-border text-xs space-y-1.5">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#14532D] mb-1">WHAT IS THE TRAINING</div>
            <div><strong>Training / Practice:</strong> ${esc(ts.title)} (${esc(String(ts.type || 'practice').toUpperCase())})</div>
            <div><strong>Sport &amp; Division:</strong> ${esc(rec.categoryName)} (${esc(rec.divisionId)})</div>
            <div><strong>Schedule:</strong> ${esc(ts.manilaWhen || (ts.date + ' ' + ts.startTime))} – ${esc(window.VH.utils.formatTime(ts.endTime || ''))}</div>
            <div><strong>Venue:</strong> ${esc(ts.venue)}</div>
            ${ts.notes ? `<div><strong>Coach Notes:</strong> ${esc(ts.notes)}</div>` : ''}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
            <div class="p-3 border border-[#BBF7D0] bg-[#F0FDF4]">
              <div class="text-[11px] font-extrabold uppercase text-[#15803D] mb-2">Athletes Joining (${joining.length})</div>
              ${joining.length === 0 ? `<div class="text-xs text-vh-muted">No cleared athletes available.</div>` : `
                <div class="space-y-1 max-h-44 overflow-y-auto text-xs">
                  ${joining.map(a => `<div class="flex justify-between py-1 border-b border-[#DCFCE7]"><strong>${esc(a.name)} ${a.jerseyNo ? '(#' + esc(a.jerseyNo) + ')' : ''}</strong><span class="text-[#15803D]">Cleared</span></div>`).join('')}
                </div>
              `}
            </div>
            <div class="p-3 border border-[#FECACA] bg-[#FEF2F2]">
              <div class="text-[11px] font-extrabold uppercase text-[#B91C1C] mb-2">Not Joining — Clearance / Injury (${excluded.length})</div>
              ${excluded.length === 0 ? `<div class="text-xs text-vh-muted">All roster athletes are cleared to join.</div>` : `
                <div class="space-y-1.5 max-h-44 overflow-y-auto text-xs">
                  ${excluded.map(a => `
                    <div class="py-1 border-b border-[#FEE2E2]">
                      <div class="font-bold text-vh-dark">${esc(a.name)} ${a.jerseyNo ? '(#' + esc(a.jerseyNo) + ')' : ''}</div>
                      <div class="text-[11px] text-[#B91C1C]">${esc(a.reason)}</div>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        ` : `
          <div class="p-4 mb-5 bg-[#F8FAFC] border border-vh-border text-xs space-y-2">
            <div class="grid grid-cols-2 gap-3">
              <div><span class="text-vh-muted font-semibold">Student-Athlete:</span> <strong>${esc(rec.athleteName)} ${rec.jerseyNo ? '(#' + esc(rec.jerseyNo) + ')' : ''}</strong></div>
              <div><span class="text-vh-muted font-semibold">Sport &amp; Division:</span> <strong>${esc(rec.categoryName)} (${esc(rec.divisionId)})</strong></div>
              <div><span class="text-vh-muted font-semibold">Report Type:</span> <strong>${rec.reportType === 'injury' ? 'Injury Report' : 'Rule Violation'}</strong></div>
              <div><span class="text-vh-muted font-semibold">Requested Action:</span> <strong class="text-[#B91C1C]">${esc(rec.requestedStatusLabel)}</strong></div>
            </div>
            ${rec.requestedAction === 'suspension' ? `<div class="p-2.5 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C]"><strong>Suspension Duration:</strong> ${Number(rec.suspensionDays) || 7} day(s)${rec.suspendedUntil ? ` • <strong>Auto-Cleared to Play On:</strong> ${esc(rec.suspendedUntil)}` : ''}</div>` : ''}
            ${rec.injuryArea ? `<div><span class="text-vh-muted font-semibold">Injury Area / Expected Return:</span> <strong>${esc(rec.injuryArea)}</strong> ${rec.expectedReturn ? `(Return: ${esc(rec.expectedReturn)})` : ''}</div>` : ''}
            <div class="pt-2 border-t border-vh-border">
              <div class="text-[10px] font-bold uppercase text-vh-muted mb-1">Coach Report Details &amp; Justification</div>
              <div class="p-3 bg-white border border-vh-border text-vh-dark leading-relaxed">${esc(rec.reason)}</div>
            </div>
          </div>
        `}

        ${isFinalized ? `
          <div class="p-4 border border-vh-border ${rec.status === 'approved' ? 'bg-[#F0FDF4]' : 'bg-[#FEF2F2]'}">
            <div class="text-xs font-extrabold uppercase tracking-wider ${rec.status === 'approved' ? 'text-[#15803D]' : 'text-[#B91C1C]'}">
              ${esc(rec.approvedByLabel || rec.status)} • ${window.VH.utils.formatDate(rec.reviewedAt, 'short')}
            </div>
            <p class="text-sm text-vh-dark mt-2">${esc(rec.adminResponse)}</p>
          </div>
          <div class="flex justify-end mt-5">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="admin-creq-done">Close</button>
          </div>
        ` : `
          <div class="space-y-3">
            <div>
              <label for="admin-creq-note" class="block text-xs font-bold uppercase tracking-wider text-vh-dark mb-1">
                Admin &amp; Sports Director Response / Directive Note
              </label>
              <textarea id="admin-creq-note" class="vh-input" rows="3" style="height:auto; padding:10px; font-size:13px;" placeholder="Optional custom decision note (defaults to official Approved by Admin and Sports Director confirmation)..."></textarea>
            </div>
            <div id="admin-creq-err" class="hidden p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold"></div>
            <div class="flex justify-end gap-2.5 pt-3 border-t border-vh-border">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="admin-creq-cancel">Cancel</button>
              <button type="button" id="btn-creq-decline" class="vh-pill-btn text-xs" style="background:#B91C1C; border-color:#B91C1C;">Decline Request ✕</button>
              <button type="button" id="btn-creq-approve" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">${isSched ? 'Approve &amp; Publish Schedule ✓' : 'Approve Request ✓'}</button>
            </div>
          </div>
        `}
      </div>
    `;
    document.body.appendChild(modal);

    const closeAndRefresh = () => {
      modal.remove();
      const mount = document.getElementById('admin-main-mount');
      if (mount) renderMailboxModule(mount);
    };
    document.getElementById('admin-creq-close').onclick = closeAndRefresh;
    const doneBtn = document.getElementById('admin-creq-done');
    if (doneBtn) doneBtn.onclick = closeAndRefresh;
    const cancelBtn = document.getElementById('admin-creq-cancel');
    if (cancelBtn) cancelBtn.onclick = closeAndRefresh;

    if (!isFinalized) {
      const submitReview = (decision) => {
        const note = document.getElementById('admin-creq-note').value.trim();
        const res = ops.reviewCoachReport(reportId, decision, note);
        if (!res.ok) {
          const errEl = document.getElementById('admin-creq-err');
          errEl.textContent = res.error || 'Could not process review.';
          errEl.classList.remove('hidden');
          return;
        }
        if (window.VH.admin && typeof window.VH.admin.updateMailboxBadge === 'function') {
          window.VH.admin.updateMailboxBadge();
        }
        showToast(decision === 'approved'
          ? (isSched ? `Approved by Admin & Sports Director — delivered to ${res.deliveredCount} athlete(s).` : 'Coach report approved by Admin & Sports Director.')
          : 'Request declined and coach notified.');
        closeAndRefresh();
      };
      document.getElementById('btn-creq-approve').onclick = () => submitReview('approved');
      document.getElementById('btn-creq-decline').onclick = () => submitReview('declined');
    }
  };

  window.VH.adminModules.openClearanceRequest = function(requestId) {
    const cr = window.VH.clearanceRequests;
    if (!cr) return;
    const req = cr.openRequest(requestId);
    if (!req) return;
    if (window.VH.admin && typeof window.VH.admin.updateMailboxBadge === 'function') {
      window.VH.admin.updateMailboxBadge();
    }

    const athlete = window.VH.records.athletes.get(req.athleteId);
    const cat = athlete ? window.VH.records.categories.get(athlete.categoryId) : null;
    const isFinalized = Boolean(req.responseSentAt);
    const isImage = req.attachment && req.attachment.type && req.attachment.type.startsWith('image/');

    const existing = document.getElementById('vh-admin-req-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'vh-admin-req-modal';
    modal.className = 'vh-anim-modal-backdrop';
    modal.innerHTML = `
      <div class="vh-anim-modal-card" style="max-width:620px; max-height:90vh; overflow-y:auto;">
        <div class="flex justify-between items-center pb-4 mb-5 border-b border-vh-border">
          <div>
            <span class="vh-pill-tag">CLEARANCE APPLICATION REVIEW</span>
            <h3 class="text-xl font-bold text-vh-dark mt-1">${window.VH.utils.escapeHTML(req.athleteName)}</h3>
          </div>
          <button type="button" class="vh-cat-modal-close" id="admin-req-close" aria-label="Close modal">✕</button>
        </div>

        ${!athlete ? `
          <div class="p-3 mb-4 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold">
            Warning: This student-athlete record has been deleted from the roster. Approval is disabled.
          </div>
        ` : `
          <div class="grid grid-cols-2 gap-3 p-3 mb-4 bg-[#F8FAFC] border border-vh-border text-xs">
            <div><span class="text-vh-muted font-semibold">Approval For:</span> <strong>${window.VH.utils.escapeHTML(req.clearanceTypeLabel || 'New Player')}</strong></div>
            <div><span class="text-vh-muted font-semibold">Discipline:</span> <strong>${window.VH.utils.escapeHTML(cat ? cat.name : athlete.categoryId)}</strong></div>
            <div><span class="text-vh-muted font-semibold">Current State:</span> <strong>${window.VH.utils.escapeHTML(athlete.clearanceState || 'Unverified')}</strong></div>
            <div><span class="text-vh-muted font-semibold">Submitted:</span> <strong>${window.VH.utils.formatDate(req.submittedAt, 'long')}</strong></div>
            <div><span class="text-vh-muted font-semibold">Jersey:</span> <strong>#${window.VH.utils.escapeHTML(athlete.jerseyNo)}</strong></div>
          </div>
        `}

        <!-- Attachment Preview, Viewer & Download -->
        <div class="mb-5 p-4 bg-[#F8FAFC] border border-vh-border">
          <div class="flex justify-between items-center gap-2 flex-wrap mb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-vh-dark">Submitted Medical Document</span>
            ${req.attachment && req.attachment.dataUrl ? `
              <div class="flex items-center gap-2 flex-wrap">
                <button type="button" id="btn-admin-view-doc" class="vh-pill-btn text-xs" style="padding:5px 12px; min-height:32px; background:#14532D; border-color:#14532D;">
                  View Document ↗
                </button>
                <a href="${req.attachment.dataUrl}" download="${window.VH.utils.escapeHTML(req.attachment.name)}" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 12px; min-height:32px;">
                  Download File ↓
                </a>
              </div>
            ` : ''}
          </div>
          ${req.attachment && req.attachment.dataUrl ? (isImage ? `
            <img src="${req.attachment.dataUrl}" alt="Medical Clearance Attachment" style="max-height:260px; width:auto; margin:0 auto; border:1px solid #E2E8F0; cursor:pointer;" id="admin-doc-thumb-img">
          ` : `
            <div class="p-3 bg-white border border-vh-border text-xs text-vh-dark flex justify-between items-center gap-2 flex-wrap">
              <div><strong>PDF Document:</strong> ${window.VH.utils.escapeHTML(req.attachment.name)} (${Math.max(1, Math.round((req.attachment.size || 0) / 1024))} KB)</div>
              <button type="button" id="btn-admin-toggle-inline-pdf" class="text-[11px] font-bold text-[#14532D] hover:underline" style="background:none; border:none; padding:0; cursor:pointer;">Preview Inline ↓</button>
            </div>
            <div id="admin-pdf-inline-wrap" class="hidden mt-3"></div>
          `) : '<div class="text-xs text-vh-muted">No attachment found.</div>'}
        </div>

        ${isFinalized ? `
          <div class="p-4 border border-vh-border ${req.status === 'approved' ? 'bg-[#F0FDF4]' : 'bg-[#FEF2F2]'}">
            <div class="text-xs font-extrabold uppercase tracking-wider ${req.status === 'approved' ? 'text-[#15803D]' : 'text-[#B91C1C]'}">
              Final Decision: ${window.VH.utils.escapeHTML(req.status)} • Sent ${window.VH.utils.formatDate(req.responseSentAt, 'short')}
            </div>
            <p class="text-sm text-vh-dark mt-2">${window.VH.utils.escapeHTML(req.responseMessage)}</p>
            ${req.validUntil ? `<div class="text-xs text-vh-muted mt-2">Validity: ${window.VH.utils.formatDate(req.validFrom)} to ${window.VH.utils.formatDate(req.validUntil)}</div>` : ''}
          </div>
          <div class="flex justify-end mt-5">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="admin-req-done">Close</button>
          </div>
        ` : `
          <div class="space-y-4">
            <div>
              <div class="text-xs font-bold uppercase tracking-wider text-vh-dark mb-2">Validity Decision</div>
              <div class="flex gap-3">
                <button type="button" id="btn-req-approve" class="vh-pill-btn text-xs" style="flex:1; background:#14532D; border-color:#14532D; ${!athlete ? 'opacity:0.45; cursor:not-allowed;' : ''}" ${!athlete ? 'disabled' : ''}>
                  Approve Application ✓
                </button>
                <button type="button" id="btn-req-decline" class="vh-pill-btn text-xs" style="flex:1; background:#B91C1C; border-color:#B91C1C;">
                  Decline Application ✕
                </button>
              </div>
            </div>

            <div id="admin-req-response-wrap" class="${req.decision ? '' : 'hidden'}">
              <label for="admin-req-message" class="block text-xs font-bold uppercase tracking-wider text-vh-dark mb-1.5">
                Response Message to Athlete Mailbox
              </label>
              <textarea id="admin-req-message" class="vh-input" rows="3" style="height:auto; padding:10px; font-size:13px;">${window.VH.utils.escapeHTML(req.responseMessage || '')}</textarea>
            </div>

            <div id="admin-req-err" class="hidden p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold"></div>

            <div class="flex justify-end gap-3 pt-3 border-t border-vh-border">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="admin-req-cancel">Cancel</button>
              <button type="button" id="btn-req-send" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D; ${req.decision ? '' : 'opacity:0.5; cursor:not-allowed;'}" ${req.decision ? '' : 'disabled'}>
                Send Response →
              </button>
            </div>
          </div>
        `}
      </div>
    `;
    document.body.appendChild(modal);

    let createdBlobUrl = null;
    const getViewableUrl = () => {
      const raw = req.attachment && req.attachment.dataUrl ? String(req.attachment.dataUrl) : '';
      if (!raw) return '';
      if (createdBlobUrl) return createdBlobUrl;
      try {
        if (raw.startsWith('data:') && typeof atob === 'function' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          const commaIdx = raw.indexOf(',');
          if (commaIdx !== -1) {
            const header = raw.slice(5, commaIdx);
            const mime = header.split(';')[0] || (isImage ? 'image/jpeg' : 'application/pdf');
            const b64 = raw.slice(commaIdx + 1);
            const binStr = atob(b64);
            const bytes = new Uint8Array(binStr.length);
            for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
            createdBlobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
            return createdBlobUrl;
          }
        }
      } catch (_) {}
      return raw;
    };

    const openDocLightbox = () => {
      if (!req.attachment || !req.attachment.dataUrl) return;
      const viewUrl = getViewableUrl();
      const prevViewer = document.getElementById('vh-admin-doc-viewer');
      if (prevViewer) prevViewer.remove();

      const viewer = document.createElement('div');
      viewer.id = 'vh-admin-doc-viewer';
      viewer.className = 'vh-anim-modal-backdrop';
      viewer.style.zIndex = '110';
      viewer.innerHTML = `
        <div class="vh-anim-modal-card" style="max-width:860px; width:95vw; max-height:92vh; display:flex; flex-direction:column;">
          <div class="flex justify-between items-center gap-3 pb-3 mb-3 border-b border-vh-border">
            <div class="min-w-0">
              <span class="vh-pill-tag">DOCUMENT VIEWER</span>
              <h4 class="text-sm font-bold text-vh-dark mt-1 truncate">${window.VH.utils.escapeHTML(req.attachment.name)}</h4>
            </div>
            <div class="flex items-center gap-2">
              <a href="${viewUrl}" target="_blank" rel="noopener" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 12px; min-height:32px;">Open Tab ↗</a>
              <a href="${req.attachment.dataUrl}" download="${window.VH.utils.escapeHTML(req.attachment.name)}" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 12px; min-height:32px;">Download ↓</a>
              <button type="button" class="vh-cat-modal-close" id="admin-doc-viewer-close" aria-label="Close viewer">✕</button>
            </div>
          </div>
          <div style="flex:1; min-height:0; overflow:auto; background:#F8FAFC; border:1px solid #E2E8F0; padding:10px; text-align:center;">
            ${isImage ? `
              <img src="${viewUrl}" alt="${window.VH.utils.escapeHTML(req.attachment.name)}" style="max-width:100%; max-height:74vh; width:auto; margin:0 auto;">
            ` : `
              <iframe src="${viewUrl}" title="${window.VH.utils.escapeHTML(req.attachment.name)}" style="width:100%; height:72vh; border:none; background:#FFFFFF;"></iframe>
            `}
          </div>
        </div>
      `;
      document.body.appendChild(viewer);
      const closeViewer = () => viewer.remove();
      document.getElementById('admin-doc-viewer-close').onclick = closeViewer;
      if (typeof viewer.addEventListener === 'function') {
        viewer.addEventListener('click', (e) => {
          if (e.target === viewer) closeViewer();
        });
      }
    };

    const viewDocBtn = document.getElementById('btn-admin-view-doc');
    if (viewDocBtn) viewDocBtn.onclick = openDocLightbox;
    const thumbImg = document.getElementById('admin-doc-thumb-img');
    if (thumbImg) thumbImg.onclick = openDocLightbox;
    const inlineToggleBtn = document.getElementById('btn-admin-toggle-inline-pdf');
    const inlineWrap = document.getElementById('admin-pdf-inline-wrap');
    if (inlineToggleBtn && inlineWrap) {
      inlineToggleBtn.onclick = () => {
        const isHidden = inlineWrap.classList.contains('hidden');
        if (isHidden) {
          const viewUrl = getViewableUrl();
          inlineWrap.innerHTML = `<iframe src="${viewUrl}" title="${window.VH.utils.escapeHTML(req.attachment.name)}" style="width:100%; height:320px; border:1px solid #CBD5E1; background:#FFFFFF;"></iframe>`;
          inlineWrap.classList.remove('hidden');
          inlineToggleBtn.textContent = 'Hide Preview ↑';
        } else {
          inlineWrap.classList.add('hidden');
          inlineWrap.innerHTML = '';
          inlineToggleBtn.textContent = 'Preview Inline ↓';
        }
      };
    }

    const closeAndRefreshList = () => {
      const prevViewer = document.getElementById('vh-admin-doc-viewer');
      if (prevViewer) prevViewer.remove();
      if (createdBlobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(createdBlobUrl); } catch (_) {}
      }
      modal.remove();
      const mount = document.getElementById('admin-main-mount');
      if (mount) renderMailboxModule(mount);
    };
    document.getElementById('admin-req-close').onclick = closeAndRefreshList;
    const doneBtn = document.getElementById('admin-req-done');
    if (doneBtn) doneBtn.onclick = closeAndRefreshList;
    const cancelBtn = document.getElementById('admin-req-cancel');
    if (cancelBtn) cancelBtn.onclick = closeAndRefreshList;

    if (!isFinalized) {
      const approveBtn = document.getElementById('btn-req-approve');
      const declineBtn = document.getElementById('btn-req-decline');
      const sendBtn = document.getElementById('btn-req-send');
      const respWrap = document.getElementById('admin-req-response-wrap');
      const msgArea = document.getElementById('admin-req-message');
      const errEl = document.getElementById('admin-req-err');

      const applyDecision = (decision) => {
        errEl.classList.add('hidden');
        const res = cr.decideRequest(req.id, decision);
        if (!res.ok) {
          errEl.textContent = res.error || 'Could not record decision.';
          errEl.classList.remove('hidden');
          return;
        }
        respWrap.classList.remove('hidden');
        msgArea.value = res.request.responseMessage;
        sendBtn.disabled = false;
        sendBtn.style.opacity = '1';
        sendBtn.style.cursor = 'pointer';
      };

      if (approveBtn) approveBtn.onclick = () => applyDecision('approved');
      if (declineBtn) declineBtn.onclick = () => applyDecision('declined');

      sendBtn.onclick = () => {
        errEl.classList.add('hidden');
        const res = cr.sendResponse(req.id, msgArea.value);
        if (!res.ok) {
          errEl.textContent = res.error || 'Could not send response.';
          errEl.classList.remove('hidden');
          return;
        }
        showToast('Response delivered to athlete mailbox.');
        if (window.VH.admin && typeof window.VH.admin.updateMailboxBadge === 'function') {
          window.VH.admin.updateMailboxBadge();
        }
        closeAndRefreshList();
      };
    }
  };

  // =========================================================================
  // MODULE 10: COACH ACCOUNTS & ASSIGNMENTS (Admin Only)
  // =========================================================================
  window.VH.adminModules['coach-accounts'] = function(mount) {
    const rbac = window.VH.rbac;
    if (!rbac) return;
    const coaches = rbac.getUsers(u => u.role === 'coach');
    const categories = window.VH.records.categories.list();

    mount.innerHTML = `
      <div class="space-y-6">
        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <span class="vh-pill-tag mb-1.5">DIRECT COACH PROVISIONING</span>
          <h2 class="text-xl font-bold text-vh-dark">Create Coach Account &amp; Assign Team</h2>
          <p class="text-xs text-vh-muted mb-4">Provision personal coach accounts directly with an official email and password. New assigned coaches immediately appear in Quick Demo.</p>
          <form id="form-admin-create-coach" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Full Name *</label><input name="name" class="vh-input" placeholder="e.g., Coach Alex Rivera" required></div>
            <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Email *</label><input type="email" name="email" class="vh-input" placeholder="a.rivera@apex.edu" required></div>
            <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Password *</label><input type="text" name="password" class="vh-input" value="coach2026" minlength="6" placeholder="Min 6 chars" required></div>
            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Role, Team &amp; Division *</label>
              <div class="flex gap-2">
                <select name="coachRank" class="vh-select"><option value="head">Head</option><option value="assistant">Assistant</option></select>
                <select name="categoryId" class="vh-select">${categories.map(c => `<option value="${c.id}">${window.VH.utils.escapeHTML(c.name)}</option>`).join('')}</select>
                <select name="divisionId" class="vh-select"><option value="Men's">Men's</option><option value="Women's">Women's</option><option value="Co-Ed">Co-Ed</option></select>
              </div>
            </div>
            <button type="submit" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Create Account →</button>
          </form>
        </section>

        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <h2 class="text-lg font-bold text-vh-dark mb-4">Personal Coach Accounts (${coaches.length})</h2>
          <div class="overflow-x-auto border border-vh-border">
            <table class="w-full text-left border-collapse text-xs">
              <thead><tr class="bg-[#F8FAFC] border-b border-vh-border uppercase text-vh-muted"><th class="py-3 px-4">Coach</th><th class="py-3 px-4">Login Credentials</th><th class="py-3 px-4">Assigned Teams</th><th class="py-3 px-4">Status</th><th class="py-3 px-4 text-right">Action</th></tr></thead>
              <tbody class="divide-y divide-vh-border-subtle">
                ${coaches.length === 0 ? `
                  <tr><td colspan="5" class="py-8 text-center text-vh-muted">No coach accounts found. Create a coach account above or from Coaching Staff.</td></tr>
                ` : coaches.map(u => {
                  const asg = rbac.getCoachAssignments(u.id).map(a => {
                    const c = categories.find(ct => ct.id === a.categoryId);
                    const divTag = a.divisionId && a.divisionId !== 'All' ? ` (${a.divisionId})` : '';
                    return (c ? c.name : a.categoryId) + divTag;
                  });
                  return `
                    <tr>
                      <td class="py-3 px-4"><div class="font-bold text-vh-dark">${window.VH.utils.escapeHTML(u.name)}</div><div class="text-vh-muted">${window.VH.utils.escapeHTML(u.coachRank === 'assistant' ? 'Assistant Coach' : 'Head Coach')}</div></td>
                      <td class="py-3 px-4"><div>${window.VH.utils.escapeHTML(u.email)}</div><div class="text-vh-muted font-mono text-[11px]">pw: ${window.VH.utils.escapeHTML(u.passwordHash || '—')}</div></td>
                      <td class="py-3 px-4">${window.VH.utils.escapeHTML(asg.join(', ') || 'No coach assigned')}</td>
                      <td class="py-3 px-4"><span class="font-bold ${u.status === 'active' ? 'text-[#15803D]' : 'text-[#B91C1C]'}">${window.VH.utils.escapeHTML(u.status.toUpperCase())}</span></td>
                      <td class="py-3 px-4 text-right">
                        <div class="flex items-center justify-end gap-2">
                          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 10px; min-height:32px;" onclick="window.VH.adminModules.toggleCoachAccountStatus('${u.id}', '${u.status === 'active' ? 'inactive' : 'active'}')">
                            ${u.status === 'active' ? 'Deactivate' : 'Reactivate'}
                          </button>
                          <button type="button" class="vh-pill-btn vh-pill-btn--danger text-xs" style="padding:5px 10px; min-height:32px;" onclick="window.VH.adminModules.deleteCoachAccountRow('${u.id}')">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    const form = document.getElementById('form-admin-create-coach');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const res = rbac.createCoachAccount({
          name: form.name.value,
          email: form.email.value,
          password: form.password.value,
          coachRank: form.coachRank.value,
          categoryId: form.categoryId.value,
          divisionId: form.divisionId ? form.divisionId.value : "Men's"
        });
        showToast(res.ok ? `Coach account created for ${res.user.name}.` : res.error, res.ok ? 'success' : 'error');
        if (res.ok) window.VH.adminModules['coach-accounts'](mount);
      };
    }
  };

  window.VH.adminModules.deleteCoachAccountRow = function(userId) {
    if (!window.VH.rbac) return;
    const u = window.VH.rbac.getUserById(userId);
    if (!u) return;
    window.VH.admin.confirmDelete(
      `Delete Coach Account: ${u.name}?`,
      `Remove ${u.name} (${u.email}) from Coaching Staff and Coach Login access?`,
      function() {
        if (u.coachRecordId && window.VH.records.coaches.get(u.coachRecordId)) {
          window.VH.records.coaches.remove(u.coachRecordId);
        }
        window.VH.rbac.removeCoachAccount(u.id, u.email);
        showToast(`Coach account ${u.name} deleted.`);
        const mount = document.getElementById('admin-main-mount');
        if (mount) window.VH.adminModules['coach-accounts'](mount);
      }
    );
  };

  window.VH.adminModules.toggleCoachAccountStatus = function(coachId, newStatus) {
    if (!window.VH.rbac) return;
    window.VH.rbac.setCoachStatus(coachId, newStatus);
    showToast(`Coach account marked ${newStatus}.`);
    const mount = document.getElementById('admin-main-mount');
    if (mount) window.VH.adminModules['coach-accounts'](mount);
  };

  // =========================================================================
  // MODULE 11: ADMIN-TO-COACH ANNOUNCEMENTS
  // =========================================================================
  window.VH.adminModules['announcements'] = function(mount) {
    const categories = window.VH.records.categories.list();
    const list = window.VH.coachOps ? window.VH.coachOps.getAdminAnnouncements() : [];
    const user = window.VH.auth.getUser();

    mount.innerHTML = `
      <div class="space-y-6">
        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <h2 class="text-xl font-bold text-vh-dark mb-3">Send Announcement to Coaches</h2>
          <form id="form-admin-announcement" class="space-y-3">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Title *</label><input name="title" class="vh-input" required></div>
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Audience</label>
                <select name="audience" class="vh-select"><option value="all">All Coaches</option>${categories.map(c => `<option value="${c.id}">${window.VH.utils.escapeHTML(c.name)} Coaches</option>`).join('')}</select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Priority</label>
                <select name="priority" class="vh-select"><option value="normal">Normal</option><option value="urgent">Urgent</option></select>
              </div>
            </div>
            <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Message *</label><textarea name="body" class="vh-input" rows="2" style="height:auto; padding:10px;" required></textarea></div>
            <div class="flex justify-between items-center">
              <label class="text-xs font-semibold flex items-center gap-2"><input type="checkbox" name="ackRequired" checked> Require coach acknowledgement</label>
              <button type="submit" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Send Announcement →</button>
            </div>
          </form>
        </section>

        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <h3 class="text-base font-bold text-vh-dark mb-3">Sent Announcements (${list.length})</h3>
          <div class="space-y-2">
            ${list.length === 0 ? '<div class="text-xs text-vh-muted">No announcements sent yet.</div>' : list.map(a => `
              <div class="p-3 border border-vh-border bg-[#F8FAFC] text-xs flex justify-between items-center">
                <div><strong>${window.VH.utils.escapeHTML(a.title)}</strong> • ${window.VH.utils.escapeHTML(a.audience)}</div>
                <span class="font-bold text-[#14532D]">${a.ackCount} Acknowledged</span>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    const form = document.getElementById('form-admin-announcement');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        window.VH.coachOps.sendAnnouncement(user.userId, {
          title: form.title.value,
          audience: form.audience.value,
          priority: form.priority.value,
          body: form.body.value,
          ackRequired: form.ackRequired.checked
        });
        showToast('Announcement sent to coaches.');
        window.VH.adminModules['announcements'](mount);
      };
    }
  };

  // =========================================================================
  // MODULE 12: APPEND-ONLY AUDIT LOG (Admin Only)
  // =========================================================================
  window.VH.adminModules['audit-log'] = function(mount) {
    const logs = window.VH.rbac ? window.VH.rbac.getAuditLog() : [];
    mount.innerHTML = `
      <section class="vh-card bg-vh-card border border-vh-border p-6">
        <div class="flex justify-between items-center mb-4">
          <div>
            <h2 class="text-xl font-bold text-vh-dark">Institutional Audit Log</h2>
            <p class="text-xs text-vh-muted">Append-only trail of logins, schedules, availability updates, and role changes.</p>
          </div>
          <span class="vh-pill-tag">${logs.length} ENTRIES</span>
        </div>
        <div class="overflow-x-auto border border-vh-border">
          <table class="w-full text-left border-collapse text-xs">
            <thead><tr class="bg-[#F8FAFC] border-b border-vh-border uppercase text-vh-muted"><th class="py-2.5 px-3">Time</th><th class="py-2.5 px-3">Actor</th><th class="py-2.5 px-3">Action</th><th class="py-2.5 px-3">Entity</th></tr></thead>
            <tbody class="divide-y divide-vh-border-subtle">
              ${logs.slice(0, 60).map(l => `
                <tr>
                  <td class="py-2.5 px-3 text-vh-muted">${window.VH.utils.formatDate(l.at, 'short')}</td>
                  <td class="py-2.5 px-3 font-bold">${window.VH.utils.escapeHTML(l.actorName)} (${window.VH.utils.escapeHTML(l.actorRole)})</td>
                  <td class="py-2.5 px-3 font-semibold text-[#14532D]">${window.VH.utils.escapeHTML(l.action)}</td>
                  <td class="py-2.5 px-3 text-vh-muted">${window.VH.utils.escapeHTML(l.entity)} • ${window.VH.utils.escapeHTML(l.entityId)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  };

  // =========================================================================
  // MODULE 13: IMPORT CSV RECORD (Athletes, Games, Coaches, News -> Live Website)
  // =========================================================================
  function parseCsvText(csvText) {
    const raw = String(csvText || '').replace(/^\uFEFF/, '');
    const rows = [];
    let currentRow = [];
    let currentVal = '';
    let inQuotes = false;

    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      const next = raw[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentVal += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentVal += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentVal.trim());
        currentVal = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentVal.trim());
        if (currentRow.some(cell => cell !== '')) rows.push(currentRow);
        currentRow = [];
        currentVal = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentVal.trim());
        if (currentRow.some(cell => cell !== '')) rows.push(currentRow);
        currentRow = [];
        currentVal = '';
      } else {
        currentVal += ch;
      }
    }
    if (currentVal.length > 0 || currentRow.length > 0) {
      currentRow.push(currentVal.trim());
      if (currentRow.some(cell => cell !== '')) rows.push(currentRow);
    }

    if (rows.length < 2) {
      return { headers: rows[0] || [], objects: [] };
    }

    const headers = rows[0].map(h => String(h || '').trim());
    const objects = [];
    for (let r = 1; r < rows.length; r++) {
      const rowArr = rows[r];
      const obj = {};
      headers.forEach((hdr, idx) => {
        const normKey = hdr.toLowerCase().replace(/[^a-z0-9]/g, '');
        obj[normKey] = rowArr[idx] !== undefined ? rowArr[idx].trim() : '';
      });
      objects.push(obj);
    }
    return { headers: headers, objects: objects };
  }

  function resolveCsvCategoryId(rawCat) {
    const categories = window.VH.records.categories.list();
    const val = String(rawCat || '').trim();
    if (!val) return categories[0] ? categories[0].id : 'cat_basketball';
    const byId = categories.find(c => c.id.toLowerCase() === val.toLowerCase());
    if (byId) return byId.id;
    const byName = categories.find(c => c.name.toLowerCase() === val.toLowerCase() || String(c.code || '').toLowerCase() === val.toLowerCase());
    if (byName) return byName.id;
    const partial = categories.find(c => c.name.toLowerCase().includes(val.toLowerCase()) || val.toLowerCase().includes(c.name.toLowerCase()));
    if (partial) return partial.id;
    return categories[0] ? categories[0].id : 'cat_basketball';
  }

  function normalizeCsvDivision(rawDiv) {
    const s = String(rawDiv || '').trim();
    if (/women|female/i.test(s) && !/\bmen/i.test(s)) return "Women's";
    return "Men's";
  }

  function importCsvRecords(recordType, csvText) {
    const parsed = parseCsvText(csvText);
    const items = parsed.objects || [];
    if (items.length === 0) {
      return { ok: false, imported: 0, skipped: 0, error: 'CSV must include a header row and at least one data row.' };
    }

    const pick = (row, keys, fallback) => {
      for (let i = 0; i < keys.length; i++) {
        if (row[keys[i]] !== undefined && row[keys[i]] !== '') return row[keys[i]];
      }
      return fallback !== undefined ? fallback : '';
    };

    let imported = 0;
    let skipped = 0;
    const updatedGameCategories = new Set();

    items.forEach(row => {
      if (recordType === 'athletes') {
        let firstName = pick(row, ['firstname', 'first']);
        let lastName = pick(row, ['lastname', 'last']);
        const fullName = pick(row, ['fullname', 'name', 'athlete']);
        if ((!firstName || !lastName) && fullName) {
          const parts = fullName.trim().split(/\s+/);
          firstName = firstName || parts[0] || '';
          lastName = lastName || parts.slice(1).join(' ') || 'Athlete';
        }
        if (!firstName) { skipped++; return; }

        const catId = resolveCsvCategoryId(pick(row, ['categoryid', 'category', 'sport', 'discipline']));
        const division = normalizeCsvDivision(pick(row, ['division', 'divisionid', 'gender', 'teamdivision'], "Men's"));
        const rawClr = pick(row, ['clearancestate', 'medicalclearancestatus', 'clearance'], 'Cleared');
        const clearanceState = /pending/i.test(rawClr) ? 'Pending' : (/reject|fail/i.test(rawClr) ? 'Rejected' : (/incomplete/i.test(rawClr) ? 'Incomplete' : 'Cleared'));
        const rawStatus = pick(row, ['status', 'rosterstatus'], 'Active');
        const status = /injur/i.test(rawStatus) ? 'Injured' : (/suspend/i.test(rawStatus) ? 'Suspended' : (/inact/i.test(rawStatus) ? 'Inactive' : 'Active'));
        const defaultExpiry = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];

        window.VH.records.athletes.create({
          firstName: firstName,
          lastName: lastName,
          categoryId: catId,
          division: division,
          gender: division === "Women's" ? 'Female' : 'Male',
          jerseyNo: parseInt(pick(row, ['jerseyno', 'jersey', 'number'], '12'), 10) || 12,
          position: pick(row, ['position', 'pos', 'role'], 'Varsity Player'),
          yearLevel: pick(row, ['yearlevel', 'year', 'grade'], 'Junior'),
          heightCm: parseFloat(pick(row, ['heightcm', 'height'], '176')) || 176,
          weightKg: parseFloat(pick(row, ['weightkg', 'weight'], '68')) || 68,
          dateOfBirth: pick(row, ['dateofbirth', 'dob', 'birthdate'], '2004-06-15'),
          status: status,
          clearanceState: clearanceState,
          validUntil: pick(row, ['validuntil', 'clearancevaliduntil', 'expires'], defaultExpiry),
          stats: {}
        });
        imported++;
      } else if (recordType === 'games') {
        const opponent = pick(row, ['opponent', 'awayteam', 'away', 'visitor']);
        const homeTeam = pick(row, ['hometeam', 'home'], 'Apex State');
        const dateVal = pick(row, ['date', 'matchdate', 'scheduledate']);
        if (!opponent || !dateVal) { skipped++; return; }

        const catId = resolveCsvCategoryId(pick(row, ['categoryid', 'category', 'sport', 'discipline']));
        const division = normalizeCsvDivision(pick(row, ['division', 'divisionid', 'gender'], "Men's"));
        const rawStat = pick(row, ['status', 'matchstatus'], 'Scheduled');
        const status = /complet|final/i.test(rawStat) ? 'Completed' : (/live/i.test(rawStat) ? 'Live' : 'Scheduled');
        const hs = pick(row, ['homescore', 'homepts']);
        const as = pick(row, ['awayscore', 'awaypts']);

        window.VH.records.games.create({
          categoryId: catId,
          division: division,
          homeTeam: homeTeam,
          awayTeam: opponent,
          opponent: opponent,
          status: status,
          homeScore: hs !== '' ? (parseInt(hs, 10) || 0) : null,
          awayScore: as !== '' ? (parseInt(as, 10) || 0) : null,
          date: dateVal,
          time: pick(row, ['time', 'starttime'], '18:00'),
          venue: pick(row, ['venue', 'location', 'arena'], 'Apex Fieldhouse Arena')
        });
        if (status === 'Completed') updatedGameCategories.add(catId);
        imported++;
      } else if (recordType === 'coaches') {
        const name = pick(row, ['name', 'fullname', 'coachname', 'coach']);
        if (!name) { skipped++; return; }
        const catId = resolveCsvCategoryId(pick(row, ['categoryid', 'category', 'sport', 'discipline']));
        const division = normalizeCsvDivision(pick(row, ['division', 'divisionid', 'gender'], "Men's"));
        window.VH.records.coaches.create({
          name: name,
          title: pick(row, ['title', 'role', 'position'], 'Head Coach'),
          categoryId: catId,
          division: division,
          email: pick(row, ['email', 'mail'], name.toLowerCase().replace(/[^a-z0-9]+/g, '.') + '@apex.edu'),
          office: pick(row, ['office', 'room', 'location'], 'Athletics Complex'),
          experienceYears: parseInt(pick(row, ['experienceyears', 'experience', 'years'], '5'), 10) || 5,
          portalPassword: pick(row, ['password', 'portalpassword'], 'coach2026'),
          active: true
        });
        imported++;
      } else if (recordType === 'news') {
        const title = pick(row, ['title', 'headline', 'subject']);
        const body = pick(row, ['content', 'summary', 'body', 'description'], title);
        if (!title) { skipped++; return; }
        const featRaw = pick(row, ['featured', 'isfeatured'], 'false');
        window.VH.records.news.create({
          title: title,
          category: pick(row, ['category', 'sport', 'tag'], 'Administration'),
          summary: body,
          content: body,
          date: pick(row, ['date', 'publishedat'], new Date().toISOString().split('T')[0]),
          featured: /^(true|1|yes)$/i.test(featRaw)
        });
        imported++;
      }
    });

    updatedGameCategories.forEach(catId => {
      recalculateCategoryStandings(catId);
    });

    if (recordType === 'coaches' && imported > 0 && window.VH.rbac && typeof window.VH.rbac.getUsers === 'function') {
      window.VH.rbac.getUsers();
    }

    if (imported > 0 && window.VH.admin && typeof window.VH.admin.refreshSidebarBadges === 'function') {
      window.VH.admin.refreshSidebarBadges();
    }

    if (imported > 0 && window.VH.rbac && typeof window.VH.rbac.logAudit === 'function') {
      const user = (window.VH.auth && window.VH.auth.getUser()) || { userId: 'admin', fullName: 'Administrator', role: 'admin' };
      window.VH.rbac.logAudit('csv_import', recordType, `batch_${Date.now()}`, null, { imported: imported, skipped: skipped }, user);
    }

    return { ok: imported > 0, imported: imported, skipped: skipped, recordType: recordType };
  }

  window.VH.adminModules.parseCsv = parseCsvText;
  window.VH.adminModules.importCsvRecords = importCsvRecords;

  const CSV_SAMPLES = {
    athletes: 'firstName,lastName,category,division,jerseyNo,position,yearLevel,heightCm,weightKg,clearanceState,status\nJordan,Reyes,Basketball,Men\'s,23,Point Guard,Junior,184,78,Cleared,Active\nMia,Santos,Volleyball,Women\'s,8,Setter,Sophomore,172,62,Cleared,Active',
    games: 'category,division,homeTeam,opponent,status,homeScore,awayScore,date,time,venue\nBasketball,Women\'s,Apex Titans,Metro Owls,Completed,74,66,2026-11-28,18:00,Apex Fieldhouse Arena\nSoccer,Women\'s,Apex Strikers,Valley United,Scheduled,,,2026-12-10,16:00,University Stadium',
    coaches: 'name,title,category,division,email,office,experienceYears\nCoach Rafael Lim,Assistant Coach,Basketball,Men\'s,r.lim@apex.edu,Athletics Center Rm 208,6',
    news: 'title,category,summary,date,featured\nApex Women\'s Basketball Opens Conference Play,Basketball,Apex Women\'s Basketball opens the winter slate at Apex Fieldhouse Arena.,2026-11-30,true'
  };

  window.VH.adminModules['import-csv'] = function(mount) {
    let selectedType = 'athletes';
    let lastCsvText = '';
    let lastImportResult = null;

    function renderCsvView() {
      const parsed = lastCsvText ? parseCsvText(lastCsvText) : { headers: [], objects: [] };
      const previewRows = parsed.objects.slice(0, 8);

      mount.innerHTML = `
        <div class="space-y-6">
          <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 shadow-none">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 mb-6 border-b border-vh-border-subtle">
              <div>
                <span class="vh-pill-tag mb-1">BULK DATA INGESTION</span>
                <h2 class="text-2xl font-serif font-bold text-vh-dark">Import CSV Record</h2>
                <p class="text-xs text-vh-muted mt-1">
                  Upload a <code>.csv</code> file or paste CSV rows below. Imported athletes, game schedules, standings scores, coaches, and news automatically reflect across the live website.
                </p>
              </div>
              <button type="button" id="btn-csv-sample" class="vh-pill-btn vh-pill-btn--outline text-xs">
                Download Sample CSV Template ↓
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-4">
                <div>
                  <label for="csv-record-type" class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1.5">1. Target Record Type *</label>
                  <select id="csv-record-type" class="vh-select">
                    <option value="athletes" ${selectedType === 'athletes' ? 'selected' : ''}>Student-Athletes (Public Rosters &amp; Athlete Portal)</option>
                    <option value="games" ${selectedType === 'games' ? 'selected' : ''}>Game Schedules &amp; Scores (Schedules &amp; Division Standings)</option>
                    <option value="coaches" ${selectedType === 'coaches' ? 'selected' : ''}>Coaching Staff (About Page &amp; Rosters)</option>
                    <option value="news" ${selectedType === 'news' ? 'selected' : ''}>News &amp; Announcements (Landing Page &amp; News)</option>
                  </select>
                </div>

                <div>
                  <label for="csv-file-input" class="block text-xs font-bold uppercase tracking-wider text-vh-muted mb-1.5">2. Choose CSV File (.csv)</label>
                  <input type="file" id="csv-file-input" accept=".csv,text/csv" class="vh-input text-xs" style="padding:10px;">
                </div>

                <div>
                  <div class="flex justify-between items-center mb-1.5">
                    <label for="csv-raw-textarea" class="block text-xs font-bold uppercase tracking-wider text-vh-muted">Or Paste CSV Data</label>
                    <button type="button" id="btn-csv-load-sample" class="text-[11px] font-bold text-[#14532D] hover:underline" style="background:none; border:none; cursor:pointer;">Load Example Rows →</button>
                  </div>
                  <textarea id="csv-raw-textarea" class="vh-textarea font-mono text-xs" rows="7" placeholder="Paste CSV header and rows here...">${window.VH.utils.escapeHTML(lastCsvText)}</textarea>
                </div>

                <div class="flex flex-wrap items-center gap-3 pt-2">
                  <button type="button" id="btn-csv-import-run" class="vh-pill-btn text-xs" ${parsed.objects.length === 0 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
                    Import &amp; Publish to Website (${parsed.objects.length} ${parsed.objects.length === 1 ? 'Row' : 'Rows'}) →
                  </button>
                  <button type="button" id="btn-csv-clear" class="vh-pill-btn vh-pill-btn--outline text-xs">Clear</button>
                </div>
              </div>

              <div class="space-y-4">
                <div class="p-4 border border-vh-border bg-[#F8FAFC] text-xs space-y-2">
                  <div class="font-bold text-vh-dark uppercase tracking-wider">Expected Columns (${window.VH.utils.escapeHTML(selectedType)})</div>
                  <div class="font-mono text-[11px] text-[#14532D] break-all">${window.VH.utils.escapeHTML((CSV_SAMPLES[selectedType] || '').split('\n')[0])}</div>
                  <div class="text-[11px] text-vh-muted">Supports flexible column names (e.g. <code>sport</code> or <code>categoryId</code>) and auto-calculates division standings when Completed games are imported.</div>
                </div>

                ${lastImportResult ? `
                  <div id="csv-import-result-banner" class="p-4 border ${lastImportResult.ok ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'} text-xs space-y-2">
                    <div class="font-bold">${lastImportResult.ok ? `Successfully imported ${lastImportResult.imported} ${lastImportResult.recordType} record(s) to the live website!` : (lastImportResult.error || 'Import failed.')}</div>
                    ${lastImportResult.skipped > 0 ? `<div>Skipped ${lastImportResult.skipped} incomplete row(s).</div>` : ''}
                    ${lastImportResult.ok ? `<a href="${selectedType === 'games' ? '../index.html#schedules' : (selectedType === 'athletes' ? '../index.html#rosters' : (selectedType === 'coaches' ? '../index.html#about' : '../index.html#news'))}" target="_blank" class="inline-block font-bold underline">View Live on Public Website ↗</a>` : ''}
                  </div>
                ` : ''}

                <div id="csv-preview-wrap" class="border border-vh-border bg-white overflow-x-auto">
                  ${previewRows.length === 0 ? `
                    <div class="p-6 text-center text-xs text-vh-muted">
                      Select a <code>.csv</code> file or paste CSV rows to preview records before publishing.
                    </div>
                  ` : `
                    <div class="px-3 py-2 bg-[#F8FAFC] border-b border-vh-border text-[11px] font-bold uppercase text-vh-muted">
                      Preview (${parsed.objects.length} total row${parsed.objects.length === 1 ? '' : 's'})
                    </div>
                    <table class="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr class="border-b border-vh-border bg-[#F8FAFC]">
                          ${parsed.headers.slice(0, 6).map(h => `<th class="py-2 px-3 font-bold text-vh-dark">${window.VH.utils.escapeHTML(h)}</th>`).join('')}
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-vh-border-subtle">
                        ${previewRows.map(r => `
                          <tr>
                            ${parsed.headers.slice(0, 6).map(h => {
                              const k = h.toLowerCase().replace(/[^a-z0-9]/g, '');
                              return `<td class="py-2 px-3 text-vh-muted">${window.VH.utils.escapeHTML(r[k] || '—')}</td>`;
                            }).join('')}
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  `}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      const typeSel = document.getElementById('csv-record-type');
      const fileInput = document.getElementById('csv-file-input');
      const textarea = document.getElementById('csv-raw-textarea');
      const sampleBtn = document.getElementById('btn-csv-sample');
      const loadSampleBtn = document.getElementById('btn-csv-load-sample');
      const runBtn = document.getElementById('btn-csv-import-run');
      const clearBtn = document.getElementById('btn-csv-clear');

      if (typeSel) {
        typeSel.onchange = (e) => {
          selectedType = e.target.value;
          lastImportResult = null;
          renderCsvView();
        };
      }
      if (fileInput) {
        fileInput.onchange = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file || typeof FileReader === 'undefined') return;
          const reader = new FileReader();
          reader.onload = (ev) => {
            lastCsvText = String(ev.target.result || '');
            lastImportResult = null;
            renderCsvView();
          };
          reader.readAsText(file);
        };
      }
      if (textarea) {
        textarea.oninput = (e) => {
          lastCsvText = e.target.value;
          const countNow = parseCsvText(lastCsvText).objects.length;
          if (runBtn) {
            runBtn.disabled = countNow === 0;
            runBtn.style.opacity = countNow === 0 ? '0.5' : '1';
            runBtn.style.cursor = countNow === 0 ? 'not-allowed' : 'pointer';
            runBtn.textContent = `Import & Publish to Website (${countNow} ${countNow === 1 ? 'Row' : 'Rows'}) →`;
          }
        };
      }
      if (loadSampleBtn) {
        loadSampleBtn.onclick = () => {
          lastCsvText = CSV_SAMPLES[selectedType] || '';
          lastImportResult = null;
          renderCsvView();
        };
      }
      if (sampleBtn) {
        sampleBtn.onclick = () => {
          const content = CSV_SAMPLES[selectedType] || '';
          if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `varsityhub_${selectedType}_template.csv`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { try { a.remove(); URL.revokeObjectURL(url); } catch (_) {} }, 300);
          }
          showToast(`Sample ${selectedType} CSV template downloaded.`);
        };
      }
      if (clearBtn) {
        clearBtn.onclick = () => {
          lastCsvText = '';
          lastImportResult = null;
          renderCsvView();
        };
      }
      if (runBtn) {
        runBtn.onclick = () => {
          const res = importCsvRecords(selectedType, lastCsvText);
          lastImportResult = res;
          if (res.ok) {
            showToast(`Imported ${res.imported} ${selectedType} record(s) to the live website.`);
          } else {
            showToast(res.error || 'No valid rows imported.');
          }
          renderCsvView();
        };
      }
    }

    renderCsvView();
  };

})(window);
