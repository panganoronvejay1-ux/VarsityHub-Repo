/**
 * VarsityHub - Dedicated Coach Portal Controller (coach-portal.js)
 * Restyled with Motion Brew SidebarNav, Step-by-Step Portal Communication Modals,
 * DESIGN.md tokens, and UI/UX Pro Max accessibility/layout discipline.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const COACH_SVG_ICONS = {
    schedules: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    'my-athletes': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    'status-board': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    reports: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    messages: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    announcements: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>'
  };

  const COACH_MODULES = [
    { id: 'schedules', label: 'My Schedules', mobileLabel: 'Schedules', section: 'ops', note: 'Draft & submit for Admin approval', desc: 'Draft and submit practice or training sessions to Admin Mailbox before delivery to athletes' },
    { id: 'my-athletes', label: 'View My Athletes', mobileLabel: 'Athletes', section: 'ops', note: 'Team roster, clearance & reports', desc: 'View your assigned roster, cleared-to-play status, and report injuries or rule violations' },
    { id: 'status-board', label: 'Status Board', mobileLabel: 'Status', section: 'ops', note: 'Availability & clearance alerts', desc: 'Availability, injury tracking, clearance expiry alerts, and attendance for assigned athletes' },
    { id: 'reports', label: 'Reporting & Approvals', mobileLabel: 'Reports', section: 'comms', note: 'Admin mailbox requests & decisions', desc: 'Submit athlete injury or rule violation reports and track Admin & Sports Director approvals' },
    { id: 'messages', label: 'Athlete Messages', mobileLabel: 'Messages', section: 'comms', note: '1-to-1 & team broadcasts', desc: 'Direct 1-to-1 and team broadcast messaging with your assigned athletes only' },
    { id: 'announcements', label: 'Announcements', mobileLabel: 'Notices', section: 'comms', note: 'Admin directives inbox', desc: 'Institutional directives and updates from Athletic Administration' }
  ];

  let currentModule = 'schedules';
  const myAthletesState = { filter: 'all', query: '' };

  function showCoachToast(msg) {
    const existing = document.getElementById('vh-coach-toast');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.id = 'vh-coach-toast';
    el.className = 'vh-ap-toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3200);
  }

  function createActionModal(opts) {
    const esc = window.VH.utils ? window.VH.utils.escapeHTML : (s => String(s || ''));
    const modalId = opts.id || 'vh-coach-action-modal';
    const existing = document.getElementById(modalId);
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'vh-anim-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', opts.title || 'Coach Modal');

    modal.innerHTML = `
      <div class="vh-anim-modal-card" style="max-width:${opts.maxWidth || '540px'};">
        <div class="vh-cp-modal-head">
          <div>
            ${opts.tag ? `<span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">${esc(opts.tag)}</span>` : ''}
            <h3 style="font-size:1.1rem; font-weight:700; color:#0F172A; margin:${opts.tag ? '6px' : '0'} 0 0 0;">${esc(opts.title || '')}</h3>
            ${opts.subtitle ? `<p class="text-xs text-vh-muted mt-1">${esc(opts.subtitle)}</p>` : ''}
          </div>
          <button type="button" id="${modalId}-close" class="vh-cat-modal-close" aria-label="Close modal">✕</button>
        </div>
        <div data-cp-modal-body>${opts.bodyHtml || ''}</div>
        ${opts.footerHtml ? `<div style="display:flex; justify-content:flex-end; align-items:center; gap:8px; flex-wrap:wrap; padding-top:16px; margin-top:18px; border-top:1px solid #E2E8F0;">${opts.footerHtml}</div>` : ''}
      </div>
    `;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    const closeModal = () => {
      if (typeof document.removeEventListener === 'function') {
        document.removeEventListener('keydown', onKeyDown);
      }
      if (modal.parentNode) modal.remove();
    };

    if (typeof modal.addEventListener === 'function') {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }
    document.body.appendChild(modal);
    const closeBtn = document.getElementById(modalId + '-close');
    if (closeBtn) closeBtn.onclick = closeModal;
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', onKeyDown);
    }

    if (typeof opts.onMount === 'function') {
      opts.onMount(modal, closeModal);
    }
    return { modal: modal, close: closeModal };
  }

  window.VH.coachPortal = {
    isSidebarFolded: false,

    init: function() {
      if (window.VH.seed && typeof window.VH.seed.init === 'function') {
        window.VH.seed.init(false);
      }
      if (window.VH.rbac) {
        window.VH.rbac.ensureSeededUsers();
        const path = (window.location && window.location.pathname) ? window.location.pathname : '';
        const inPages = path.indexOf('/pages/') !== -1 || path.indexOf('\\pages\\') !== -1;
        const loginTarget = inPages ? 'coach-login.html' : 'coach-login.html';
        if (!window.VH.rbac.requireRole('coach', loginTarget)) {
          return;
        }
      }
      try {
        if (window.sessionStorage.getItem('vh_coach_sidebar_folded') === 'true') {
          this.isSidebarFolded = true;
        }
      } catch (e) {}

      this.renderShell();
      this.initInteractions();
      this.bindCrossTabRefresh();
      this.switchModule('schedules');
    },

    bindCrossTabRefresh: function() {
      if (this._crossTabBound || typeof window.addEventListener !== 'function') return;
      this._crossTabBound = true;
      let lastRefreshAt = 0;
      const refreshModule = () => {
        const now = Date.now();
        if (now - lastRefreshAt < 800) return;
        lastRefreshAt = now;
        const user = window.VH.auth ? window.VH.auth.getUser() : null;
        if (!user || user.role !== 'coach') return;
        const mount = document.getElementById('coach-main-mount');
        if (mount) this.switchModule(currentModule);
      };
      window.addEventListener('storage', (e) => {
        if (!e || !e.key || e.key.indexOf('vh.v1.') === 0) {
          refreshModule();
        }
      });
      window.addEventListener('focus', refreshModule);
    },

    renderNavItem: function(m, badgeVal) {
      const isActive = currentModule === m.id;
      const svg = COACH_SVG_ICONS[m.id] || '';
      const hasBadge = badgeVal !== undefined && badgeVal !== null && Number(badgeVal) > 0;
      const esc = window.VH.utils ? window.VH.utils.escapeHTML : (s => String(s || ''));
      return `
        <a
          href="#${m.id}"
          id="coach-nav-${m.id}"
          class="admin-sidebar-link ${isActive ? 'is-active' : ''}"
          onclick="event.preventDefault(); window.VH.coachPortal.switchModule('${m.id}')"
          data-title="${esc(m.label)}"
          data-note="${esc(m.note || '')}"
          aria-current="${isActive ? 'page' : 'false'}"
        >
          <div class="vh-nav-icon-slot">
            ${svg}
            ${hasBadge ? '<span class="vh-nav-ink-dot is-green"></span>' : ''}
          </div>
          <div class="vh-nav-label-wrap">
            <span class="truncate">${esc(m.label)}</span>
            ${hasBadge ? `<span class="vh-nav-count-badge">${badgeVal}</span>` : ''}
          </div>
        </a>
      `;
    },

    renderShell: function() {
      const mount = document.getElementById('coach-app-root');
      if (!mount) return;
      const esc = window.VH.utils ? window.VH.utils.escapeHTML : (s => String(s || ''));
      const user = window.VH.auth.getUser() || { userId: '', fullName: 'Coach', email: '', coachRank: 'head' };
      const assignments = window.VH.rbac ? window.VH.rbac.getCoachAssignments(user.userId) : [];
      const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
      const assignedLabels = assignments.map(a => {
        const c = categories.find(cat => cat.id === a.categoryId);
        const divTag = a.divisionId && a.divisionId !== 'All' ? ` (${a.divisionId})` : '';
        return (c ? c.name : a.categoryId) + divTag;
      });
      const portalHome = (window.location && window.location.pathname && window.location.pathname.includes('/pages/')) ? '../index.html' : 'index.html';
      const foldedClass = this.isSidebarFolded ? 'is-folded' : '';

      const schedCount = window.VH.coachOps ? window.VH.coachOps.getCoachSchedules(user.userId).length : 0;
      const athCount = window.VH.coachOps ? window.VH.coachOps.getAssignedAthletes(user.userId).length : 0;
      const repUnread = (window.VH.coachOps && typeof window.VH.coachOps.getUnreadCoachReportCount === 'function')
        ? window.VH.coachOps.getUnreadCoachReportCount(user.userId)
        : 0;
      const annUnread = window.VH.coachOps
        ? window.VH.coachOps.getAnnouncementsForCoach(user.userId).filter(a => a.ackRequired && !a.acknowledgedAt).length
        : 0;
      const initials = String(user.fullName || 'CH').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'CH';

      mount.innerHTML = `
        <div class="vh-container py-6">
          <div class="vh-admin-shell-layout" id="coach-shell-layout">
            <!-- LEFT COLUMN: Motion Brew SidebarNav -->
            <aside class="vh-sidebar-nav ${foldedClass}" id="coach-sidebar" aria-label="Coach Navigation">
              <div>
                <div class="vh-sidebar-header">
                  <div class="vh-brand-row">
                    <div class="vh-logo-pinwheel" title="VarsityHub Coach Portal" onclick="window.VH.coachPortal.switchModule('schedules')">
                      <img src="${portalHome.startsWith('..') ? '../' : ''}assets/apex-official-logo.jpg" alt="Apex State University Athletics Official Logo" class="vh-official-logo-img">
                    </div>
                    <div class="vh-brand-text">
                      <span class="font-bold text-base text-vh-dark leading-tight">VarsityHub</span>
                      <span class="text-[10px] uppercase tracking-wider font-extrabold text-[#14532D] leading-none mt-0.5">Coach Portal</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    id="vh-coach-fold-btn"
                    class="vh-fold-btn"
                    onclick="window.VH.coachPortal.toggleFold()"
                    aria-label="Toggle sidebar rail"
                    aria-expanded="${!this.isSidebarFolded}"
                    data-title="${this.isSidebarFolded ? 'Expand Sidebar' : 'Collapse Sidebar'}"
                  >
                    <svg class="vh-fold-icon-close w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="3" ry="3"/>
                      <line x1="9" y1="3" x2="9" y2="21"/>
                      <polyline points="15 9 12 12 15 15"/>
                    </svg>
                    <svg class="vh-fold-icon-open w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="3" ry="3"/>
                      <line x1="9" y1="3" x2="9" y2="21"/>
                      <polyline points="13 9 16 12 13 15"/>
                    </svg>
                  </button>
                </div>

                <div class="vh-fold-spacer" id="vh-coach-fold-spacer"></div>

                <nav class="vh-nav-list-container" id="coach-nav-list-container" aria-label="Coach Modules">
                  <div class="vh-nav-active-pill" id="vh-coach-active-pill"></div>
                  <div class="vh-nav-hover-pill" id="vh-coach-hover-pill"></div>

                  <div class="vh-nav-section-title">
                    <span class="vh-nav-section-text">Team Operations</span>
                    <span class="vh-nav-section-hairline"></span>
                  </div>
                  ${this.renderNavItem(COACH_MODULES[0], schedCount)}
                  ${this.renderNavItem(COACH_MODULES[1], athCount)}
                  ${this.renderNavItem(COACH_MODULES[2], null)}

                  <div class="vh-nav-section-title">
                    <span class="vh-nav-section-text">Communications</span>
                    <span class="vh-nav-section-hairline"></span>
                  </div>
                  ${this.renderNavItem(COACH_MODULES[3], repUnread)}
                  ${this.renderNavItem(COACH_MODULES[4], null)}
                  ${this.renderNavItem(COACH_MODULES[5], annUnread)}
                </nav>
              </div>

              <div>
                <div
                  class="vh-account-row"
                  id="coach-account-row"
                  role="button"
                  tabindex="0"
                  onclick="window.VH.coachPortal.openAccountModal()"
                  onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); window.VH.coachPortal.openAccountModal();}"
                  style="cursor:pointer;"
                  data-title="${esc(user.fullName)}"
                  data-note="${esc((user.email || '') + ' • ' + (assignedLabels.join(', ') || 'Unassigned'))}"
                >
                  <div class="vh-account-left">
                    <div class="vh-account-avatar-slot">
                      <div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; background:#14532D; color:#FFFFFF; font-size:11px; font-weight:800;">
                        ${esc(initials)}
                      </div>
                      <span class="vh-account-online-dot" title="Signed in as Coach"></span>
                    </div>
                    <div class="vh-account-meta">
                      <div class="font-bold text-xs text-vh-dark truncate leading-tight">${esc(user.fullName)}</div>
                      <div class="text-[11px] text-[#64748B] truncate mt-0.5">${esc(user.email || '')}</div>
                    </div>
                  </div>
                </div>

                <div class="vh-sidebar-footer-actions">
                  <a href="${portalHome}" class="vh-pill-btn vh-pill-btn--outline w-full text-xs text-center justify-center py-2" target="_blank" rel="noopener">
                    <span>Public Portal ↗</span>
                  </a>
                  <button type="button" id="btn-cp-sign-out" class="vh-pill-btn w-full text-xs justify-center py-2" style="background:#14532D; border-color:#14532D;" onclick="window.VH.coachPortal.openSignOutModal()">
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </aside>

            <!-- RIGHT COLUMN: Coach Workspace -->
            <main class="vh-admin-workspace-col" id="coach-workspace">
              <div class="vh-card bg-vh-card border border-vh-border p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <span class="vh-pill-tag mb-2">COACHING WORKSPACE • ${esc(user.coachRank === 'assistant' ? 'ASSISTANT COACH' : 'HEAD COACH')}</span>
                  <h1 class="text-2xl font-bold text-vh-dark mt-1" id="coach-workspace-title">My Schedules</h1>
                  <p class="text-xs text-vh-muted mt-1" id="coach-workspace-desc"></p>
                </div>
                <div class="flex items-center gap-2.5 flex-wrap">
                  <button type="button" id="btn-cp-activity-log" class="vh-pill-btn vh-pill-btn--outline text-xs" onclick="window.VH.coachPortal.openActivityModal()">
                    <span>Activities</span>
                  </button>
                  <button type="button" id="btn-cp-open-id-card" class="vh-pill-btn vh-pill-btn--outline text-xs" onclick="window.VH.athleteIdCard && window.VH.athleteIdCard.openCoachIdCardModal('${esc(user.userId)}')">
                    <span>Coach ID Card</span>
                  </button>
                  <button type="button" id="btn-cp-new-schedule" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" onclick="window.VH.coachPortal.openScheduleWizard()">
                    <span>+ Post Schedule</span>
                  </button>
                  <button type="button" id="btn-cp-new-message" class="vh-pill-btn vh-pill-btn--outline text-xs" onclick="window.VH.coachPortal.openMessageWizard()">
                    <span>Message Athletes →</span>
                  </button>
                </div>
              </div>

              <div id="coach-kpi-mount"></div>
              <div id="coach-activities-mount" class="w-full"></div>
              <div id="coach-main-mount" class="w-full"></div>
            </main>
          </div>
        </div>

        <!-- Mobile Bottom Nav -->
        <nav class="vh-mobile-bottom-bar" id="coach-mobile-bar" aria-label="Coach Mobile Navigation">
          <div class="vh-mobile-scroll-row">
            ${COACH_MODULES.map(m => `
              <a
                href="#${m.id}"
                class="vh-mobile-nav-item ${currentModule === m.id ? 'is-active' : ''}"
                id="coach-mobile-nav-${m.id}"
                onclick="event.preventDefault(); window.VH.coachPortal.switchModule('${m.id}')"
              >
                <span class="vh-mobile-icon flex items-center justify-center">${COACH_SVG_ICONS[m.id] || ''}</span>
                <span class="vh-mobile-label">${esc(m.mobileLabel || m.label.split(' ')[0])}</span>
              </a>
            `).join('')}
          </div>
        </nav>

        <!-- Slim Rail Spring Tooltip -->
        <div id="vh-coach-spring-tooltip" class="vh-sidebar-spring-tooltip" role="tooltip" aria-hidden="true"></div>
      `;
    },

    initInteractions: function() {
      const tooltip = document.getElementById('vh-coach-spring-tooltip');
      const self = this;

      if (tooltip) {
        document.querySelectorAll('#coach-sidebar .admin-sidebar-link, #vh-coach-fold-btn, #coach-account-row').forEach(el => {
          el.addEventListener('mouseenter', function() {
            if (!self.isSidebarFolded) return;
            const title = el.getAttribute('data-title') || el.getAttribute('aria-label');
            const note = el.getAttribute('data-note') || '';
            if (!title) return;
            tooltip.innerHTML = `
              <div class="vh-sidebar-spring-tooltip-title">${window.VH.utils.escapeHTML(title)}</div>
              ${note ? `<div class="vh-sidebar-spring-tooltip-desc">${window.VH.utils.escapeHTML(note)}</div>` : ''}
            `;
            tooltip.classList.add('is-visible');
            if (typeof el.getBoundingClientRect === 'function') {
              const rect = el.getBoundingClientRect();
              tooltip.style.top = (rect.top + rect.height / 2 - 20) + 'px';
              tooltip.style.left = (rect.right + 12) + 'px';
            }
          });
          el.addEventListener('mouseleave', function() {
            tooltip.classList.remove('is-visible');
          });
        });
      }

      const container = document.getElementById('coach-nav-list-container');
      const hoverPill = document.getElementById('vh-coach-hover-pill');
      if (container && hoverPill) {
        container.querySelectorAll('.admin-sidebar-link').forEach(link => {
          link.addEventListener('mouseenter', function() {
            if (typeof link.getBoundingClientRect !== 'function') return;
            const r = link.getBoundingClientRect();
            const cr = container.getBoundingClientRect();
            hoverPill.style.top = (r.top - cr.top) + 'px';
            hoverPill.style.height = link.offsetHeight + 'px';
            hoverPill.style.width = self.isSidebarFolded ? '40px' : '100%';
            hoverPill.style.opacity = '1';
          });
        });
        container.addEventListener('mouseleave', function() {
          hoverPill.style.opacity = '0';
        });
      }
    },

    toggleFold: function() {
      this.isSidebarFolded = !this.isSidebarFolded;
      try {
        window.sessionStorage.setItem('vh_coach_sidebar_folded', this.isSidebarFolded ? 'true' : 'false');
      } catch (e) {}
      const sidebar = document.getElementById('coach-sidebar');
      const foldBtn = document.getElementById('vh-coach-fold-btn');
      if (sidebar) sidebar.classList.toggle('is-folded', this.isSidebarFolded);
      if (foldBtn) {
        foldBtn.setAttribute('aria-expanded', String(!this.isSidebarFolded));
        foldBtn.setAttribute('data-title', this.isSidebarFolded ? 'Expand Sidebar' : 'Collapse Sidebar');
      }
      setTimeout(() => this.updateActivePill(currentModule), 40);
    },

    updateActivePill: function(moduleId) {
      const activeLink = document.getElementById('coach-nav-' + (moduleId || currentModule));
      const activePill = document.getElementById('vh-coach-active-pill');
      const container = document.getElementById('coach-nav-list-container');
      if (!activeLink || !activePill || !container) return;
      if (typeof activeLink.getBoundingClientRect !== 'function' || typeof container.getBoundingClientRect !== 'function') return;
      const lr = activeLink.getBoundingClientRect();
      const cr = container.getBoundingClientRect();
      activePill.style.top = (lr.top - cr.top) + 'px';
      activePill.style.height = (activeLink.offsetHeight || 40) + 'px';
      activePill.style.left = '0px';
      activePill.style.width = this.isSidebarFolded ? '40px' : '100%';
      activePill.style.opacity = '1';
    },

    renderKpiStrip: function() {
      const kpiMount = document.getElementById('coach-kpi-mount');
      if (!kpiMount || !window.VH.coachOps) return;
      const user = window.VH.auth.getUser();
      const board = window.VH.coachOps.getTeamAvailabilityBoard(user.userId);
      const scheds = window.VH.coachOps.getCoachSchedules(user.userId);
      const clearedCount = board.filter(r => r.availabilityStatus === 'Cleared to play' || r.availabilityStatus === 'Cleared with restrictions').length;
      const pubCount = scheds.filter(s => s.status === 'published').length;
      const unreadAnn = window.VH.coachOps.getAnnouncementsForCoach(user.userId).filter(a => a.ackRequired && !a.acknowledgedAt).length;

      kpiMount.innerHTML = `
        <div class="vh-cp-kpi-grid">
          <button type="button" id="kpi-card-athletes" class="vh-cp-kpi-card vh-cp-kpi-card--interactive" onclick="window.VH.coachPortal.openKpiSummaryModal('athletes')">
            <span class="vh-cp-kpi-lbl">Assigned Athletes</span>
            <span class="vh-cp-kpi-val">${board.length}</span>
            <span class="vh-cp-kpi-hint">Inspect roster →</span>
          </button>
          <button type="button" id="kpi-card-readiness" class="vh-cp-kpi-card vh-cp-kpi-card--interactive" onclick="window.VH.coachPortal.openKpiSummaryModal('readiness')">
            <span class="vh-cp-kpi-lbl">Ready to Train</span>
            <span class="vh-cp-kpi-val">${clearedCount} / ${board.length}</span>
            <span class="vh-cp-kpi-hint">View clearance status →</span>
          </button>
          <button type="button" id="kpi-card-schedules" class="vh-cp-kpi-card vh-cp-kpi-card--interactive" onclick="window.VH.coachPortal.openKpiSummaryModal('schedules')">
            <span class="vh-cp-kpi-lbl">Published Sessions</span>
            <span class="vh-cp-kpi-val">${pubCount}</span>
            <span class="vh-cp-kpi-hint">Check delivery receipts →</span>
          </button>
          <button type="button" id="kpi-card-announcements" class="vh-cp-kpi-card vh-cp-kpi-card--interactive" onclick="window.VH.coachPortal.openKpiSummaryModal('announcements')">
            <span class="vh-cp-kpi-lbl">Pending Acknowledgements</span>
            <span class="vh-cp-kpi-val">${unreadAnn}</span>
            <span class="vh-cp-kpi-hint">Review directives →</span>
          </button>
        </div>
      `;
    },

    buildDashboardActivities: function(coachId) {
      if (!window.VH.coachOps) return [];
      const activities = [];
      const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];

      window.VH.coachOps.getCoachSchedules(coachId).forEach(s => {
        const cat = categories.find(c => c.id === s.categoryId);
        const statusLabel = s.status === 'published' ? 'Published Session' : (s.status === 'cancelled' ? 'Cancelled Session' : 'Saved Draft');
        activities.push({
          id: 'act_sched_' + s.id,
          kind: 'schedule',
          refId: s.id,
          badge: s.status.toUpperCase(),
          title: `${statusLabel}: ${s.title}`,
          summary: `${cat ? cat.name : s.categoryId} • ${window.VH.coachOps.formatManilaDateTime(s.date, s.startTime)} • ${s.venue}`,
          at: s.updatedAt || s.publishedAt || s.createdAt,
          module: 'schedules',
          details: s
        });
      });

      const athletes = window.VH.coachOps.getAssignedAthletes(coachId);
      athletes.forEach(a => {
        const hist = window.VH.coachOps.getAvailabilityHistory(coachId, a.id);
        hist.forEach(h => {
          activities.push({
            id: 'act_avh_' + h.id,
            kind: 'availability',
            refId: a.id,
            badge: 'STATUS',
            title: `${a.firstName} ${a.lastName}: ${h.oldStatus || 'Unset'} → ${h.newStatus}`,
            summary: h.note ? h.note : `Updated by ${h.changedByName || 'Coach'}`,
            at: h.changedAt,
            module: 'status-board',
            details: Object.assign({ athleteName: a.firstName + ' ' + a.lastName, jerseyNo: a.jerseyNo }, h)
          });
        });
      });

      window.VH.coachOps.getMessagesForCoach(coachId, 'coach').forEach(m => {
        activities.push({
          id: 'act_msg_' + m.id,
          kind: 'message',
          refId: m.athleteId,
          badge: 'MESSAGE',
          title: m.senderRole === 'coach' ? `Message to ${m.athleteName}` : `Reply from ${m.athleteName}`,
          summary: m.body,
          at: m.sentAt,
          module: 'messages',
          details: m
        });
      });

      window.VH.coachOps.getAnnouncementsForCoach(coachId).forEach(ann => {
        activities.push({
          id: 'act_ann_' + ann.id,
          kind: 'announcement',
          refId: ann.id,
          badge: ann.acknowledgedAt ? 'ACKNOWLEDGED' : (ann.ackRequired ? 'ACTION NEEDED' : 'DIRECTIVE'),
          title: `Admin Directive: ${ann.title}`,
          summary: ann.body,
          at: ann.acknowledgedAt || ann.createdAt,
          module: 'announcements',
          details: ann
        });
      });

      return activities.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
    },

    renderActivitiesStrip: function() {
      const mount = document.getElementById('coach-activities-mount');
      if (!mount || !window.VH.coachOps) return;
      const user = window.VH.auth.getUser();
      const esc = window.VH.utils.escapeHTML;
      const items = this.buildDashboardActivities(user.userId);
      const preview = items.slice(0, 3);

      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-5" id="coach-activities-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
            <div>
              <span class="vh-cp-kpi-lbl">Recent Dashboard Activities</span>
              <div class="text-xs text-vh-muted mt-0.5">Click any activity to inspect details or jump directly to the action modal.</div>
            </div>
            <button type="button" id="btn-cp-view-all-activities" class="vh-pill-btn vh-pill-btn--outline text-xs" style="min-height:36px; padding:6px 12px;" onclick="window.VH.coachPortal.openActivityModal()">
              <span>View All (${items.length}) →</span>
            </button>
          </div>
          ${preview.length === 0 ? `
            <div style="padding:16px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">
              No coaching activities recorded yet. Post a schedule or update an athlete status to log activity.
            </div>
          ` : `
            <div class="space-y-2">
              ${preview.map(act => `
                <button type="button" class="vh-cp-activity-item" onclick="window.VH.coachPortal.openActivityDetailModal('${esc(act.id)}')">
                  <div style="min-width:0;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      <span class="vh-pill-tag" style="font-size:9px; padding:1px 6px;">${esc(act.badge)}</span>
                      <span class="text-xs font-bold text-vh-dark truncate">${esc(act.title)}</span>
                    </div>
                    <div class="text-[11px] text-vh-muted truncate mt-1">${esc(act.summary)}</div>
                  </div>
                  <span class="text-[11px] font-bold text-[#14532D] whitespace-nowrap">Inspect →</span>
                </button>
              `).join('')}
            </div>
          `}
        </section>
      `;
    },

    switchModule: function(moduleId) {
      currentModule = moduleId;
      const mod = COACH_MODULES.find(m => m.id === moduleId) || COACH_MODULES[0];
      const titleEl = document.getElementById('coach-workspace-title');
      const descEl = document.getElementById('coach-workspace-desc');
      if (titleEl) titleEl.textContent = mod.label;
      if (descEl) descEl.textContent = mod.desc;

      COACH_MODULES.forEach(m => {
        const active = m.id === moduleId;
        const el = document.getElementById('coach-nav-' + m.id);
        if (el) {
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-current', active ? 'page' : 'false');
        }
        const mob = document.getElementById('coach-mobile-nav-' + m.id);
        if (mob) mob.classList.toggle('is-active', active);
      });

      this.updateActivePill(moduleId);
      const kpiMount = document.getElementById('coach-kpi-mount');
      const actMount = document.getElementById('coach-activities-mount');
      if (moduleId === 'my-athletes') {
        if (kpiMount) { kpiMount.innerHTML = ''; kpiMount.classList.add('hidden'); }
        if (actMount) { actMount.innerHTML = ''; actMount.classList.add('hidden'); }
      } else {
        if (kpiMount) kpiMount.classList.remove('hidden');
        if (actMount) actMount.classList.remove('hidden');
        this.renderKpiStrip();
        this.renderActivitiesStrip();
      }

      const mount = document.getElementById('coach-main-mount');
      if (!mount) return;
      if (moduleId === 'schedules') this.renderSchedulesModule(mount);
      else if (moduleId === 'my-athletes') this.renderMyAthletesModule(mount);
      else if (moduleId === 'status-board') this.renderStatusBoardModule(mount);
      else if (moduleId === 'reports') this.renderReportsModule(mount);
      else if (moduleId === 'messages') this.renderMessagesModule(mount);
      else if (moduleId === 'announcements') this.renderAnnouncementsModule(mount);
    },

    // =========================================================================
    // STEP-BY-STEP MODAL 1: PUBLISH SCHEDULE TO ATHLETE PORTAL
    // =========================================================================
    openScheduleWizard: function() {
      const user = window.VH.auth.getUser();
      const assignments = window.VH.rbac.getCoachAssignments(user.userId);
      const categories = window.VH.records.categories.list();
      const assignedSquads = assignments.map(a => {
        const cat = categories.find(c => c.id === a.categoryId);
        if (!cat) return null;
        const divId = a.divisionId || 'All';
        return {
          key: a.categoryId + '::' + divId,
          categoryId: a.categoryId,
          divisionId: divId,
          cat: cat,
          label: `${cat.name} — ${divId === 'All' ? 'All Divisions' : divId + ' Division'}`
        };
      }).filter(Boolean);
      const isAssistant = user.coachRank === 'assistant';
      const today = new Date().toISOString().split('T')[0];

      if (assignedSquads.length === 0) {
        showCoachToast('No assigned teams found. Contact Admin for team assignments.');
        return;
      }

      const existing = document.getElementById('vh-coach-step-modal');
      if (existing) existing.remove();

      let step = 1;
      const state = {
        squadKey: assignedSquads[0].key,
        categoryId: assignedSquads[0].categoryId,
        divisionId: assignedSquads[0].divisionId,
        type: 'practice',
        title: '',
        date: today,
        startTime: '16:00',
        endTime: '18:00',
        venue: '',
        notes: ''
      };

      const modal = document.createElement('div');
      modal.id = 'vh-coach-step-modal';
      modal.className = 'vh-anim-modal-backdrop';
      document.body.appendChild(modal);

      const renderWizard = () => {
        const esc = window.VH.utils.escapeHTML;
        const selectedSquad = assignedSquads.find(s => s.key === state.squadKey) || assignedSquads[0];
        state.categoryId = selectedSquad.categoryId;
        state.divisionId = selectedSquad.divisionId;
        const selectedCat = selectedSquad.cat;
        const targetAthletes = window.VH.records.athletes.list(a => {
          if (a.categoryId !== state.categoryId) return false;
          if (!window.VH.coachOps || typeof window.VH.coachOps.resolveAthleteDivision !== 'function') return true;
          const athDiv = window.VH.coachOps.resolveAthleteDivision(a, selectedCat);
          return window.VH.coachOps.divisionMatches(athDiv, state.divisionId);
        });

        const breakdown = (window.VH.coachOps && typeof window.VH.coachOps.buildScheduleRosterBreakdown === 'function')
          ? window.VH.coachOps.buildScheduleRosterBreakdown([state.categoryId], state.divisionId)
          : { joiningAthletes: targetAthletes.map(a => ({ id: a.id, name: a.firstName + ' ' + a.lastName, jerseyNo: a.jerseyNo })), excludedAthletes: [] };

        modal.innerHTML = `
          <div class="vh-anim-modal-card" style="max-width:600px; max-height:90vh; overflow-y:auto;">
            <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid #E2E8F0;">
              <div>
                <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">COACH → ADMIN MAILBOX APPROVAL</span>
                <h3 style="font-size:1.15rem; font-weight:700; color:#0F172A; margin:6px 0 0 0;">Request Training Schedule Approval</h3>
              </div>
              <button type="button" class="vh-cat-modal-close" id="wiz-close" aria-label="Close modal">✕</button>
            </div>

            <div class="vh-cp-stepper" role="tablist">
              <div class="vh-cp-step-pill ${step === 1 ? 'is-active' : (step > 1 ? 'is-done' : '')}">1. Team &amp; Type</div>
              <div class="vh-cp-step-pill ${step === 2 ? 'is-active' : (step > 2 ? 'is-done' : '')}">2. Time &amp; Venue</div>
              <div class="vh-cp-step-pill ${step === 3 ? 'is-active' : ''}">3. Review &amp; Submit</div>
            </div>

            <div id="wiz-err" class="hidden" style="margin-bottom:12px; padding:10px 12px; background:#FEF2F2; border:1px solid #FECACA; color:#B91C1C; font-size:12px; font-weight:700;"></div>

            ${step === 1 ? `
              <div class="vh-cp-stack">
                <div>
                  <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Assigned Sport &amp; Division *</label>
                  <select id="wiz-cat" class="vh-select">
                    ${assignedSquads.map(s => `<option value="${esc(s.key)}" ${s.key === state.squadKey ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                  </select>
                  <div class="text-[11px] font-semibold text-[#14532D] mt-1">Division Scope: ${esc(state.divisionId === 'All' ? 'All Divisions' : state.divisionId + ' Division')}</div>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Session Type *</label>
                  <select id="wiz-type" class="vh-select">
                    <option value="practice" ${state.type === 'practice' ? 'selected' : ''}>Practice Session</option>
                    <option value="training" ${state.type === 'training' ? 'selected' : ''}>Training / Conditioning</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Session Title *</label>
                  <input type="text" id="wiz-title" class="vh-input" value="${esc(state.title)}" placeholder="e.g., Half-Court Defense &amp; Tune-Up">
                </div>
              </div>
            ` : (step === 2 ? `
              <div class="vh-cp-stack">
                <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px;">
                  <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Date *</label><input type="date" id="wiz-date" class="vh-input" min="${today}" value="${state.date}"></div>
                  <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Start *</label><input type="time" id="wiz-start" class="vh-input" value="${state.startTime}"></div>
                  <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">End *</label><input type="time" id="wiz-end" class="vh-input" value="${state.endTime}"></div>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Venue / Location *</label>
                  <input type="text" id="wiz-venue" class="vh-input" value="${esc(state.venue)}" placeholder="e.g., Apex Fieldhouse">
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Coach Notes (Optional)</label>
                  <textarea id="wiz-notes" class="vh-input" rows="2" style="height:auto; padding:10px;" placeholder="Bring jersey, water, and training shoes...">${esc(state.notes)}</textarea>
                </div>
              </div>
            ` : `
              <div style="padding:16px; background:#F8FAFC; border:1px solid #E2E8F0; font-size:12px; line-height:1.7;">
                <div style="font-size:10px; font-weight:800; color:#14532D; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:6px;">ADMIN APPROVAL REQUEST PREVIEW (WHAT • WHO • WHERE • WHEN)</div>
                <div><strong>WHAT IS THE TRAINING:</strong> ${esc(state.type.toUpperCase())} — ${esc(state.title)}</div>
                <div><strong>TEAM &amp; COACH:</strong> ${esc(selectedCat.name)} (${esc(state.divisionId)} Division) • ${esc(user.fullName)}</div>
                <div><strong>WHERE:</strong> ${esc(state.venue)}</div>
                <div><strong>WHEN:</strong> ${esc(window.VH.coachOps.formatManilaDateTime(state.date, state.startTime))} – ${esc(window.VH.utils.formatTime(state.endTime))}</div>
                ${state.notes ? `<div><strong>NOTES:</strong> ${esc(state.notes)}</div>` : ''}
                <div style="margin-top:10px; padding-top:10px; border-top:1px solid #E2E8F0; display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                  <div style="padding:8px; background:#F0FDF4; border:1px solid #BBF7D0;">
                    <div style="font-size:10px; font-weight:800; color:#15803D; text-transform:uppercase;">Athletes Joining (${breakdown.joiningAthletes.length})</div>
                    <div style="font-size:11px; color:#0F172A; margin-top:4px; max-height:90px; overflow-y:auto;">
                      ${breakdown.joiningAthletes.length === 0 ? 'None cleared' : breakdown.joiningAthletes.map(a => esc(a.name) + (a.jerseyNo ? ' (#' + esc(a.jerseyNo) + ')' : '')).join(', ')}
                    </div>
                  </div>
                  <div style="padding:8px; background:#FEF2F2; border:1px solid #FECACA;">
                    <div style="font-size:10px; font-weight:800; color:#B91C1C; text-transform:uppercase;">Not Joining — Clearance / Injury (${breakdown.excludedAthletes.length})</div>
                    <div style="font-size:11px; color:#7F1D1D; margin-top:4px; max-height:90px; overflow-y:auto;">
                      ${breakdown.excludedAthletes.length === 0 ? 'All athletes cleared' : breakdown.excludedAthletes.map(a => `${esc(a.name)}: ${esc(a.reason)}`).join('<br>')}
                    </div>
                  </div>
                </div>
                <p style="font-size:11px; color:#475569; margin:8px 0 0 0;">This request goes to Admin Mailbox first. Athletes receive the schedule only after approval by Admin &amp; Sports Director.</p>
              </div>
            `)}

            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding-top:16px; margin-top:18px; border-top:1px solid #E2E8F0;">
              <div>
                ${step > 1 ? `<button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="wiz-back">← Back</button>` : `<button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="wiz-cancel">Cancel</button>`}
              </div>
              <div style="display:flex; gap:8px;">
                ${step < 3 ? `
                  <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="wiz-next">Next Step →</button>
                ` : `
                  <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="wiz-save-draft">Save Draft</button>
                  ${!isAssistant ? `<button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="wiz-publish">Submit for Admin Approval →</button>` : ''}
                `}
              </div>
            </div>
          </div>
        `;

        document.getElementById('wiz-close').onclick = () => modal.remove();
        const cancelBtn = document.getElementById('wiz-cancel');
        if (cancelBtn) cancelBtn.onclick = () => modal.remove();
        const backBtn = document.getElementById('wiz-back');
        if (backBtn) backBtn.onclick = () => { step -= 1; renderWizard(); };

        const errEl = document.getElementById('wiz-err');
        const showErr = (m) => { errEl.textContent = m; errEl.classList.remove('hidden'); };

        const nextBtn = document.getElementById('wiz-next');
        if (nextBtn) {
          nextBtn.onclick = () => {
            if (step === 1) {
              const rawVal = document.getElementById('wiz-cat').value;
              const sq = assignedSquads.find(s => s.key === rawVal) || assignedSquads.find(s => s.categoryId === rawVal) || assignedSquads[0];
              state.squadKey = sq.key;
              state.categoryId = sq.categoryId;
              state.divisionId = sq.divisionId;
              state.type = document.getElementById('wiz-type').value;
              state.title = document.getElementById('wiz-title').value.trim();
              if (!state.title) return showErr('Please enter a session title.');
              step = 2;
              renderWizard();
            } else if (step === 2) {
              state.date = document.getElementById('wiz-date').value;
              state.startTime = document.getElementById('wiz-start').value;
              state.endTime = document.getElementById('wiz-end').value;
              state.venue = document.getElementById('wiz-venue').value.trim();
              state.notes = document.getElementById('wiz-notes').value.trim();
              if (!state.date || !state.startTime || !state.endTime || !state.venue) return showErr('Date, start/end times, and venue are required.');
              if (state.endTime <= state.startTime) return showErr('End time must be after start time.');
              if (state.date < today) return showErr('Schedule date cannot be in the past.');
              step = 3;
              renderWizard();
            }
          };
        }

        const draftBtn = document.getElementById('wiz-save-draft');
        if (draftBtn) {
          draftBtn.onclick = () => {
            const res = window.VH.coachOps.saveScheduleDraft(user.userId, state);
            if (!res.ok) return showErr(res.error);
            modal.remove();
            showCoachToast('Schedule saved as private draft.');
            this.switchModule('schedules');
          };
        }

        const pubBtn = document.getElementById('wiz-publish');
        if (pubBtn) {
          pubBtn.onclick = () => {
            const res = window.VH.coachOps.publishSchedule(user.userId, state);
            if (!res.ok) return showErr(res.error);
            modal.remove();
            showCoachToast(res.pendingApproval
              ? 'Schedule request sent to Admin Mailbox for approval.'
              : `Schedule published to ${res.deliveredCount} athlete(s)!`);
            this.switchModule('schedules');
          };
        }
      };

      renderWizard();
    },

    // =========================================================================
    // STEP-BY-STEP MODAL 2: MESSAGE ASSIGNED ATHLETES
    // =========================================================================
    openMessageWizard: function() {
      const user = window.VH.auth.getUser();
      const athletes = window.VH.coachOps.getAssignedAthletes(user.userId);
      const assignments = window.VH.rbac.getCoachAssignments(user.userId);
      const categories = window.VH.records.categories.list();

      if (assignments.length === 0) {
        showCoachToast('No assigned teams available for messaging.');
        return;
      }

      const existing = document.getElementById('vh-coach-step-modal');
      if (existing) existing.remove();

      let step = 1;
      const state = {
        target: 'team:' + assignments[0].categoryId,
        body: ''
      };

      const modal = document.createElement('div');
      modal.id = 'vh-coach-step-modal';
      modal.className = 'vh-anim-modal-backdrop';
      document.body.appendChild(modal);

      const renderMsgWizard = () => {
        const esc = window.VH.utils.escapeHTML;
        const targetLabel = state.target.startsWith('team:')
          ? ('Team Broadcast: ' + ((categories.find(c => c.id === state.target.slice(5)) || {}).name || state.target.slice(5)))
          : (() => {
              const a = athletes.find(x => x.id === state.target.slice(4));
              return a ? (a.firstName + ' ' + a.lastName + ' (#' + a.jerseyNo + ')') : 'Athlete';
            })();

        modal.innerHTML = `
          <div class="vh-anim-modal-card" style="max-width:540px;">
            <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid #E2E8F0;">
              <div>
                <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">COACH → ATHLETE PORTAL</span>
                <h3 style="font-size:1.15rem; font-weight:700; color:#0F172A; margin:6px 0 0 0;">Send Athlete Message</h3>
              </div>
              <button type="button" class="vh-cat-modal-close" id="mwiz-close" aria-label="Close modal">✕</button>
            </div>

            <div class="vh-cp-stepper">
              <div class="vh-cp-step-pill ${step === 1 ? 'is-active' : (step > 1 ? 'is-done' : '')}">1. Recipient</div>
              <div class="vh-cp-step-pill ${step === 2 ? 'is-active' : (step > 2 ? 'is-done' : '')}">2. Compose</div>
              <div class="vh-cp-step-pill ${step === 3 ? 'is-active' : ''}">3. Confirm &amp; Send</div>
            </div>

            <div id="mwiz-err" class="hidden" style="margin-bottom:12px; padding:10px 12px; background:#FEF2F2; border:1px solid #FECACA; color:#B91C1C; font-size:12px; font-weight:700;"></div>

            ${step === 1 ? `
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Select Assigned Team or Student-Athlete *</label>
                <select id="mwiz-target" class="vh-select">
                  ${assignments.map(a => {
                    const c = categories.find(cat => cat.id === a.categoryId);
                    const divTag = a.divisionId && a.divisionId !== 'All' ? ` (${a.divisionId})` : '';
                    const val = 'team:' + a.categoryId;
                    return `<option value="${val}" ${state.target === val ? 'selected' : ''}>Team Broadcast: ${esc((c ? c.name : a.categoryId) + divTag)}</option>`;
                  }).join('')}
                  ${athletes.map(a => {
                    const val = 'ath:' + a.id;
                    return `<option value="${val}" ${state.target === val ? 'selected' : ''}>1-to-1: ${esc(a.firstName + ' ' + a.lastName)} (#${a.jerseyNo})</option>`;
                  }).join('')}
                </select>
                <p class="text-[11px] text-vh-muted mt-2">Only athletes enrolled in your assigned teams are reachable. Threads are private between coach and athlete.</p>
              </div>
            ` : (step === 2 ? `
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Message to ${esc(targetLabel)} *</label>
                <textarea id="mwiz-body" class="vh-input" rows="4" style="height:auto; padding:10px;" placeholder="Write clear practice instructions or feedback...">${esc(state.body)}</textarea>
              </div>
            ` : `
              <div style="padding:16px; background:#F8FAFC; border:1px solid #E2E8F0; font-size:12px; line-height:1.6;">
                <div style="font-size:10px; font-weight:800; color:#14532D; text-transform:uppercase; margin-bottom:6px;">MESSAGE DELIVERY CONFIRMATION</div>
                <div><strong>Recipient:</strong> ${esc(targetLabel)}</div>
                <div style="margin-top:8px; padding:10px; background:#FFFFFF; border:1px solid #E2E8F0;">${esc(state.body)}</div>
              </div>
            `)}

            <div style="display:flex; justify-content:space-between; align-items:center; padding-top:16px; margin-top:18px; border-top:1px solid #E2E8F0;">
              ${step > 1 ? `<button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="mwiz-back">← Back</button>` : `<button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="mwiz-cancel">Cancel</button>`}
              ${step < 3 ? `<button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="mwiz-next">Next Step →</button>` : `<button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="mwiz-send">Send to Athlete Portal →</button>`}
            </div>
          </div>
        `;

        document.getElementById('mwiz-close').onclick = () => modal.remove();
        const cBtn = document.getElementById('mwiz-cancel');
        if (cBtn) cBtn.onclick = () => modal.remove();
        const bBtn = document.getElementById('mwiz-back');
        if (bBtn) bBtn.onclick = () => { step -= 1; renderMsgWizard(); };

        const errEl = document.getElementById('mwiz-err');
        const nextBtn = document.getElementById('mwiz-next');
        if (nextBtn) {
          nextBtn.onclick = () => {
            if (step === 1) {
              state.target = document.getElementById('mwiz-target').value;
              step = 2;
              renderMsgWizard();
            } else if (step === 2) {
              state.body = document.getElementById('mwiz-body').value.trim();
              if (!state.body) {
                errEl.textContent = 'Please enter a message before continuing.';
                errEl.classList.remove('hidden');
                return;
              }
              step = 3;
              renderMsgWizard();
            }
          };
        }

        const sendBtn = document.getElementById('mwiz-send');
        if (sendBtn) {
          sendBtn.onclick = () => {
            let res;
            if (state.target.startsWith('team:')) {
              res = window.VH.coachOps.broadcastToAssignedTeam(user.userId, state.target.slice(5), state.body);
            } else {
              res = window.VH.coachOps.sendCoachMessage('coach', user.userId, user.userId, state.target.slice(4), state.body);
            }
            if (!res.ok) {
              errEl.textContent = res.error;
              errEl.classList.remove('hidden');
              return;
            }
            modal.remove();
            showCoachToast('Message delivered to Athlete Portal.');
            this.switchModule('messages');
          };
        }
      };

      renderMsgWizard();
    },

    // =========================================================================
    // MODULE RENDERERS
    // =========================================================================
    renderSchedulesModule: function(mount) {
      const user = window.VH.auth.getUser();
      const categories = window.VH.records.categories.list();
      const schedules = window.VH.coachOps.getCoachSchedules(user.userId);
      const isAssistant = user.coachRank === 'assistant';
      const esc = window.VH.utils.escapeHTML;

      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; padding-bottom:14px; border-bottom:1px solid #E2E8F0;">
            <div>
              <h2 class="text-lg font-bold text-vh-dark">Schedules &amp; Approval Queue (${schedules.length})</h2>
              <p class="text-xs text-vh-muted">Schedules are routed to Admin Mailbox first and delivered to athletes once approved by Admin &amp; Sports Director.</p>
            </div>
            <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" onclick="window.VH.coachPortal.openScheduleWizard()">+ New Step-by-Step Schedule</button>
          </div>

          ${schedules.length === 0 ? `
            <div style="padding:28px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">
              No schedules posted yet. Click "+ New Step-by-Step Schedule" to draft or request Admin approval.
            </div>
          ` : `
            <div class="vh-cp-stack">
              ${schedules.map(s => {
                const cat = categories.find(c => c.id === s.categoryId);
                const stats = window.VH.coachOps.getScheduleDeliveryStats(user.userId, s.id);
                const isPending = s.status === 'pending_approval';
                const isDeclined = s.status === 'declined';
                const statusText = isPending
                  ? 'PENDING ADMIN APPROVAL'
                  : (isDeclined ? 'DECLINED BY ADMIN' : (s.status === 'published' && s.approvedByLabel ? 'APPROVED & PUBLISHED' : String(s.status || '').toUpperCase()));
                const badgeStyle = s.status === 'published'
                  ? 'background:#F0FDF4; color:#15803D; border:1px solid #BBF7D0;'
                  : (isPending
                    ? 'background:#FEF3C7; color:#92400E; border:1px solid #FCD34D;'
                    : (s.status === 'cancelled' || isDeclined
                      ? 'background:#FEF2F2; color:#B91C1C; border:1px solid #FECACA;'
                      : 'background:#F1F5F9; color:#475569; border:1px solid #CBD5E1;'));
                return `
                  <div class="vh-cp-row-card">
                    <div style="flex:1 1 260px; min-width:0;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span style="font-size:10px; font-weight:800; padding:2px 8px; ${badgeStyle} text-transform:uppercase;">${esc(statusText)} v${s.version || 1}</span>
                        <span class="text-xs font-bold text-[#14532D]">${esc(cat ? cat.name : s.categoryId)}${s.divisionId && s.divisionId !== 'All' ? ` (${esc(s.divisionId)})` : ''} • ${esc(s.type.toUpperCase())}</span>
                      </div>
                      <button type="button" class="text-sm font-bold text-vh-dark mt-1 text-left hover:underline" style="background:none; border:none; padding:0; cursor:pointer;" onclick="window.VH.coachPortal.openScheduleDetailsModal('${s.id}')">${esc(s.title)}</button>
                      <div class="text-xs text-vh-muted mt-0.5">${esc(window.VH.coachOps.formatManilaDateTime(s.date, s.startTime))} • ${esc(s.venue)}</div>
                      ${s.status === 'published' && s.approvedByLabel ? `
                        <div class="text-[11px] font-bold text-[#15803D] mt-1">✓ ${esc(s.approvedByLabel)}</div>
                      ` : ''}
                      ${isPending ? `
                        <div class="text-[11px] font-semibold text-[#92400E] mt-1">Waiting for Admin &amp; Sports Director approval in Admin Mailbox (not yet sent to athletes).</div>
                      ` : ''}
                      ${s.adminNote ? `
                        <div class="text-[11px] ${isDeclined ? 'text-[#B91C1C]' : 'text-vh-muted'} mt-1">Admin Note: ${esc(s.adminNote)}</div>
                      ` : ''}
                      ${stats && (s.status === 'published' || s.status === 'cancelled') ? `
                        <div class="text-[11px] font-semibold text-[#14532D] mt-1">
                          Deliveries: ${stats.sent} Sent • ${stats.failed} Failed • ${stats.read} Read (${stats.total} Athletes)
                        </div>
                      ` : ''}
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:6px 12px; min-height:36px;" onclick="window.VH.coachPortal.openScheduleDetailsModal('${s.id}')">Details</button>
                      ${(s.status === 'draft' || isDeclined) && !isAssistant ? `
                        <button type="button" class="vh-pill-btn text-xs" style="padding:6px 12px; min-height:36px; background:#14532D; border-color:#14532D;" onclick="window.VH.coachPortal.openPublishConfirmModal('${s.id}')">${isDeclined ? 'Resubmit →' : 'Request Approval →'}</button>
                      ` : ''}
                      ${s.status === 'published' ? `
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:6px 12px; min-height:36px;" onclick="window.VH.coachPortal.openEditScheduleModal('${s.id}')">Edit</button>
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:6px 12px; min-height:36px; color:#B91C1C; border-color:#FECACA;" onclick="window.VH.coachPortal.openCancelScheduleModal('${s.id}')">Cancel</button>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>
      `;
    },

    publishExisting: function(scheduleId) {
      const user = window.VH.auth.getUser();
      const res = window.VH.coachOps.publishSchedule(user.userId, scheduleId);
      if (!res.ok) { showCoachToast(res.error); return; }
      showCoachToast(res.pendingApproval
        ? 'Schedule approval request sent to Admin Mailbox.'
        : `Schedule published to ${res.deliveredCount} athlete(s).`);
      this.switchModule('schedules');
    },

    cancelExisting: function(scheduleId, reason) {
      const user = window.VH.auth.getUser();
      const res = window.VH.coachOps.cancelSchedule(user.userId, scheduleId, reason || 'Cancelled by coaching staff');
      if (!res.ok) { showCoachToast(res.error); return; }
      showCoachToast(`Schedule cancelled and ${res.deliveredCount} athlete(s) notified.`);
      this.switchModule('schedules');
    },

    openPublishConfirmModal: function(scheduleId) {
      const user = window.VH.auth.getUser();
      const sched = window.VH.coachOps.getCoachSchedules(user.userId).find(s => s.id === scheduleId);
      if (!sched) return;
      const categories = window.VH.records.categories.list();
      const cat = categories.find(c => c.id === sched.categoryId);
      const breakdown = (window.VH.coachOps && typeof window.VH.coachOps.buildScheduleRosterBreakdown === 'function')
        ? window.VH.coachOps.buildScheduleRosterBreakdown([sched.categoryId], sched.divisionId || 'All')
        : { joiningAthletes: [], excludedAthletes: [] };
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '540px',
        tag: 'SUBMIT FOR ADMIN APPROVAL',
        title: sched.title,
        subtitle: 'Admin & Sports Director must approve before athletes are notified.',
        bodyHtml: `
          <div class="vh-cp-kv-grid">
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHO</div><div class="font-bold text-vh-dark mt-0.5">${esc(cat ? cat.name : sched.categoryId)} (${esc(sched.divisionId || 'Varsity')})</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHAT</div><div class="font-bold text-vh-dark mt-0.5">${esc(sched.type.toUpperCase())}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHERE</div><div class="font-bold text-vh-dark mt-0.5">${esc(sched.venue)}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHEN</div><div class="font-bold text-vh-dark mt-0.5">${esc(window.VH.coachOps.formatManilaDateTime(sched.date, sched.startTime))}</div></div>
          </div>
          <div style="margin-top:12px; display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:11px;">
            <div style="padding:8px; background:#F0FDF4; border:1px solid #BBF7D0;">
              <strong style="color:#15803D;">Joining (${breakdown.joiningAthletes.length})</strong>
              <div style="margin-top:4px;">${breakdown.joiningAthletes.map(a => esc(a.name)).join(', ') || 'None cleared'}</div>
            </div>
            <div style="padding:8px; background:#FEF2F2; border:1px solid #FECACA;">
              <strong style="color:#B91C1C;">Not Joining (${breakdown.excludedAthletes.length})</strong>
              <div style="margin-top:4px;">${breakdown.excludedAthletes.map(a => `${esc(a.name)} (${esc(a.reason)})`).join('; ') || 'All cleared'}</div>
            </div>
          </div>
          ${sched.notes ? `<div class="mt-3 p-3 border border-vh-border bg-white text-xs text-vh-muted"><strong class="text-vh-dark">Coach Notes:</strong> ${esc(sched.notes)}</div>` : ''}
        `,
        footerHtml: `
          <button type="button" id="btn-pub-keep-draft" class="vh-pill-btn vh-pill-btn--outline text-xs">Keep as Draft</button>
          <button type="button" id="btn-confirm-pub-sched" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Send Approval Request to Admin →</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('btn-pub-keep-draft').onclick = closeModal;
          document.getElementById('btn-confirm-pub-sched').onclick = () => {
            closeModal();
            this.publishExisting(scheduleId);
          };
        }
      });
    },

    openCancelScheduleModal: function(scheduleId) {
      const user = window.VH.auth.getUser();
      const sched = window.VH.coachOps.getCoachSchedules(user.userId).find(s => s.id === scheduleId);
      if (!sched) return;
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '480px',
        tag: 'CANCEL SCHEDULE',
        title: `Cancel: ${sched.title}`,
        subtitle: 'Athletes remain notified of cancelled sessions with your stated reason.',
        bodyHtml: `
          <form id="form-cancel-sched" class="vh-cp-stack">
            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Cancellation Reason *</label>
              <input type="text" id="cancel-sched-reason" class="vh-input" value="Facility unavailable / Schedule adjustment" required>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="vh-cp-att-btn" data-preset-reason="Weather advisory / Safety">Weather Advisory</button>
              <button type="button" class="vh-cp-att-btn" data-preset-reason="Venue maintenance">Venue Maintenance</button>
              <button type="button" class="vh-cp-att-btn" data-preset-reason="Rescheduled to next training block">Rescheduled</button>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; padding-top:8px;">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="cancel-sched-dismiss">Keep Session</button>
              <button type="submit" class="vh-pill-btn text-xs" style="background:#B91C1C; border-color:#B91C1C;">Confirm Cancellation</button>
            </div>
          </form>
        `,
        onMount: (modal, closeModal) => {
          modal.querySelectorAll('[data-preset-reason]').forEach(btn => {
            btn.onclick = () => {
              const inp = document.getElementById('cancel-sched-reason');
              if (inp) inp.value = btn.getAttribute('data-preset-reason');
            };
          });
          document.getElementById('cancel-sched-dismiss').onclick = closeModal;
          document.getElementById('form-cancel-sched').onsubmit = (e) => {
            e.preventDefault();
            const reason = document.getElementById('cancel-sched-reason').value.trim();
            closeModal();
            this.cancelExisting(scheduleId, reason || 'Cancelled by coaching staff');
          };
        }
      });
    },

    openScheduleDetailsModal: function(scheduleId) {
      const user = window.VH.auth.getUser();
      const sched = window.VH.coachOps.getCoachSchedules(user.userId).find(s => s.id === scheduleId);
      if (!sched) return;
      const categories = window.VH.records.categories.list();
      const cat = categories.find(c => c.id === sched.categoryId);
      const stats = window.VH.coachOps.getScheduleDeliveryStats(user.userId, scheduleId);
      const esc = window.VH.utils.escapeHTML;
      const receipts = stats && Array.isArray(stats.deliveries) ? stats.deliveries : [];

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '580px',
        tag: `SCHEDULE v${sched.version || 1} • ${String(sched.status || '').toUpperCase().replace(/_/g, ' ')}`,
        title: sched.title,
        subtitle: `${cat ? cat.name : sched.categoryId} • ${window.VH.coachOps.formatManilaDateTime(sched.date, sched.startTime)}`,
        bodyHtml: `
          ${sched.approvedByLabel ? `<div class="mb-4 p-3 border ${sched.status === 'declined' ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]' : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'} text-xs font-bold">${esc(sched.approvedByLabel)}${sched.adminNote ? ' — ' + esc(sched.adminNote) : ''}</div>` : ''}
          <div class="vh-cp-kv-grid mb-4">
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHO</div><div class="font-bold text-vh-dark mt-0.5">${esc(cat ? cat.name : sched.categoryId)} • ${esc(sched.authorName || user.fullName)}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHAT</div><div class="font-bold text-vh-dark mt-0.5">${esc(sched.type.toUpperCase())}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHERE</div><div class="font-bold text-vh-dark mt-0.5">${esc(sched.venue)}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">WHEN</div><div class="font-bold text-vh-dark mt-0.5">${esc(window.VH.coachOps.formatManilaDateTime(sched.date, sched.startTime))} – ${esc(window.VH.utils.formatTime(sched.endTime))}</div></div>
          </div>
          ${sched.cancelReason ? `<div class="mb-4 p-3 border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#B91C1C]"><strong>Cancellation Reason:</strong> ${esc(sched.cancelReason)}</div>` : ''}
          ${sched.notes ? `<div class="mb-4 p-3 border border-vh-border bg-white text-xs text-vh-muted"><strong class="text-vh-dark">Session Notes:</strong> ${esc(sched.notes)}</div>` : ''}
          <div>
            <div class="flex justify-between items-center mb-2">
              <span class="text-xs font-bold uppercase text-vh-dark">Delivery &amp; Read Receipts (${receipts.length})</span>
              ${stats ? `<span class="text-[11px] font-bold text-[#14532D]">${stats.sent} Sent • ${stats.read} Read • ${stats.failed} Failed</span>` : ''}
            </div>
            ${receipts.length === 0 ? `
              <div class="p-4 text-center text-xs text-vh-muted bg-[#F8FAFC] border border-dashed border-vh-border">${sched.status === 'pending_approval' ? 'Pending Admin & Sports Director approval before athlete delivery.' : 'No athlete deliveries queued yet (draft session).'}</div>
            ` : `
              <div class="space-y-1.5" style="max-height:200px; overflow-y:auto;">
                ${receipts.map(d => `
                  <div class="flex justify-between items-center p-2.5 border border-vh-border bg-white text-xs">
                    <span class="font-bold text-vh-dark">${esc(d.athleteName)}</span>
                    <span class="vh-pill-tag" style="font-size:10px; ${d.inAppState === 'read' ? 'background:#F0FDF4; color:#15803D;' : ''}">${d.inAppState === 'read' ? 'READ' : 'DELIVERED'}</span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        `,
        footerHtml: `
          ${stats && stats.failed > 0 ? `<button type="button" id="btn-sched-resend" class="vh-pill-btn vh-pill-btn--outline text-xs">Resend Failed (${stats.failed})</button>` : ''}
          ${sched.status === 'published' ? `<button type="button" id="btn-sched-edit-from-det" class="vh-pill-btn vh-pill-btn--outline text-xs">Edit Session</button>` : ''}
          <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="btn-sched-det-close">Close</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('btn-sched-det-close').onclick = closeModal;
          const editBtn = document.getElementById('btn-sched-edit-from-det');
          if (editBtn) editBtn.onclick = () => { closeModal(); this.openEditScheduleModal(scheduleId); };
          const resendBtn = document.getElementById('btn-sched-resend');
          if (resendBtn) resendBtn.onclick = () => {
            const count = window.VH.coachOps.resendFailedDeliveries(user.userId, scheduleId);
            closeModal();
            showCoachToast(`Resent ${count} delivery notification(s).`);
            this.switchModule('schedules');
          };
        }
      });
    },

    openEditScheduleModal: function(scheduleId) {
      const user = window.VH.auth.getUser();
      const sched = window.VH.coachOps.getCoachSchedules(user.userId).find(s => s.id === scheduleId);
      if (!sched) return;
      const esc = window.VH.utils.escapeHTML;
      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '480px',
        tag: 'EDIT PUBLISHED SCHEDULE',
        title: sched.title,
        subtitle: 'Saving updates increments the schedule version and re-notifies enrolled athletes.',
        bodyHtml: `
          <form id="form-edit-sched" class="vh-cp-stack">
            <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Title</label><input name="title" class="vh-input" value="${esc(sched.title)}" required></div>
            <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Venue</label><input name="venue" class="vh-input" value="${esc(sched.venue)}" required></div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
              <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Date</label><input type="date" name="date" class="vh-input" value="${sched.date}" required></div>
              <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Start</label><input type="time" name="startTime" class="vh-input" value="${sched.startTime}" required></div>
              <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">End</label><input type="time" name="endTime" class="vh-input" value="${sched.endTime}" required></div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; padding-top:8px;">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="edit-sched-cancel">Cancel</button>
              <button type="submit" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Save &amp; Re-notify</button>
            </div>
          </form>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('edit-sched-cancel').onclick = closeModal;
          document.getElementById('form-edit-sched').onsubmit = (e) => {
            e.preventDefault();
            const f = e.target;
            const res = window.VH.coachOps.editPublishedSchedule(user.userId, scheduleId, {
              title: f.title.value, venue: f.venue.value, date: f.date.value, startTime: f.startTime.value, endTime: f.endTime.value
            });
            closeModal();
            showCoachToast(res.ok ? `Updated (v${res.schedule.version}) and notified ${res.deliveredCount} athlete(s).` : res.error);
            this.switchModule('schedules');
          };
        }
      });
    },

    _classifyPlayClearance: function(r) {
      const ath = r && r.athlete ? r.athlete : {};
      const clr = (window.VH.services && window.VH.services.clearance)
        ? window.VH.services.clearance.getClearance(ath)
        : { isCleared: Boolean(r && r.clearanceOnFile), status: ath.clearanceState || 'Unverified', reasons: [] };
      const avail = String((r && r.availabilityStatus) || '');
      const medicallyCleared = Boolean(clr && clr.isCleared);
      const isRestricted = medicallyCleared && avail === 'Cleared with restrictions';
      const isClearedToPlay = medicallyCleared && avail !== 'Injured' && avail !== 'Recovering';
      const label = isClearedToPlay
        ? (isRestricted ? 'Cleared w/ Restrictions' : 'Cleared to Play')
        : (avail === 'Injured' || avail === 'Recovering' ? avail : 'Not Cleared');
      return {
        isClearedToPlay: isClearedToPlay,
        isRestricted: isRestricted,
        medicallyCleared: medicallyCleared,
        clearanceResult: clr,
        label: label
      };
    },

    _renderMyAthletesRows: function() {
      const user = window.VH.auth.getUser();
      const rows = window.VH.coachOps ? window.VH.coachOps.getTeamAvailabilityBoard(user.userId) : [];
      const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
      const esc = window.VH.utils ? window.VH.utils.escapeHTML : (s => String(s || ''));
      const q = String(myAthletesState.query || '').trim().toLowerCase();

      const enriched = rows.map(r => Object.assign({}, r, { _play: this._classifyPlayClearance(r) }));
      const filtered = enriched.filter(r => {
        if (myAthletesState.filter === 'cleared' && !r._play.isClearedToPlay) return false;
        if (myAthletesState.filter === 'not-cleared' && r._play.isClearedToPlay) return false;
        if (q) {
          const ath = r.athlete || {};
          const cat = categories.find(c => c.id === ath.categoryId);
          const hay = [
            ath.firstName, ath.lastName, '#' + ath.jerseyNo, ath.jerseyNo,
            ath.position, ath.studentId, ath.division, cat ? cat.name : '',
            r._play.label, r.availabilityStatus
          ].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (enriched.length === 0) {
        return `<div style="padding:28px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">No athletes are currently enrolled in your assigned team roster.</div>`;
      }
      if (filtered.length === 0) {
        return `<div style="padding:24px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">No athletes match your current search or clearance filter.</div>`;
      }

      return `
        <div class="overflow-x-auto border border-vh-border">
          <table class="w-full text-left border-collapse text-xs" id="cp-my-athletes-table">
            <thead>
              <tr class="bg-[#F8FAFC] border-b border-vh-border uppercase text-vh-muted">
                <th class="py-3 px-3">Student-Athlete</th>
                <th class="py-3 px-3">Sport &amp; Division</th>
                <th class="py-3 px-3">Play Eligibility</th>
                <th class="py-3 px-3">Medical Clearance</th>
                <th class="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-vh-border-subtle">
              ${filtered.map(r => {
                const ath = r.athlete;
                const cat = categories.find(c => c.id === ath.categoryId);
                const fullName = ((ath.firstName || '') + ' ' + (ath.lastName || '')).trim();
                const initials = fullName.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'VH';
                const play = r._play;
                const badgeStyle = play.isClearedToPlay
                  ? (play.isRestricted ? 'background:#FEF3C7; color:#92400E; border:1px solid #FCD34D;' : 'background:#DCFCE7; color:#15803D; border:1px solid #86EFAC;')
                  : 'background:#FEE2E2; color:#B91C1C; border:1px solid #FECACA;';
                const expiryText = r.clearanceExpiresOn
                  ? `Valid thru ${esc(r.clearanceExpiresOn)}`
                  : 'No expiry recorded';
                const reasonHint = !play.isClearedToPlay && play.clearanceResult && Array.isArray(play.clearanceResult.reasons) && play.clearanceResult.reasons.length > 0
                  ? play.clearanceResult.reasons[0]
                  : '';

                return `
                  <tr data-athlete-id="${esc(ath.id)}" data-cleared-to-play="${play.isClearedToPlay ? 'true' : 'false'}">
                    <td class="py-3 px-3">
                      <div style="display:flex; align-items:center; gap:10px;">
                        ${ath.photo ? `
                          <img src="${esc(ath.photo)}" alt="${esc(fullName)}" style="width:36px; height:36px; border-radius:9999px; object-fit:cover; border:1px solid #E2E8F0; flex-shrink:0;">
                        ` : `
                          <div style="width:36px; height:36px; border-radius:9999px; background:#14532D; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; flex-shrink:0;">${esc(initials)}</div>
                        `}
                        <div>
                          <button type="button" class="font-bold text-vh-dark hover:underline text-left" style="background:none; border:none; padding:0; cursor:pointer;" onclick="window.VH.coachPortal.openAthleteDetailModal('${esc(ath.id)}')">
                            ${esc(fullName)} ${ath.jerseyNo ? `(#${esc(ath.jerseyNo)})` : ''}
                          </button>
                          <div class="text-[11px] text-vh-muted">${esc(ath.position || 'Varsity')}${ath.yearLevel ? ' • ' + esc(ath.yearLevel) : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td class="py-3 px-3">
                      <div class="font-semibold text-vh-dark">${esc(cat ? cat.name : (ath.categoryId || 'Varsity'))}</div>
                      <div class="text-[11px] text-vh-muted">${esc(ath.division || ath.gender || "Men's")}</div>
                    </td>
                    <td class="py-3 px-3">
                      <span class="vh-pill-tag" style="font-size:10px; padding:3px 9px; ${badgeStyle}">
                        ${play.isClearedToPlay ? '✓ ' : '✕ '}${esc(play.label)}
                      </span>
                      ${r.injuryArea ? `<div class="text-[11px] text-[#B91C1C] mt-1">${esc(r.injuryArea)}${r.expectedReturn ? ' (Return ' + esc(r.expectedReturn) + ')' : ''}</div>` : ''}
                    </td>
                    <td class="py-3 px-3">
                      <div class="font-bold ${play.medicallyCleared ? 'text-[#15803D]' : 'text-[#B91C1C]'}">
                        ${play.medicallyCleared ? 'Cleared on File' : esc(ath.clearanceState || 'Not Cleared')}
                      </div>
                      <div class="text-[11px] text-vh-muted">${play.medicallyCleared ? expiryText : esc(reasonHint || 'Pending compliance clearance')}</div>
                      ${r.renewSoon ? '<div class="text-[10px] text-[#B45309] font-bold">Expires within 14 days</div>' : ''}
                    </td>
                    <td class="py-3 px-3 text-right">
                      <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 10px; min-height:34px;" onclick="window.VH.coachPortal.openAthleteDetailModal('${esc(ath.id)}')">Dossier</button>
                        <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 10px; min-height:34px;" onclick="window.VH.coachPortal.openStatusModal('${esc(ath.id)}')">Update</button>
                        <button type="button" id="btn-cp-report-ath-${esc(ath.id)}" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 10px; min-height:34px; color:#B91C1C; border-color:#FECACA;" onclick="window.VH.coachPortal.openAthleteReportModal('${esc(ath.id)}')">Report</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    },

    setMyAthletesFilter: function(filterKey) {
      myAthletesState.filter = filterKey || 'all';
      const mount = document.getElementById('coach-main-mount');
      if (mount && currentModule === 'my-athletes') {
        this.renderMyAthletesModule(mount);
      }
    },

    setMyAthletesQuery: function(q) {
      myAthletesState.query = String(q || '');
      const wrap = document.getElementById('cp-my-athletes-table-wrap');
      if (wrap) {
        wrap.innerHTML = this._renderMyAthletesRows();
      }
    },

    renderMyAthletesModule: function(mount) {
      const user = window.VH.auth.getUser();
      const rows = window.VH.coachOps ? window.VH.coachOps.getTeamAvailabilityBoard(user.userId) : [];
      const esc = window.VH.utils ? window.VH.utils.escapeHTML : (s => String(s || ''));
      const clearedCount = rows.filter(r => this._classifyPlayClearance(r).isClearedToPlay).length;
      const notClearedCount = rows.length - clearedCount;

      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-6" id="coach-my-athletes-section">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid #E2E8F0;">
            <div>
              <h2 class="text-lg font-bold text-vh-dark">My Team Athletes &amp; Play Eligibility</h2>
              <p class="text-xs text-vh-muted">Complete roster in your assigned division showing cleared-to-play status and immediate athlete reporting.</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <span class="vh-pill-tag">${rows.length} TOTAL</span>
              <span class="vh-pill-tag" style="background:#DCFCE7; color:#15803D;">${clearedCount} CLEARED TO PLAY</span>
              ${notClearedCount > 0 ? `<span class="vh-pill-tag" style="background:#FEE2E2; color:#B91C1C;">${notClearedCount} NOT CLEARED</span>` : ''}
              <button type="button" id="btn-cp-open-athlete-report" class="vh-pill-btn text-xs" style="min-height:34px; padding:6px 12px; background:#B91C1C; border-color:#B91C1C;" onclick="window.VH.coachPortal.openAthleteReportModal('')">+ Report Injury / Violation</button>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;" role="tablist" aria-label="Filter athletes by play clearance">
              <button type="button" id="cp-filter-all" class="vh-pill-btn text-xs ${myAthletesState.filter === 'all' ? '' : 'vh-pill-btn--outline'}" style="${myAthletesState.filter === 'all' ? 'background:#14532D; border-color:#14532D;' : ''} min-height:34px; padding:6px 12px;" onclick="window.VH.coachPortal.setMyAthletesFilter('all')">All Athletes (${rows.length})</button>
              <button type="button" id="cp-filter-cleared" class="vh-pill-btn text-xs ${myAthletesState.filter === 'cleared' ? '' : 'vh-pill-btn--outline'}" style="${myAthletesState.filter === 'cleared' ? 'background:#14532D; border-color:#14532D;' : ''} min-height:34px; padding:6px 12px;" onclick="window.VH.coachPortal.setMyAthletesFilter('cleared')">Cleared to Play (${clearedCount})</button>
              <button type="button" id="cp-filter-not-cleared" class="vh-pill-btn text-xs ${myAthletesState.filter === 'not-cleared' ? '' : 'vh-pill-btn--outline'}" style="${myAthletesState.filter === 'not-cleared' ? 'background:#B91C1C; border-color:#B91C1C;' : ''} min-height:34px; padding:6px 12px;" onclick="window.VH.coachPortal.setMyAthletesFilter('not-cleared')">Not Cleared (${notClearedCount})</button>
            </div>
            <div style="min-width:220px; flex:1 1 240px; max-width:320px;">
              <input type="search" id="cp-my-athletes-search" class="vh-input text-xs" placeholder="Search name, jersey #, position..." value="${esc(myAthletesState.query)}" oninput="window.VH.coachPortal.setMyAthletesQuery(this.value)">
            </div>
          </div>

          <div id="cp-my-athletes-table-wrap">
            ${this._renderMyAthletesRows()}
          </div>
        </section>
      `;
    },

    openAthleteReportModal: function(preselectedAthleteId) {
      const user = window.VH.auth.getUser();
      const athletes = window.VH.coachOps ? window.VH.coachOps.getAssignedAthletes(user.userId) : [];
      const esc = window.VH.utils.escapeHTML;

      if (athletes.length === 0) {
        showCoachToast('No assigned athletes available to report.');
        return;
      }

      const selectedId = preselectedAthleteId && athletes.some(a => a.id === preselectedAthleteId)
        ? preselectedAthleteId
        : athletes[0].id;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '540px',
        tag: 'ATHLETE INCIDENT / INJURY REPORTING',
        title: 'Report Student-Athlete to Admin',
        subtitle: 'Immediately report injuries or rule violations and request Admin & Sports Director approval for temporary uncleared hold or suspension.',
        bodyHtml: `
          <form id="form-cp-athlete-report" class="vh-cp-stack">
            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Student-Athlete *</label>
              <select name="athleteId" id="crep-athlete-id" class="vh-select">
                ${athletes.map(a => `<option value="${esc(a.id)}" ${a.id === selectedId ? 'selected' : ''}>${esc(a.firstName + ' ' + a.lastName)} ${a.jerseyNo ? '(#' + esc(a.jerseyNo) + ')' : ''}</option>`).join('')}
              </select>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Report Type *</label>
                <select name="reportType" id="crep-report-type" class="vh-select">
                  <option value="injury">Injury Report</option>
                  <option value="rule_violation">Rule Violation / Misconduct</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Requested Admin Action *</label>
                <select name="requestedAction" id="crep-req-action" class="vh-select">
                  <option value="injured_reserve">Injury Hold (Temp Uncleared to Play)</option>
                  <option value="temp_uncleared">Temporarily Uncleared to Play</option>
                  <option value="suspension">Student Suspension</option>
                </select>
              </div>
            </div>

            <div id="crep-injury-fields" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Injury Area</label>
                <input type="text" name="injuryArea" class="vh-input" placeholder="e.g., Right Ankle Sprain">
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Expected Return</label>
                <input type="date" name="expectedReturn" class="vh-input">
              </div>
            </div>

            <div id="crep-suspension-fields" style="display:none; grid-template-columns:1fr 1fr; gap:10px; padding:10px; background:#FEF2F2; border:1px solid #FECACA;">
              <div>
                <label class="block text-xs font-bold uppercase text-[#B91C1C] mb-1">Suspension Duration (Days) *</label>
                <input type="number" name="suspensionDays" id="crep-suspension-days" class="vh-input" min="1" max="365" value="7">
              </div>
              <div>
                <div class="text-[10px] font-bold uppercase text-[#B91C1C] mb-1">Auto-Clearance Date Stamp</div>
                <div id="crep-suspension-preview" class="text-xs font-bold text-vh-dark" style="padding:8px 10px; background:#FFFFFF; border:1px solid #FECACA;"></div>
                <div class="text-[10px] text-vh-muted mt-1">Athlete automatically clears to play on this date (no clearance request required).</div>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Report Details &amp; Justification *</label>
              <textarea name="reason" id="crep-reason" class="vh-input" rows="3" style="height:auto; padding:10px;" placeholder="Describe the injury circumstance or rule violation details for Admin &amp; Sports Director review..." required></textarea>
            </div>

            <div id="crep-err" class="hidden p-2.5 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold"></div>
            <div style="display:flex; justify-content:flex-end; gap:8px; padding-top:8px;">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="crep-cancel">Cancel</button>
              <button type="submit" id="crep-submit" class="vh-pill-btn text-xs" style="background:#B91C1C; border-color:#B91C1C;">Submit Report to Admin Mailbox →</button>
            </div>
          </form>
        `,
        onMount: (modal, closeModal) => {
          const typeSel = document.getElementById('crep-report-type');
          const actSel = document.getElementById('crep-req-action');
          const injFields = document.getElementById('crep-injury-fields');
          const suspFields = document.getElementById('crep-suspension-fields');
          const suspDaysInput = document.getElementById('crep-suspension-days');
          const suspPreview = document.getElementById('crep-suspension-preview');
          const updateSuspPreview = () => {
            if (!suspPreview || !suspDaysInput) return;
            const days = Math.max(1, parseInt(suspDaysInput.value, 10) || 7);
            const todayStr = new Date().toISOString().split('T')[0];
            const endStr = (window.VH.coachOps && typeof window.VH.coachOps.addDaysIso === 'function')
              ? window.VH.coachOps.addDaysIso(todayStr, days)
              : todayStr;
            suspPreview.textContent = `Cleared on ${endStr} (${days} day${days === 1 ? '' : 's'})`;
          };
          const syncActionUi = () => {
            const isSusp = actSel.value === 'suspension';
            if (suspFields) suspFields.style.display = isSusp ? 'grid' : 'none';
            if (isSusp) updateSuspPreview();
          };
          const syncTypeUi = () => {
            const isInj = typeSel.value === 'injury';
            injFields.style.display = isInj ? 'grid' : 'none';
            if (isInj) {
              actSel.value = 'injured_reserve';
            } else if (actSel.value === 'injured_reserve') {
              actSel.value = 'temp_uncleared';
            }
            syncActionUi();
          };
          typeSel.addEventListener('change', syncTypeUi);
          actSel.addEventListener('change', syncActionUi);
          if (suspDaysInput) suspDaysInput.addEventListener('input', updateSuspPreview);
          syncTypeUi();

          document.getElementById('crep-cancel').onclick = closeModal;
          document.getElementById('form-cp-athlete-report').onsubmit = (e) => {
            e.preventDefault();
            const f = e.target;
            const res = window.VH.coachOps.submitAthleteReport(user.userId, {
              athleteId: f.athleteId.value,
              reportType: f.reportType.value,
              requestedAction: f.requestedAction.value,
              injuryArea: f.injuryArea.value,
              expectedReturn: f.expectedReturn.value,
              suspensionDays: f.suspensionDays ? f.suspensionDays.value : 0,
              reason: f.reason.value
            });
            if (!res.ok) {
              const errEl = document.getElementById('crep-err');
              errEl.textContent = res.error || 'Could not submit report.';
              errEl.classList.remove('hidden');
              return;
            }
            closeModal();
            showCoachToast(res.immediateApplied
              ? 'Injury recorded immediately & approval request sent to Admin Mailbox.'
              : 'Violation report sent to Admin Mailbox for approval.');
            this.switchModule(currentModule === 'my-athletes' ? 'my-athletes' : 'reports');
          };
        }
      });
    },

    renderReportsModule: function(mount) {
      const user = window.VH.auth.getUser();
      const esc = window.VH.utils.escapeHTML;
      const list = (window.VH.coachOps && typeof window.VH.coachOps.getCoachReportsForCoach === 'function')
        ? window.VH.coachOps.getCoachReportsForCoach(user.userId)
        : [];
      list.forEach(r => {
        if (r.unreadByCoach && window.VH.coachOps.markCoachReportRead) {
          window.VH.coachOps.markCoachReportRead(r.id);
        }
      });

      const pendingCount = list.filter(r => r.status === 'pending').length;
      const approvedCount = list.filter(r => r.status === 'approved').length;

      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-6" id="coach-reports-section">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:18px; padding-bottom:14px; border-bottom:1px solid #E2E8F0;">
            <div>
              <h2 class="text-lg font-bold text-vh-dark">Reporting &amp; Admin Approvals (${list.length})</h2>
              <p class="text-xs text-vh-muted">Track Admin &amp; Sports Director approvals for training schedules and athlete injury or rule-violation reports.</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <span class="vh-pill-tag" style="background:#FEF3C7; color:#92400E;">${pendingCount} PENDING</span>
              <span class="vh-pill-tag" style="background:#DCFCE7; color:#15803D;">${approvedCount} APPROVED</span>
              <button type="button" id="btn-cp-new-sched-req" class="vh-pill-btn vh-pill-btn--outline text-xs" style="min-height:36px; padding:6px 12px;" onclick="window.VH.coachPortal.openScheduleWizard()">+ Schedule Request</button>
              <button type="button" id="btn-cp-new-ath-req" class="vh-pill-btn text-xs" style="min-height:36px; padding:6px 12px; background:#B91C1C; border-color:#B91C1C;" onclick="window.VH.coachPortal.openAthleteReportModal('')">+ Report Athlete</button>
            </div>
          </div>

          ${list.length === 0 ? `
            <div style="padding:28px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">
              No approval requests or incident reports submitted yet.
            </div>
          ` : `
            <div class="vh-cp-stack">
              ${list.map(rec => {
                const isSched = rec.kind === 'schedule_approval';
                const ts = rec.trainingSummary || {};
                const statusChip = rec.status === 'approved'
                  ? 'background:#DCFCE7; color:#15803D; border:1px solid #86EFAC;'
                  : (rec.status === 'declined'
                    ? 'background:#FEE2E2; color:#B91C1C; border:1px solid #FECACA;'
                    : 'background:#FEF3C7; color:#92400E; border:1px solid #FCD34D;');
                const statusLabel = rec.status === 'approved'
                  ? (rec.approvedByLabel || 'APPROVED BY ADMIN AND SPORTS DIRECTOR')
                  : (rec.status === 'declined' ? 'DECLINED BY ADMIN' : 'PENDING ADMIN APPROVAL');
                return `
                  <div class="vh-cp-row-card" style="flex-direction:column; align-items:stretch; gap:8px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span class="vh-pill-tag" style="font-size:10px;">${isSched ? 'SCHEDULE APPROVAL' : (rec.reportType === 'injury' ? 'INJURY REPORT' : 'RULE VIOLATION')}</span>
                        <span style="font-size:10px; font-weight:800; padding:2px 8px; ${statusChip}">${esc(statusLabel)}</span>
                      </div>
                      <span class="text-[11px] text-vh-muted">${window.VH.utils.formatDate(rec.createdAt, 'short')}</span>
                    </div>
                    ${isSched ? `
                      <div>
                        <div class="text-sm font-bold text-vh-dark">${esc(ts.title || 'Training Session')} • ${esc(rec.categoryName)} (${esc(rec.divisionId)})</div>
                        <div class="text-xs text-vh-muted mt-0.5">${esc(ts.manilaWhen || '')} • ${esc(ts.venue || '')}</div>
                        <div class="text-[11px] mt-1">
                          <span class="font-bold text-[#15803D]">Joining: ${(rec.joiningAthletes || []).length}</span> •
                          <span class="font-bold text-[#B91C1C]">Not Joining (Clearance/Injury): ${(rec.excludedAthletes || []).length}</span>
                        </div>
                      </div>
                    ` : `
                      <div>
                        <div class="text-sm font-bold text-vh-dark">${esc(rec.athleteName)} ${rec.jerseyNo ? '(#' + esc(rec.jerseyNo) + ')' : ''} — ${esc(rec.requestedStatusLabel)}</div>
                        <div class="text-xs text-vh-muted mt-0.5">${esc(rec.reason)}</div>
                      </div>
                    `}
                    ${rec.adminResponse ? `
                      <div style="padding:8px 10px; background:#F8FAFC; border:1px solid #E2E8F0; font-size:11px;">
                        <strong class="${rec.status === 'approved' ? 'text-[#15803D]' : 'text-[#B91C1C]'}">${esc(rec.approvedByLabel || 'Admin Decision')}:</strong> ${esc(rec.adminResponse)}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>
      `;
    },

    renderStatusBoardModule: function(mount) {
      const user = window.VH.auth.getUser();
      const rows = window.VH.coachOps.getTeamAvailabilityBoard(user.userId);
      const esc = window.VH.utils.escapeHTML;

      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
            <div>
              <h2 class="text-lg font-bold text-vh-dark">Team Availability &amp; Health Board</h2>
              <p class="text-xs text-vh-muted">Scoped strictly to your assigned teams. Click an athlete or action to open activity modals.</p>
            </div>
            <span class="vh-pill-tag">${rows.length} ASSIGNED ATHLETES</span>
          </div>

          ${rows.length === 0 ? `
            <div style="padding:28px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">No athletes found in your assigned teams.</div>
          ` : `
            <div class="overflow-x-auto border border-vh-border">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-[#F8FAFC] border-b border-vh-border uppercase text-vh-muted">
                    <th class="py-3 px-3">Athlete</th>
                    <th class="py-3 px-3">Availability</th>
                    <th class="py-3 px-3">Clearance</th>
                    <th class="py-3 px-3">Attendance (P / A / E)</th>
                    <th class="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-vh-border-subtle">
                  ${rows.map(r => `
                    <tr>
                      <td class="py-3 px-3">
                        <button type="button" class="font-bold text-vh-dark hover:underline text-left" style="background:none; border:none; padding:0; cursor:pointer;" onclick="window.VH.coachPortal.openAthleteDetailModal('${r.athlete.id}')">${esc(r.athlete.firstName + ' ' + r.athlete.lastName)} (#${r.athlete.jerseyNo})</button>
                        <div class="text-[11px] text-vh-muted">${esc(r.athlete.position || 'Varsity')}</div>
                      </td>
                      <td class="py-3 px-3">
                        <span class="font-bold text-[#14532D]">${esc(r.availabilityStatus)}</span>
                        ${r.injuryArea ? `<div class="text-[11px] text-[#B91C1C]">${esc(r.injuryArea)} (${esc(r.expectedReturn || 'TBA')})</div>` : ''}
                      </td>
                      <td class="py-3 px-3">
                        <span class="${r.clearanceOnFile ? 'text-[#15803D]' : 'text-[#B91C1C]'} font-bold">${r.clearanceOnFile ? 'On File' : 'Missing'}</span>
                        ${r.renewSoon ? '<div class="text-[10px] text-[#B45309] font-bold">Expires within 14d</div>' : ''}
                      </td>
                      <td class="py-3 px-3">
                        <div>${r.attendance.present} / ${r.attendance.absent} / ${r.attendance.excused}</div>
                        <div style="display:flex; gap:4px; margin-top:4px;">
                          <button type="button" class="vh-cp-att-btn" onclick="window.VH.coachPortal.openAttendanceModal('${r.athlete.id}','present')">+P</button>
                          <button type="button" class="vh-cp-att-btn" onclick="window.VH.coachPortal.openAttendanceModal('${r.athlete.id}','absent')">+A</button>
                          <button type="button" class="vh-cp-att-btn" onclick="window.VH.coachPortal.openAttendanceModal('${r.athlete.id}','excused')">+E</button>
                        </div>
                      </td>
                      <td class="py-3 px-3 text-right">
                        <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 10px; min-height:34px;" onclick="window.VH.coachPortal.openAthleteDetailModal('${r.athlete.id}')">History</button>
                          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="padding:5px 10px; min-height:34px;" onclick="window.VH.coachPortal.openStatusModal('${r.athlete.id}')">Update</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </section>
      `;
    },

    markAttendance: function(athleteId, type) {
      const user = window.VH.auth.getUser();
      window.VH.coachOps.recordAttendance(user.userId, athleteId, type);
      this.switchModule('status-board');
    },

    openAttendanceModal: function(athleteId, presetType) {
      const user = window.VH.auth.getUser();
      const boardRow = window.VH.coachOps.getTeamAvailabilityBoard(user.userId).find(r => r.athlete.id === athleteId);
      if (!boardRow) return;
      const esc = window.VH.utils.escapeHTML;
      const labelMap = { present: 'Present (+P)', absent: 'Absent (+A)', excused: 'Excused (+E)' };

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '440px',
        tag: 'ATTENDANCE LOGGING',
        title: `${boardRow.athlete.firstName} ${boardRow.athlete.lastName} (#${boardRow.athlete.jerseyNo})`,
        subtitle: 'Confirm session attendance entry for this assigned athlete.',
        bodyHtml: `
          <div class="vh-cp-kv-grid mb-4">
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Present</div><div class="font-bold text-[#15803D] text-base">${boardRow.attendance.present}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Absent / Excused</div><div class="font-bold text-vh-dark text-base">${boardRow.attendance.absent} / ${boardRow.attendance.excused}</div></div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Mark Attendance As</label>
            <select id="att-modal-type" class="vh-select">
              <option value="present" ${presetType === 'present' ? 'selected' : ''}>${labelMap.present}</option>
              <option value="absent" ${presetType === 'absent' ? 'selected' : ''}>${labelMap.absent}</option>
              <option value="excused" ${presetType === 'excused' ? 'selected' : ''}>${labelMap.excused}</option>
            </select>
          </div>
        `,
        footerHtml: `
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="att-modal-cancel">Cancel</button>
          <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="att-modal-save">Record Attendance</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('att-modal-cancel').onclick = closeModal;
          document.getElementById('att-modal-save').onclick = () => {
            const type = document.getElementById('att-modal-type').value;
            closeModal();
            this.markAttendance(athleteId, type);
            showCoachToast(`Recorded ${type} attendance for ${esc(boardRow.athlete.firstName)}.`);
          };
        }
      });
    },

    openAthleteDetailModal: function(athleteId) {
      const user = window.VH.auth.getUser();
      const boardRow = window.VH.coachOps.getTeamAvailabilityBoard(user.userId).find(r => r.athlete.id === athleteId);
      if (!boardRow) return;
      const history = window.VH.coachOps.getAvailabilityHistory(user.userId, athleteId);
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '580px',
        tag: `ATHLETE DOSSIER • #${boardRow.athlete.jerseyNo}`,
        title: `${boardRow.athlete.firstName} ${boardRow.athlete.lastName}`,
        subtitle: `${boardRow.athlete.position || 'Varsity'} • ${boardRow.availabilityStatus}`,
        bodyHtml: `
          <div class="vh-cp-kv-grid mb-4">
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Availability</div><div class="font-bold text-[#14532D] mt-0.5">${esc(boardRow.availabilityStatus)}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Medical Clearance</div><div class="font-bold ${boardRow.clearanceOnFile ? 'text-[#15803D]' : 'text-[#B91C1C]'} mt-0.5">${boardRow.clearanceOnFile ? 'Cleared on File' : 'Missing / Expired'}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Attendance (P / A / E)</div><div class="font-bold text-vh-dark mt-0.5">${boardRow.attendance.present} / ${boardRow.attendance.absent} / ${boardRow.attendance.excused}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Injury / Return</div><div class="font-bold text-vh-dark mt-0.5">${boardRow.injuryArea ? esc(boardRow.injuryArea + ' (' + (boardRow.expectedReturn || 'TBA') + ')') : 'None reported'}</div></div>
          </div>
          <div>
            <div class="text-xs font-bold uppercase text-vh-dark mb-2">Availability History (${history.length})</div>
            ${history.length === 0 ? `
              <div class="p-4 text-center text-xs text-vh-muted bg-[#F8FAFC] border border-dashed border-vh-border">No status changes logged for this athlete yet.</div>
            ` : `
              <div class="space-y-2" style="max-height:220px; overflow-y:auto;">
                ${history.map(h => `
                  <div class="p-3 border border-vh-border bg-white text-xs">
                    <div class="flex justify-between items-center font-bold text-vh-dark">
                      <span>${esc(h.oldStatus || 'Initial')} → ${esc(h.newStatus)}</span>
                      <span class="text-[11px] font-normal text-vh-muted">${window.VH.utils.formatDate(h.changedAt, 'short')}</span>
                    </div>
                    <div class="text-[11px] text-vh-muted mt-1">By ${esc(h.changedByName || 'Coach')}${h.note ? ' • ' + esc(h.note) : ''}</div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        `,
        footerHtml: `
          <button type="button" id="ath-det-msg" class="vh-pill-btn vh-pill-btn--outline text-xs">Message Athlete</button>
          <button type="button" id="ath-det-upd" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Update Status</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('ath-det-msg').onclick = () => { closeModal(); this.openMessageThreadModal(athleteId); };
          document.getElementById('ath-det-upd').onclick = () => { closeModal(); this.openStatusModal(athleteId); };
        }
      });
    },

    openStatusModal: function(athleteId) {
      const user = window.VH.auth.getUser();
      const ath = window.VH.records.athletes.get(athleteId);
      if (!ath) return;
      const esc = window.VH.utils.escapeHTML;
      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '480px',
        tag: 'UPDATE AVAILABILITY STATUS',
        title: `${ath.firstName} ${ath.lastName}`,
        subtitle: 'Status transitions append automatically to athlete availability history.',
        bodyHtml: `
          <form id="form-coach-avail" class="vh-cp-stack">
            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Availability Status</label>
              <select name="status" class="vh-select">
                <option value="Cleared to play">Cleared to play</option>
                <option value="Cleared with restrictions">Cleared with restrictions</option>
                <option value="Uncleared to play">Uncleared to play</option>
                <option value="Injured">Injured</option>
                <option value="Recovering">Recovering</option>
              </select>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Injury Area (if Injured)</label><input name="injuryArea" class="vh-input" placeholder="e.g., Left Ankle"></div>
              <div><label class="block text-xs font-bold uppercase text-vh-muted mb-1">Expected Return</label><input type="date" name="expectedReturn" class="vh-input"></div>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Audit Note (Required for Cleared to play)</label>
              <input name="note" class="vh-input" placeholder="Physician clearance or coaching note...">
            </div>
            <div id="avail-err" class="hidden text-xs font-bold text-[#B91C1C]"></div>
            <div style="display:flex; justify-content:flex-end; gap:8px; padding-top:8px;">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="avail-cancel">Cancel</button>
              <button type="submit" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Save Status</button>
            </div>
          </form>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('avail-cancel').onclick = closeModal;
          document.getElementById('form-coach-avail').onsubmit = (e) => {
            e.preventDefault();
            const f = e.target;
            const res = window.VH.coachOps.updateAthleteAvailability(user.userId, athleteId, {
              status: f.status.value,
              injuryArea: f.injuryArea.value,
              expectedReturn: f.expectedReturn.value,
              note: f.note.value
            });
            if (!res.ok) {
              const err = document.getElementById('avail-err');
              err.textContent = res.error;
              err.classList.remove('hidden');
              return;
            }
            closeModal();
            showCoachToast('Athlete availability updated and logged.');
            this.switchModule(currentModule === 'my-athletes' ? 'my-athletes' : 'status-board');
          };
        }
      });
    },

    renderMessagesModule: function(mount) {
      const user = window.VH.auth.getUser();
      const msgs = window.VH.coachOps.getMessagesForCoach(user.userId, user.role);
      const esc = window.VH.utils.escapeHTML;

      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid #E2E8F0;">
            <div>
              <h2 class="text-lg font-bold text-vh-dark">Coach-to-Athlete Threads (${msgs.length})</h2>
              <p class="text-xs text-vh-muted">Private threads between you and your assigned athletes. Click any message to reply in a modal.</p>
            </div>
            <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" onclick="window.VH.coachPortal.openMessageWizard()">+ New Step-by-Step Message</button>
          </div>
          ${msgs.length === 0 ? `
            <div style="padding:28px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">
              No messages sent yet. Click "+ New Step-by-Step Message" to contact your athletes.
            </div>
          ` : `
            <div class="vh-cp-stack">
              ${msgs.slice(0, 20).map(m => `
                <div class="vh-cp-row-card" style="align-items:center;">
                  <div style="flex:1 1 260px; min-width:0;">
                    <div style="display:flex; justify-content:space-between; gap:8px; font-size:12px; font-weight:700; color:#0F172A;">
                      <span>${esc(m.senderRole === 'coach' ? 'You → ' + m.athleteName : m.athleteName + ' → You')}</span>
                      <span style="color:#64748B; font-weight:600;">${window.VH.utils.formatDate(m.sentAt, 'short')}</span>
                    </div>
                    <p style="font-size:12px; color:#334155; margin:4px 0 0 0;">${esc(m.body)}</p>
                  </div>
                  <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="min-height:34px; padding:5px 12px;" onclick="window.VH.coachPortal.openMessageThreadModal('${esc(m.athleteId)}')">Reply →</button>
                </div>
              `).join('')}
            </div>
          `}
        </section>
      `;
    },

    openMessageThreadModal: function(athleteId) {
      const user = window.VH.auth.getUser();
      const ath = window.VH.records.athletes.get(athleteId);
      const msgs = window.VH.coachOps.getMessagesForCoach(user.userId, user.role).filter(m => m.athleteId === athleteId);
      const athName = ath ? (ath.firstName + ' ' + ath.lastName) : 'Athlete';
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '540px',
        tag: '1-TO-1 ATHLETE THREAD',
        title: `Thread with ${athName}`,
        subtitle: ath ? `#${ath.jerseyNo} • ${ath.position || 'Varsity'}` : 'Assigned Team Thread',
        bodyHtml: `
          <div class="space-y-2 mb-4" style="max-height:240px; overflow-y:auto;">
            ${msgs.length === 0 ? `
              <div class="p-4 text-center text-xs text-vh-muted bg-[#F8FAFC] border border-dashed border-vh-border">Start a private conversation with ${esc(athName)}.</div>
            ` : msgs.map(m => `
              <div class="p-3 border border-vh-border ${m.senderRole === 'coach' ? 'bg-[#F0FDF4]' : 'bg-white'} text-xs">
                <div class="flex justify-between font-bold text-vh-dark mb-1">
                  <span>${esc(m.senderRole === 'coach' ? 'You (Coach)' : athName)}</span>
                  <span class="text-[10px] font-normal text-vh-muted">${window.VH.utils.formatDate(m.sentAt, 'short')}</span>
                </div>
                <div class="text-vh-dark">${esc(m.body)}</div>
              </div>
            `).join('')}
          </div>
          <form id="form-thread-reply" class="vh-cp-stack">
            <div>
              <label class="block text-xs font-bold uppercase text-vh-muted mb-1">Quick Reply *</label>
              <textarea id="thread-reply-body" class="vh-input" rows="3" style="height:auto; padding:10px;" placeholder="Type message to ${esc(athName)}..." required></textarea>
            </div>
            <div id="thread-reply-err" class="hidden text-xs font-bold text-[#B91C1C]"></div>
            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="thread-reply-cancel">Close</button>
              <button type="submit" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Send Reply →</button>
            </div>
          </form>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('thread-reply-cancel').onclick = closeModal;
          document.getElementById('form-thread-reply').onsubmit = (e) => {
            e.preventDefault();
            const body = document.getElementById('thread-reply-body').value.trim();
            const res = window.VH.coachOps.sendCoachMessage('coach', user.userId, user.userId, athleteId, body);
            if (!res.ok) {
              const err = document.getElementById('thread-reply-err');
              err.textContent = res.error;
              err.classList.remove('hidden');
              return;
            }
            closeModal();
            showCoachToast(`Message sent to ${athName}.`);
            this.switchModule('messages');
          };
        }
      });
    },

    renderAnnouncementsModule: function(mount) {
      const user = window.VH.auth.getUser();
      const list = window.VH.coachOps.getAnnouncementsForCoach(user.userId);
      const esc = window.VH.utils.escapeHTML;
      mount.innerHTML = `
        <section class="vh-card bg-vh-card border border-vh-border p-6">
          <h2 class="text-lg font-bold text-vh-dark mb-4">Admin Announcements (${list.length})</h2>
          ${list.length === 0 ? `
            <div style="padding:28px; text-align:center; background:#F8FAFC; border:1px dashed #CBD5E1; font-size:12px; color:#64748B;">No announcements from Admin yet.</div>
          ` : `
            <div class="vh-cp-stack">
              ${list.map(a => `
                <div class="vh-cp-row-card">
                  <div style="flex:1 1 260px; min-width:0;">
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span class="vh-pill-tag">${esc(a.priority.toUpperCase())}</span>
                      <span class="text-xs text-vh-muted">${window.VH.utils.formatDate(a.createdAt, 'short')}</span>
                    </div>
                    <div class="text-sm font-bold text-vh-dark mt-1">${esc(a.title)}</div>
                    <p class="text-xs text-vh-muted mt-1">${esc(a.body)}</p>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" style="min-height:36px; padding:6px 12px;" onclick="window.VH.coachPortal.openAnnouncementModal('${a.id}')">View</button>
                    ${a.ackRequired ? (a.acknowledgedAt ? `
                      <span class="vh-pill-tag" style="background:#F0FDF4; color:#15803D;">ACKNOWLEDGED</span>
                    ` : `
                      <button type="button" class="vh-pill-btn text-xs" style="min-height:36px; padding:6px 12px; background:#14532D; border-color:#14532D;" onclick="window.VH.coachPortal.openAnnouncementModal('${a.id}')">Review &amp; Acknowledge</button>
                    `) : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </section>
      `;
    },

    openAnnouncementModal: function(annId) {
      const user = window.VH.auth.getUser();
      const ann = window.VH.coachOps.getAnnouncementsForCoach(user.userId).find(a => a.id === annId);
      if (!ann) return;
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '500px',
        tag: `ADMIN DIRECTIVE • ${String(ann.priority || 'normal').toUpperCase()}`,
        title: ann.title,
        subtitle: `Issued by ${ann.adminName || 'Athletic Admin'} • ${window.VH.utils.formatDate(ann.createdAt, 'short')}`,
        bodyHtml: `
          <div class="p-4 border border-vh-border bg-[#F8FAFC] text-xs text-vh-dark leading-relaxed">${esc(ann.body)}</div>
          ${ann.acknowledgedAt ? `<div class="mt-3 text-xs font-bold text-[#15803D]">Acknowledged on ${window.VH.utils.formatDate(ann.acknowledgedAt, 'short')}</div>` : ''}
        `,
        footerHtml: `
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="ann-modal-close">Close</button>
          ${ann.ackRequired && !ann.acknowledgedAt ? `<button type="button" id="ann-modal-ack" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;">Acknowledge Directive ✓</button>` : ''}
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('ann-modal-close').onclick = closeModal;
          const ackBtn = document.getElementById('ann-modal-ack');
          if (ackBtn) {
            ackBtn.onclick = () => {
              closeModal();
              this.ackAnnouncement(annId);
            };
          }
        }
      });
    },

    openActivityModal: function() {
      const user = window.VH.auth.getUser();
      const items = this.buildDashboardActivities(user.userId);
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '620px',
        tag: 'DASHBOARD ACTIVITIES',
        title: `Coaching Activity Log (${items.length})`,
        subtitle: 'Scoped activity stream across your schedules, athlete statuses, messages, and directives.',
        bodyHtml: items.length === 0 ? `
          <div class="p-6 text-center text-xs text-vh-muted border border-dashed border-vh-border bg-[#F8FAFC]">No dashboard activities yet.</div>
        ` : `
          <div class="space-y-2" style="max-height:360px; overflow-y:auto;">
            ${items.map(act => `
              <button type="button" class="vh-cp-activity-item" onclick="window.VH.coachPortal.openActivityDetailModal('${esc(act.id)}')">
                <div style="min-width:0;">
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span class="vh-pill-tag" style="font-size:9px; padding:1px 6px;">${esc(act.badge)}</span>
                    <span class="text-xs font-bold text-vh-dark">${esc(act.title)}</span>
                  </div>
                  <div class="text-[11px] text-vh-muted mt-1 truncate">${esc(act.summary)}</div>
                </div>
                <span class="text-[11px] font-semibold text-vh-muted whitespace-nowrap">${act.at ? window.VH.utils.formatDate(act.at, 'short') : 'Recent'}</span>
              </button>
            `).join('')}
          </div>
        `,
        footerHtml: `<button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="act-modal-close">Done</button>`,
        onMount: (modal, closeModal) => {
          document.getElementById('act-modal-close').onclick = closeModal;
        }
      });
    },

    openActivityDetailModal: function(activityId) {
      const user = window.VH.auth.getUser();
      const act = this.buildDashboardActivities(user.userId).find(a => a.id === activityId);
      if (!act) return;
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '520px',
        tag: `ACTIVITY DETAIL • ${act.badge}`,
        title: act.title,
        subtitle: act.at ? `Logged ${window.VH.utils.formatDate(act.at, 'short')}` : 'Recent Dashboard Activity',
        bodyHtml: `
          <div class="p-4 border border-vh-border bg-[#F8FAFC] text-xs text-vh-dark leading-relaxed">
            ${esc(act.summary)}
          </div>
        `,
        footerHtml: `
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="act-det-back">All Activities</button>
          <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="act-det-open">Open Module Action →</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('act-det-back').onclick = () => { closeModal(); this.openActivityModal(); };
          document.getElementById('act-det-open').onclick = () => {
            closeModal();
            if (act.kind === 'schedule') this.openScheduleDetailsModal(act.refId);
            else if (act.kind === 'availability') this.openAthleteDetailModal(act.refId);
            else if (act.kind === 'message') this.openMessageThreadModal(act.refId);
            else if (act.kind === 'announcement') this.openAnnouncementModal(act.refId);
            else this.switchModule(act.module || 'schedules');
          };
        }
      });
    },

    openKpiSummaryModal: function(kind) {
      const user = window.VH.auth.getUser();
      const esc = window.VH.utils.escapeHTML;

      if (kind === 'schedules') {
        const scheds = window.VH.coachOps.getCoachSchedules(user.userId);
        createActionModal({
          id: 'vh-coach-action-modal',
          maxWidth: '560px',
          tag: 'KPI BREAKDOWN',
          title: `Team Sessions (${scheds.length})`,
          subtitle: 'Select a session to inspect delivery receipts or edit details.',
          bodyHtml: scheds.length === 0 ? '<div class="p-4 text-xs text-vh-muted border border-dashed border-vh-border">No sessions scheduled yet.</div>' : `
            <div class="space-y-2" style="max-height:300px; overflow-y:auto;">
              ${scheds.map(s => `
                <button type="button" class="vh-cp-activity-item" onclick="window.VH.coachPortal.openScheduleDetailsModal('${s.id}')">
                  <div>
                    <div class="text-xs font-bold text-vh-dark">${esc(s.title)}</div>
                    <div class="text-[11px] text-vh-muted">${esc(s.status.toUpperCase())} • ${esc(window.VH.coachOps.formatManilaDateTime(s.date, s.startTime))}</div>
                  </div>
                  <span class="text-xs font-bold text-[#14532D]">Inspect →</span>
                </button>
              `).join('')}
            </div>
          `,
          footerHtml: `
            <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="kpi-close">Close</button>
            <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="kpi-new-sched">+ Post Schedule</button>
          `,
          onMount: (modal, closeModal) => {
            document.getElementById('kpi-close').onclick = closeModal;
            document.getElementById('kpi-new-sched').onclick = () => { closeModal(); this.openScheduleWizard(); };
          }
        });
        return;
      }

      if (kind === 'announcements') {
        const list = window.VH.coachOps.getAnnouncementsForCoach(user.userId);
        createActionModal({
          id: 'vh-coach-action-modal',
          maxWidth: '560px',
          tag: 'KPI BREAKDOWN',
          title: `Admin Directives (${list.length})`,
          subtitle: 'Select any directive to review or acknowledge.',
          bodyHtml: list.length === 0 ? '<div class="p-4 text-xs text-vh-muted border border-dashed border-vh-border">No Admin directives pending.</div>' : `
            <div class="space-y-2" style="max-height:300px; overflow-y:auto;">
              ${list.map(a => `
                <button type="button" class="vh-cp-activity-item" onclick="window.VH.coachPortal.openAnnouncementModal('${a.id}')">
                  <div>
                    <div class="text-xs font-bold text-vh-dark">${esc(a.title)}</div>
                    <div class="text-[11px] text-vh-muted">${esc(a.priority.toUpperCase())} • ${a.acknowledgedAt ? 'Acknowledged' : (a.ackRequired ? 'Acknowledgement Required' : 'Read Notice')}</div>
                  </div>
                  <span class="text-xs font-bold text-[#14532D]">Open →</span>
                </button>
              `).join('')}
            </div>
          `,
          footerHtml: `<button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="kpi-ann-close">Close</button>`,
          onMount: (modal, closeModal) => { document.getElementById('kpi-ann-close').onclick = closeModal; }
        });
        return;
      }

      const board = window.VH.coachOps.getTeamAvailabilityBoard(user.userId);
      const isReadiness = kind === 'readiness';
      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '580px',
        tag: 'KPI BREAKDOWN',
        title: isReadiness ? 'Athlete Readiness Breakdown' : `Assigned Roster (${board.length})`,
        subtitle: 'Select an athlete to view clearance dossier & availability history.',
        bodyHtml: board.length === 0 ? '<div class="p-4 text-xs text-vh-muted border border-dashed border-vh-border">No assigned athletes found.</div>' : `
          <div class="space-y-2" style="max-height:320px; overflow-y:auto;">
            ${board.map(r => `
              <button type="button" class="vh-cp-activity-item" onclick="window.VH.coachPortal.openAthleteDetailModal('${r.athlete.id}')">
                <div>
                  <div class="text-xs font-bold text-vh-dark">${esc(r.athlete.firstName + ' ' + r.athlete.lastName)} (#${r.athlete.jerseyNo})</div>
                  <div class="text-[11px] text-vh-muted">${esc(r.availabilityStatus)} • Clearance: ${r.clearanceOnFile ? 'On File' : 'Missing'}</div>
                </div>
                <span class="text-xs font-bold text-[#14532D]">Dossier →</span>
              </button>
            `).join('')}
          </div>
        `,
        footerHtml: `<button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="kpi-ath-close">Close</button>`,
        onMount: (modal, closeModal) => { document.getElementById('kpi-ath-close').onclick = closeModal; }
      });
    },

    openAccountModal: function() {
      const user = window.VH.auth.getUser() || {};
      const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
      const assignments = window.VH.rbac ? window.VH.rbac.getCoachAssignments(user.userId) : [];
      const teamNames = assignments.map(a => {
        const c = categories.find(cat => cat.id === a.categoryId);
        const divTag = a.divisionId && a.divisionId !== 'All' ? ` (${a.divisionId})` : '';
        return (c ? c.name : a.categoryId) + divTag;
      });
      const esc = window.VH.utils.escapeHTML;

      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '460px',
        tag: 'COACH PROFILE',
        title: user.fullName || 'Coaching Staff',
        subtitle: user.email || '',
        bodyHtml: `
          <div class="vh-cp-kv-grid">
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Role &amp; Rank</div><div class="font-bold text-[#14532D] mt-0.5">${user.coachRank === 'assistant' ? 'Assistant Coach' : 'Head Coach'}</div></div>
            <div><div class="text-[10px] font-bold uppercase text-vh-muted">Assigned Teams</div><div class="font-bold text-vh-dark mt-0.5">${esc(teamNames.join(', ') || 'Unassigned')}</div></div>
          </div>
        `,
        footerHtml: `
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="acc-open-id">View Coach ID</button>
          <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="acc-signout">Sign Out</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('acc-open-id').onclick = () => {
            closeModal();
            if (window.VH.athleteIdCard) window.VH.athleteIdCard.openCoachIdCardModal(user.userId);
          };
          document.getElementById('acc-signout').onclick = () => {
            closeModal();
            this.openSignOutModal();
          };
        }
      });
    },

    openSignOutModal: function() {
      const user = window.VH.auth.getUser() || {};
      const esc = window.VH.utils.escapeHTML;
      createActionModal({
        id: 'vh-coach-action-modal',
        maxWidth: '420px',
        tag: 'END SESSION',
        title: 'Sign Out of Coach Portal?',
        subtitle: `Currently signed in as ${esc(user.fullName || 'Coach')}.`,
        bodyHtml: `<p class="text-xs text-vh-muted">Your drafts, schedules, and messages are saved automatically. You can quickly switch demo coach profiles from the Coach Sign In page.</p>`,
        footerHtml: `
          <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs" id="signout-stay">Stay Signed In</button>
          <button type="button" class="vh-pill-btn text-xs" style="background:#14532D; border-color:#14532D;" id="signout-confirm">Confirm Sign Out →</button>
        `,
        onMount: (modal, closeModal) => {
          document.getElementById('signout-stay').onclick = closeModal;
          document.getElementById('signout-confirm').onclick = () => {
            closeModal();
            window.VH.auth.logout('coach-login.html');
          };
        }
      });
    },

    ackAnnouncement: function(annId) {
      const user = window.VH.auth.getUser();
      window.VH.coachOps.acknowledgeAnnouncement(user.userId, annId);
      showCoachToast('Announcement acknowledged.');
      this.switchModule('announcements');
    }
  };

})(window);
