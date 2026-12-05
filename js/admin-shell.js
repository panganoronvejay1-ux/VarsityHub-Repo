/**
 * VarsityHub - Admin Shell Controller & Navigation (admin-shell.js)
 * Architecture: Bento Shell with Motion Brew SidebarNav
 * Deletion confirmations: Centered solid #FFFFFF modal confirmation
 */
(function (window) {
  'use strict';

  window.VH = window.VH || {};

  const SVG_ICONS = {
    analytics: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    'viewer-page': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    'featured-players': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    people: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    categories: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    ranks: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-2.34M18 14.66V17c0 .55-.45 1-1 1h-2c-.55 0-1-.45-1-1v-2.34M8 2h8a2 2 0 0 1 2 2v6a6 6 0 0 1-12 0V4a2 2 0 0 1 2-2z"/></svg>',
    'manage-teams': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    stats: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    schedules: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    news: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/></svg>',
    mailbox: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    'coach-accounts': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>',
    announcements: '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    'import-csv': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    'audit-log': '<svg class="vh-nav-line-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
  };

  const MODULES = [
    { id: 'analytics', label: 'Analytics', icon: '📊', desc: 'KPI summaries, clearance ratios, and varsity health metrics', section: 'core', note: 'Live KPI metrics & health ratios' },
    { id: 'mailbox', label: 'Admin Mailbox', icon: '✉️', desc: 'Review athlete medical clearance applications, coach schedules, and reports', section: 'core', note: 'Approvals & clearance inbox' },
    { id: 'viewer-page', label: 'Manage ViewerPage', icon: '🌐', desc: 'Institutional hero banners, headlines, and navigation items', section: 'core', note: 'Hero banners & nav branding' },
    { id: 'featured-players', label: 'Manage Featured Players', icon: '⭐', desc: 'Select roster athletes by category, highlight game performance, and manage homepage carousel', section: 'core', badge: 'New', isNew: true, note: 'Homepage carousel spotlight' },
    { id: 'people', label: 'Players & Coaches', icon: '👥', desc: 'Roster records with auto-calculating BMI and clearance audits', section: 'roster', inGroup: true, dynamicBadge: true, note: 'Squad directory & BMI audits' },
    { id: 'categories', label: 'Categories', icon: '🏅', desc: 'Sport disciplines, team names, and gender divisions', section: 'roster', inGroup: true, dynamicBadge: true, note: 'Disciplines & team names' },
    { id: 'ranks', label: 'Ranks & Standings', icon: '🏆', desc: 'Conference positions, points, differentials, and manual overrides', section: 'roster', inGroup: true, note: 'Standings & differentials' },
    { id: 'manage-teams', label: '↳ Manage Teams', icon: '🛡️', desc: 'Add/edit teams in conference standings and upload team logos for schedules', section: 'roster', inGroup: true, note: 'Standings teams & team logos' },
    { id: 'stats', label: 'Stats Configuration', icon: '📈', desc: 'Category-driven dynamic metric definitions and formulas', section: 'roster', inGroup: true, note: 'Dynamic metric formulas' },
    { id: 'schedules', label: 'Game Schedules', icon: '📅', desc: 'Upcoming fixtures, match venues, and completed game scores', section: 'ops', dynamicBadge: true, note: 'Fixtures & game scores' },
    { id: 'news', label: 'News & Press', icon: '📰', desc: 'Publish, edit, and curate varsity announcements, match recaps, and medical directives', section: 'ops', note: 'Curate varsity news & recaps' },
    { id: 'coach-accounts', label: 'Coach Accounts', icon: '🔑', desc: 'Manage coach accounts, sport/division assignments, and access', section: 'ops', note: 'Personal coach logins & scoping' },
    { id: 'announcements', label: 'Coach Announcements', icon: '📣', desc: 'Send one-way directives to coaches and track acknowledgements', section: 'ops', note: 'Admin-to-coach broadcasts' },
    { id: 'import-csv', label: 'Import CSV Record', icon: '📥', desc: 'Bulk import athletes, coaches, schedules, and news from CSV files onto the live website', section: 'ops', badge: 'CSV', note: 'Import CSV records to website' },
    { id: 'audit-log', label: 'Audit Log', icon: '📜', desc: 'Append-only security, schedule, and health-access audit trail', section: 'ops', note: 'Immutable activity history' }
  ];

  let currentModule = 'analytics';

  window.VH.admin = {
    isSidebarFolded: false,
    isGroupOpen: true,

    /**
     * Initializes the Admin Shell
     */
    init: function () {
      // 1. Enforce Authentication & Admin Role Separation
      if (!window.VH.auth || !window.VH.auth.requireAuth()) {
        return;
      }
      if (window.VH.rbac && typeof window.VH.rbac.requireRole === 'function') {
        const path = (window.location && window.location.pathname) ? window.location.pathname : '';
        const inPages = path.indexOf('/pages/') !== -1 || path.indexOf('\\pages\\') !== -1;
        if (!window.VH.rbac.requireRole('admin', inPages ? '../coach.html' : 'coach.html')) {
          return;
        }
      }

      // 2. Ensure Seed Data
      if (window.VH.seed && typeof window.VH.seed.init === 'function') {
        window.VH.seed.init(false);
      }

      // Check stored fold preference
      try {
        if (sessionStorage.getItem('vh_sidebar_folded') === 'true') {
          this.isSidebarFolded = true;
        }
      } catch (e) {
        // Safe fallback
      }

      // 3. Render Bento Shell
      this.renderShell();
      this.bindHashRouting();
      this.initInteractions();
    },

    /**
     * Renders the Bento Grid Shell Structure with Motion Brew SidebarNav
     */
    renderShell: function () {
      const appContainer = document.getElementById('admin-app-root');
      if (!appContainer) return;

      const user = window.VH.auth.getUser() || { fullName: 'Staff Administrator', role: 'Staff' };
      const foldedClass = this.isSidebarFolded ? 'is-folded' : '';
      const groupOpenClass = this.isGroupOpen ? 'is-open' : '';
      const path = (typeof window.location !== 'undefined' && window.location.pathname) ? window.location.pathname : '';
      const assetPrefix = (path.indexOf('/pages/') !== -1 || path.indexOf('\\pages\\') !== -1) ? '../' : '';

      appContainer.innerHTML = `
        <div class="vh-container py-6">
          <div class="vh-admin-shell-layout" id="admin-shell-layout">
            
            <!-- LEFT COLUMN: Motion Brew White Rounded SidebarNav -->
            <aside 
              class="vh-sidebar-nav ${foldedClass}" 
              id="admin-sidebar"
              aria-label="Admin Navigation"
            >
              <div>
                <!-- Brand Header Row -->
                <div class="vh-sidebar-header">
                  <div class="vh-brand-row">
                    <!-- Official University Athletic Emblem -->
                    <div class="vh-logo-pinwheel" title="VarsityHub Athletics" onclick="window.VH.admin.switchModule('analytics')">
                      <img src="${assetPrefix}assets/apex-official-logo.jpg" alt="Apex State University Athletics Official Logo" class="vh-official-logo-img">
                    </div>

                    <!-- Wordmark -->
                    <div class="vh-brand-text">
                      <span class="font-serif font-bold text-base text-vh-dark leading-tight tracking-tight">VarsityHub</span>
                      <span class="text-[10px] uppercase tracking-wider font-extrabold text-[#8C9990] leading-none mt-0.5">Admin Portal</span>
                    </div>
                  </div>

                  <!-- Gliding Fold Button -->
                  <button 
                    type="button" 
                    id="vh-fold-btn" 
                    class="vh-fold-btn" 
                    onclick="window.VH.admin.toggleFold()" 
                    aria-label="Toggle rail fold" 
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

                <!-- Spacer opening beneath logo when folded to place fold button under logo -->
                <div class="vh-fold-spacer" id="vh-fold-spacer"></div>

                <!-- Navigation List Container with LayoutId Pill -->
                <nav 
                  class="vh-nav-list-container" 
                  id="admin-nav-list-container" 
                  aria-label="Admin Modules"
                >
                  <!-- Gliding Active LayoutId Pill -->
                  <div class="vh-nav-active-pill" id="vh-nav-active-pill"></div>
                  <!-- Gliding Hover Pill -->
                  <div class="vh-nav-hover-pill" id="vh-nav-hover-pill"></div>

                  <!-- SECTION 1: CORE -->
                  <div class="vh-nav-section-title">
                    <span class="vh-nav-section-text">Core Overview</span>
                    <span class="vh-nav-section-hairline"></span>
                  </div>

                  ${this.renderNavItem(MODULES[0])}
                  ${this.renderNavItem(MODULES[1])}
                  ${this.renderNavItem(MODULES[2])}
                  ${this.renderNavItem(MODULES[3])}

                  <!-- SECTION 2: ROSTER & ATHLETICS (Threaded Group) -->
                  <div class="vh-nav-section-title">
                    <span class="vh-nav-section-text">Roster & Teams</span>
                    <span class="vh-nav-section-hairline"></span>
                  </div>

                  <div class="vh-nav-group ${groupOpenClass}" id="nav-group-roster">
                    <!-- Group Header with Rotating Chevron -->
                    <div 
                      class="vh-nav-group-header admin-sidebar-group-btn" 
                      onclick="window.VH.admin.toggleGroup('roster')"
                      aria-expanded="${this.isGroupOpen}"
                      data-title="Roster Management"
                      data-note="Athletes, teams, standings & metrics"
                    >
                      <div class="flex items-center gap-2 min-w-0">
                        <div class="vh-nav-icon-slot">
                          <svg class="vh-nav-line-icon" viewBox="0 0 24 24">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="8.5" cy="7" r="4"/>
                            <polyline points="17 11 19 13 23 9"/>
                          </svg>
                        </div>
                        <div class="vh-nav-label-wrap">
                          <span class="font-bold text-xs text-vh-dark">Roster & Teams</span>
                          <svg class="vh-nav-group-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="9 18 15 12 9 6"/>
                          </svg>
                        </div>
                      </div>
                    </div>

                    <!-- Threaded List with Vertical Thread Line & Sliding Ink Tick -->
                    <div class="vh-nav-thread-wrap" id="vh-nav-thread-wrap">
                      <div class="vh-nav-thread-line"></div>
                      <div class="vh-nav-ink-tick" id="vh-nav-ink-tick"></div>
                      <div class="flex flex-col gap-1 py-1" id="vh-threaded-items">
                        ${this.renderNavItem(MODULES[4])}
                        ${this.renderNavItem(MODULES[5])}
                        ${this.renderNavItem(MODULES[6])}
                        ${this.renderNavItem(MODULES[7])}
                        ${this.renderNavItem(MODULES[8])}
                      </div>
                    </div>
                  </div>

                  <!-- SECTION 3: OPERATIONS -->
                  <div class="vh-nav-section-title">
                    <span class="vh-nav-section-text">Operations</span>
                    <span class="vh-nav-section-hairline"></span>
                  </div>

                  ${this.renderNavItem(MODULES[9])}
                  ${this.renderNavItem(MODULES[10])}
                  ${this.renderNavItem(MODULES[11])}
                  ${this.renderNavItem(MODULES[12])}
                  ${this.renderNavItem(MODULES[13])}
                  ${this.renderNavItem(MODULES[14])}

                </nav>
              </div>

              <!-- BOTTOM: Account Row with Sample Avatar, Online Dot, Email & Settings Gear -->
              <div>
                <div 
                  class="vh-account-row" 
                  id="admin-account-row"
                  data-title="${window.VH.utils.escapeHTML(user.fullName)}"
                  data-note="admin@apexvarsity.edu"
                >
                  <div class="vh-account-left">
                    <div class="vh-account-avatar-slot">
                      <img 
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80" 
                        alt="Staff Avatar" 
                        class="vh-account-avatar-img"
                      >
                      <span class="vh-account-online-dot" title="Authenticated Online"></span>
                    </div>
                    <div class="vh-account-meta">
                      <div class="font-bold text-xs text-vh-dark truncate leading-tight">${window.VH.utils.escapeHTML(user.fullName)}</div>
                      <div class="text-[11px] text-[#8C9990] truncate mt-0.5">admin@apexvarsity.edu</div>
                    </div>
                  </div>

                  <!-- Animated Settings Gear -->
                  <button 
                    type="button" 
                    class="vh-settings-gear-btn" 
                    onclick="window.VH.admin.testDeleteModal('Staff Session')" 
                    title="Account Settings" 
                    aria-label="Settings"
                  >
                    <svg class="vh-settings-gear-svg" viewBox="0 0 24 24" stroke="currentColor">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                    </svg>
                  </button>
                </div>

                <!-- Public Portal & Sign Out Quick Actions -->
                <div class="vh-sidebar-footer-actions">
                  <a href="../index.html" class="vh-pill-btn vh-pill-btn--outline w-full text-xs text-center justify-center py-2" target="_blank">
                    <span>View Public Portal ↗</span>
                  </a>
                  <button type="button" class="vh-pill-btn w-full text-xs justify-center py-2" onclick="window.VH.admin.handleLogout()">
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </aside>

            <!-- RIGHT COLUMN: Main Dashboard Workspace -->
            <main class="vh-admin-workspace-col" id="admin-workspace">
              
              <!-- Workspace Top Header Strip -->
              <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-none">
                <div>
                  <span class="vh-pill-tag mb-2" id="workspace-badge">ADMINISTRATION WORKSPACE</span>
                  <h1 class="text-3xl font-serif font-bold text-vh-dark mt-1" id="workspace-title">Analytics & Overview</h1>
                  <p class="text-sm text-vh-muted mt-1" id="workspace-desc">
                    Comprehensive operational intelligence and student-athlete health readiness.
                  </p>
                </div>
                <div class="flex items-center gap-2.5 flex-wrap">
                  <span class="vh-pill-tag vh-pill-tag--dark">2026-2027 SEASON</span>
                </div>
              </div>

              <!-- Dynamic Content Mount Area -->
              <div id="admin-main-mount" class="w-full">
                <!-- Injected Module Content -->
              </div>

            </main>

          </div>
        </div>

        <!-- Phone Width Screen (<640px) White Bottom Bar -->
        <nav class="vh-mobile-bottom-bar" id="admin-mobile-bar" aria-label="Mobile Navigation">
          <div class="vh-mobile-scroll-row">
            ${MODULES.map(m => `
              <a 
                href="#${m.id}" 
                class="vh-mobile-nav-item ${currentModule === m.id ? 'is-active' : ''}" 
                id="mobile-nav-link-${m.id}"
                onclick="window.VH.admin.switchModule('${m.id}')"
                title="${m.label}"
              >
                <span class="vh-mobile-icon flex items-center justify-center">
                  ${SVG_ICONS[m.id] || ''}
                  ${m.isNew ? '<span class="vh-nav-ink-dot is-green" style="opacity:1;transform:scale(1);"></span>' : ((m.dynamicBadge ? this.getDynamicBadgeCount(m.id) > 0 : m.badge) ? '<span class="vh-nav-ink-dot" style="opacity:1;transform:scale(1);"></span>' : '')}
                </span>
                <span class="vh-mobile-label">${m.label.split(' ')[0]}</span>
              </a>
            `).join('')}
          </div>
        </nav>

        <!-- Slim Rail Floating Dark Spring Tooltip -->
        <div id="vh-sidebar-spring-tooltip" class="vh-sidebar-spring-tooltip" role="tooltip" aria-hidden="true"></div>

        <!-- Active Hover Analytical Chart Tooltip -->
        <div id="vh-chart-tooltip" class="vh-chart-tooltip" role="tooltip" aria-hidden="true"></div>

        <!-- Universal Centered Solid #FFFFFF Modal Container -->
        <div id="admin-modal-backdrop" class="vh-anim-modal-backdrop hidden" style="display: none;" role="dialog" aria-modal="true">
          <div id="admin-modal-card" class="vh-anim-modal-card max-w-lg w-full relative" style="max-width: 520px;">
            <span class="vh-pill-tag mb-3">SYSTEM CONFIRMATION</span>
            <h3 class="text-2xl font-serif font-bold text-vh-dark mb-3" id="admin-modal-title">Confirm Action</h3>
            <p class="text-sm text-vh-muted leading-relaxed mb-8" id="admin-modal-message">
              Are you sure you wish to proceed? This operation cannot be reversed.
            </p>
            <div class="flex justify-end gap-3 flex-wrap">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline" id="admin-modal-btn-cancel">
                Cancel
              </button>
              <button type="button" class="vh-pill-btn" style="background:#D93829; border-color:#D93829; color:#fff;" id="admin-modal-btn-confirm">
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      `;

      // Load initial module
      this.loadModule(currentModule);
      this.updateActivePill(currentModule);
    },

    getDynamicBadgeCount: function (modId) {
      if (!window.VH || !window.VH.records) return null;
      if (modId === 'people') {
        const aLen = window.VH.records.athletes ? window.VH.records.athletes.list().length : 0;
        const cLen = window.VH.records.coaches ? window.VH.records.coaches.list().length : 0;
        return aLen + cLen;
      }
      if (modId === 'categories') {
        return window.VH.records.categories ? window.VH.records.categories.list().length : 0;
      }
      if (modId === 'schedules') {
        return window.VH.records.games ? window.VH.records.games.list().length : 0;
      }
      return null;
    },

    refreshSidebarBadges: function () {
      const self = this;
      MODULES.forEach(function (m) {
        if (!m.dynamicBadge) return;
        const el = document.getElementById('vh-nav-badge-' + m.id);
        if (!el) return;
        const cnt = self.getDynamicBadgeCount(m.id);
        el.textContent = String(cnt !== null ? cnt : 0);
        el.style.display = cnt > 0 ? '' : 'none';
      });
    },

    /**
     * Helper to render single nav link row
     */
    renderNavItem: function (m) {
      const isActive = currentModule === m.id;
      const svg = SVG_ICONS[m.id] || '<span class="text-base">' + m.icon + '</span>';
      const clearanceUnread = (m.id === 'mailbox' && window.VH.clearanceRequests)
        ? window.VH.clearanceRequests.getUnreadCount('admin')
        : 0;
      const coachReportUnread = (m.id === 'mailbox' && window.VH.coachOps && typeof window.VH.coachOps.getUnreadAdminReportCount === 'function')
        ? window.VH.coachOps.getUnreadAdminReportCount()
        : 0;
      const mailboxUnread = clearanceUnread + coachReportUnread;
      const dynCount = m.dynamicBadge ? this.getDynamicBadgeCount(m.id) : null;
      const hasCountBadge = m.dynamicBadge ? (dynCount !== null && dynCount > 0) : Boolean(m.badge);
      const badgeMarkup = m.id === 'mailbox'
        ? '<span id="vh-admin-mailbox-badge" class="vh-nav-count-badge" style="' + (mailboxUnread > 0 ? 'background:#14532D; color:#FFFFFF;' : 'display:none;') + '">' + mailboxUnread + '</span>'
        : (m.isNew
          ? '<span class="vh-nav-new-tag">New</span>'
          : (m.dynamicBadge
            ? `<span id="vh-nav-badge-${m.id}" class="vh-nav-count-badge" style="${dynCount > 0 ? '' : 'display:none;'}">${dynCount || 0}</span>`
            : (m.badge ? '<span class="vh-nav-count-badge">' + m.badge + '</span>' : '')));
      const dotClass = m.isNew ? 'vh-nav-ink-dot is-green' : 'vh-nav-ink-dot';

      return `
        <a 
          href="#${m.id}" 
          id="nav-link-${m.id}"
          class="admin-sidebar-link ${isActive ? 'is-active' : ''}"
          onclick="window.VH.admin.switchModule('${m.id}')"
          data-title="${m.label}"
          data-note="${m.note || m.desc || ''}"
          aria-current="${isActive ? 'page' : 'false'}"
        >
          <div class="vh-nav-icon-slot">
            ${svg}
            ${(hasCountBadge || m.isNew) ? `<span class="${dotClass}"></span>` : ''}
          </div>
          <div class="vh-nav-label-wrap">
            <span class="truncate">${m.label}</span>
            ${badgeMarkup}
          </div>
        </a>
      `;
    },

    /**
     * Initializes interactions: tooltips, hover pill, fold button, keyboard nav
     */
    initInteractions: function () {
      this.initTooltips();
      this.initHoverPill();
      this.initKeyboardNav();
      if (window.VH.clearanceRequests && typeof window.VH.clearanceRequests.bindStorageSync === 'function') {
        window.VH.clearanceRequests.bindStorageSync(() => this.updateMailboxBadge());
      }
      if (typeof window.addEventListener === 'function') {
        window.addEventListener('storage', (e) => {
          if (!e || !e.key || e.key === 'vh.v1.coach_reports' || e.key === 'vh.v1.schedules') {
            this.updateMailboxBadge();
          }
        });
      }
    },

    updateMailboxBadge: function () {
      const badge = document.getElementById('vh-admin-mailbox-badge');
      if (!badge) return;
      const clrUnread = window.VH.clearanceRequests ? window.VH.clearanceRequests.getUnreadCount('admin') : 0;
      const repUnread = (window.VH.coachOps && typeof window.VH.coachOps.getUnreadAdminReportCount === 'function')
        ? window.VH.coachOps.getUnreadAdminReportCount()
        : 0;
      const unread = clrUnread + repUnread;
      badge.textContent = String(unread);
      badge.style.display = unread > 0 ? '' : 'none';
      if (unread > 0) {
        badge.style.background = '#14532D';
        badge.style.color = '#FFFFFF';
      }
    },

    /**
     * Toggles folding rail between 256px and 64px
     */
    toggleFold: function () {
      this.isSidebarFolded = !this.isSidebarFolded;
      try {
        sessionStorage.setItem('vh_sidebar_folded', this.isSidebarFolded ? 'true' : 'false');
      } catch (e) { }

      const sidebar = document.getElementById('admin-sidebar');
      const foldBtn = document.getElementById('vh-fold-btn');
      if (sidebar) {
        sidebar.classList.toggle('is-folded', this.isSidebarFolded);
      }
      if (foldBtn) {
        foldBtn.setAttribute('aria-expanded', (!this.isSidebarFolded).toString());
        foldBtn.setAttribute('data-title', this.isSidebarFolded ? 'Expand Sidebar' : 'Collapse Sidebar');
      }

      const self = this;
      setTimeout(function () {
        self.updateActivePill(currentModule);
      }, 50);
    },

    /**
     * Toggles threaded groups (e.g. Roster & Teams)
     */
    toggleGroup: function (groupId) {
      if (groupId === 'roster') {
        this.isGroupOpen = !this.isGroupOpen;
        const groupEl = document.getElementById('nav-group-roster');
        if (groupEl) {
          groupEl.classList.toggle('is-open', this.isGroupOpen);
        }
        const self = this;
        setTimeout(function () {
          self.updateActivePill(currentModule);
        }, 150);
      }
    },

    /**
     * Gliding LayoutId Pill Positioner
     */
    updateActivePill: function (moduleId) {
      const modId = moduleId || currentModule;
      const activeLink = document.getElementById('nav-link-' + modId);
      const activePill = document.getElementById('vh-nav-active-pill');
      const container = document.getElementById('admin-nav-list-container');
      if (!activeLink || !activePill || !container) return;

      const linkRect = activeLink.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const top = linkRect.top - containerRect.top;

      activePill.style.top = top + 'px';
      activePill.style.height = activeLink.offsetHeight + 'px';

      if (this.isSidebarFolded) {
        activePill.style.left = '0px';
        activePill.style.width = '40px';
      } else {
        activePill.style.left = '0px';
        activePill.style.width = '100%';
      }
      activePill.style.opacity = '1';

      this.updateInkTick(modId);
    },

    /**
     * Sliding Ink Tick on Threaded List
     */
    updateInkTick: function (moduleId) {
      const modId = moduleId || currentModule;
      const inkTick = document.getElementById('vh-nav-ink-tick');
      const threadWrap = document.getElementById('vh-nav-thread-wrap');
      const targetLink = document.getElementById('nav-link-' + modId);
      if (!inkTick || !threadWrap || !targetLink) return;

      // Check if item is inside thread wrap
      if (threadWrap.contains(targetLink)) {
        const wrapRect = threadWrap.getBoundingClientRect();
        const linkRect = targetLink.getBoundingClientRect();
        const top = (linkRect.top - wrapRect.top) + (linkRect.height / 2) - 8;
        inkTick.style.top = top + 'px';
        inkTick.style.opacity = '1';
      } else {
        inkTick.style.opacity = '0';
      }
    },

    /**
     * Single Dark Tooltip that springs from row to row on slim rail
     */
    initTooltips: function () {
      const tooltip = document.getElementById('vh-sidebar-spring-tooltip');
      if (!tooltip) return;

      const self = this;
      document.querySelectorAll('.admin-sidebar-link, #vh-fold-btn, .admin-sidebar-group-btn, .vh-account-row').forEach(function (el) {
        el.addEventListener('mouseenter', function () {
          if (!self.isSidebarFolded) return;
          const title = el.getAttribute('data-title') || el.getAttribute('aria-label');
          const note = el.getAttribute('data-note') || '';
          if (!title) return;

          tooltip.innerHTML = `
            <div class="vh-sidebar-spring-tooltip-title">${window.VH.utils.escapeHTML(title)}</div>
            ${note ? `<div class="vh-sidebar-spring-tooltip-desc">${window.VH.utils.escapeHTML(note)}</div>` : ''}
          `;
          tooltip.classList.add('is-visible');

          const rect = el.getBoundingClientRect();
          const tipRect = tooltip.getBoundingClientRect();
          const top = rect.top + (rect.height / 2) - (tipRect.height / 2);
          const left = rect.right + 12;

          tooltip.style.top = Math.max(10, top) + 'px';
          tooltip.style.left = left + 'px';
        });

        el.addEventListener('mouseleave', function () {
          tooltip.classList.remove('is-visible');
        });
      });
    },

    /**
     * Gliding Hover Pill that follows pointer over rows
     */
    initHoverPill: function () {
      const container = document.getElementById('admin-nav-list-container');
      const hoverPill = document.getElementById('vh-nav-hover-pill');
      if (!container || !hoverPill) return;

      const self = this;
      container.addEventListener('mousemove', function (e) {
        const link = e.target.closest('.admin-sidebar-link, .admin-sidebar-group-btn');
        if (!link) {
          hoverPill.style.opacity = '0';
          return;
        }

        const linkRect = link.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const top = linkRect.top - containerRect.top;

        hoverPill.style.top = top + 'px';
        hoverPill.style.height = link.offsetHeight + 'px';

        if (self.isSidebarFolded) {
          hoverPill.style.left = '0px';
          hoverPill.style.width = '40px';
        } else {
          hoverPill.style.left = '0px';
          hoverPill.style.width = '100%';
        }
        hoverPill.style.opacity = '1';
      });

      container.addEventListener('mouseleave', function () {
        hoverPill.style.opacity = '0';
      });
    },

    /**
     * Accessible Keyboard Navigation (Arrow Keys navigate rows)
     */
    initKeyboardNav: function () {
      const self = this;
      window.addEventListener('keydown', function (e) {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const links = Array.from(document.querySelectorAll('.admin-sidebar-link'));
          if (!links.length) return;

          const currentIndex = links.findIndex(l => l.getAttribute('id') === 'nav-link-' + currentModule);
          let nextIndex = currentIndex;

          if (e.key === 'ArrowDown') {
            nextIndex = (currentIndex + 1) % links.length;
          } else if (e.key === 'ArrowUp') {
            nextIndex = (currentIndex - 1 + links.length) % links.length;
          }

          const nextLink = links[nextIndex];
          if (nextLink) {
            e.preventDefault();
            const modId = nextLink.getAttribute('href').replace('#', '');
            self.switchModule(modId);
            nextLink.focus();
          }
        }
      });
    },

    /**
     * Hash routing synchronization
     */
    bindHashRouting: function () {
      const self = this;
      window.addEventListener('hashchange', function () {
        const hash = (window.location.hash || '').replace('#', '').trim();
        if (hash) {
          self.switchModule(hash);
        }
      });

      const initialHash = (window.location.hash || '').replace('#', '').trim();
      if (initialHash && MODULES.some(m => m.id === initialHash)) {
        this.switchModule(initialHash);
      }
    },

    /**
     * Switches the active module in the workspace
     */
    switchModule: function (moduleId) {
      const mod = MODULES.find(m => m.id === moduleId) || MODULES[0];
      currentModule = mod.id;

      // Update active nav styles
      document.querySelectorAll('.admin-sidebar-link').forEach(link => {
        link.classList.remove('is-active', 'bg-vh-dark', 'text-white');
        link.setAttribute('aria-current', 'false');
      });

      const activeLink = document.getElementById('nav-link-' + mod.id);
      if (activeLink) {
        activeLink.classList.add('is-active');
        activeLink.setAttribute('aria-current', 'page');
      }

      // Update mobile bottom bar active item
      document.querySelectorAll('.vh-mobile-nav-item').forEach(mLink => {
        mLink.classList.remove('is-active');
      });
      const activeMobileLink = document.getElementById('mobile-nav-link-' + mod.id);
      if (activeMobileLink) {
        activeMobileLink.classList.add('is-active');
      }

      // Ensure threaded group is open if navigating to group child
      if (mod.inGroup && !this.isGroupOpen) {
        this.toggleGroup('roster');
      }

      // Glide active pill
      this.updateActivePill(mod.id);

      // Update Workspace Top Header
      const titleEl = document.getElementById('workspace-title');
      const descEl = document.getElementById('workspace-desc');
      if (titleEl) titleEl.textContent = mod.label;
      if (descEl) descEl.textContent = mod.desc;

      if (typeof this.refreshSidebarBadges === 'function') {
        this.refreshSidebarBadges();
      }

      this.loadModule(mod.id);
    },

    /**
     * Loads the view for a given module ID into the workspace
     */
    loadModule: function (moduleId) {
      const mount = document.getElementById('admin-main-mount');
      if (!mount) return;

      mount.classList.remove('vh-fade-slide-in');
      if (typeof mount.offsetWidth === 'number') { void mount.offsetWidth; }
      mount.classList.add('vh-fade-slide-in');

      if (moduleId === 'analytics') {
        this.renderAnalyticsView(mount);
      } else if (window.VH.adminModules && typeof window.VH.adminModules[moduleId] === 'function') {
        window.VH.adminModules[moduleId](mount);
      } else {
        this.renderModulePlaceholder(mount, moduleId);
      }
    },

    /**
     * Motion Brew Save Button Animation (Saving Spinner -> Saved Checkmark)
     */
    animateSaveButton: function (btnEl, onComplete) {
      if (!btnEl) {
        if (typeof onComplete === 'function') onComplete();
        return;
      }
      if (btnEl.dataset.animating === 'true') return;
      btnEl.dataset.animating = 'true';
      btnEl.disabled = true;
      btnEl.classList.add('vh-save-btn', 'is-saving');
      btnEl.innerHTML = '<span class="vh-btn-spinner"></span><span>Saving...</span>';

      setTimeout(function () {
        btnEl.classList.remove('is-saving');
        btnEl.classList.add('is-saved');
        btnEl.innerHTML = '<svg class="vh-btn-check" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg><span>Saved!</span>';

        setTimeout(function () {
          btnEl.dataset.animating = 'false';
          if (typeof onComplete === 'function') onComplete();
        }, 420);
      }, 360);
    },

    /**
     * Opens Animated CRUD / Step-by-Step Modal
     */
    openCrudModal: function (options) {
      this.closeCrudModal();
      const opts = options || {};
      const backdrop = document.createElement('div');
      backdrop.id = 'vh-crud-modal-backdrop';
      backdrop.className = 'vh-anim-modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      backdrop.innerHTML = `
        <div class="vh-anim-modal-card">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; padding-bottom:16px; margin-bottom:20px; border-bottom:1px solid #EEF2EF;">
            <div>
              ${opts.badge ? `<span class="vh-pill-tag vh-pill-tag--green" style="margin-bottom:8px;">${window.VH.utils.escapeHTML(opts.badge)}</span>` : ''}
              <h2 class="text-2xl font-serif font-bold text-vh-dark" style="margin:4px 0 0 0;">${window.VH.utils.escapeHTML(opts.title || 'Manage Record')}</h2>
              ${opts.subtitle ? `<p class="text-xs text-vh-muted" style="margin-top:4px;">${window.VH.utils.escapeHTML(opts.subtitle)}</p>` : ''}
            </div>
            <button type="button" class="vh-cat-modal-close" id="vh-crud-modal-close" aria-label="Close modal">✕</button>
          </div>
          <div id="vh-crud-modal-body">${opts.bodyHtml || ''}</div>
        </div>
      `;

      const self = this;
      function handleKey(e) {
        if (e.key === 'Escape') {
          self.closeCrudModal();
          window.removeEventListener('keydown', handleKey);
        }
      }
      window.addEventListener('keydown', handleKey);
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) {
          self.closeCrudModal();
          window.removeEventListener('keydown', handleKey);
        }
      });

      document.body.appendChild(backdrop);
      const closeBtn = backdrop.querySelector('#vh-crud-modal-close');
      if (closeBtn) {
        closeBtn.onclick = function () {
          self.closeCrudModal();
          window.removeEventListener('keydown', handleKey);
        };
      }

      if (typeof opts.onMount === 'function') {
        opts.onMount(backdrop);
      }
    },

    closeCrudModal: function () {
      const existing = document.getElementById('vh-crud-modal-backdrop');
      if (existing && typeof existing.remove === 'function') {
        existing.remove();
      } else if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    },

    showChartTooltip: function (e, title, detail) {
      const tip = document.getElementById('vh-chart-tooltip');
      if (!tip) return;
      tip.innerHTML = `
        <div style="font-weight:800; color:#FFFFFF;">${window.VH.utils.escapeHTML(title)}</div>
        <div style="font-size:10px; color:#A3B8AD; margin-top:2px;">${window.VH.utils.escapeHTML(detail)}</div>
      `;
      tip.classList.add('is-visible');
      const x = (e && e.clientX) ? e.clientX + 14 : 200;
      const y = (e && e.clientY) ? e.clientY - 46 : 200;
      tip.style.left = Math.min(x, (typeof window.innerWidth === 'number' ? window.innerWidth - 200 : x)) + 'px';
      tip.style.top = Math.max(12, y) + 'px';
    },

    hideChartTooltip: function () {
      const tip = document.getElementById('vh-chart-tooltip');
      if (tip) tip.classList.remove('is-visible');
    },

    /**
     * Renders mechanical 0-9 odometer digit columns
     */
    renderOdometerHtml: function (valStr) {
      const chars = String(valStr || '0').split('');
      return `<span class="vh-odometer">${chars.map(ch => {
        if (!/^\d$/.test(ch)) return `<span>${window.VH.utils.escapeHTML(ch)}</span>`;
        const d = parseInt(ch, 10);
        return `<span class="vh-odometer-digit-wrap"><span class="vh-odometer-col" style="transform:translateY(-${d}em);"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></span></span>`;
      }).join('')}</span>`;
    },

    switchRangeSpan: function (span, btnEl) {
      const st = this._analyticsState;
      if (!st) return;
      st.rangeSpan = span;
      const wrap = document.getElementById('mb-range-switch');
      const pill = document.getElementById('mb-range-switch-pill');
      if (wrap && btnEl) {
        wrap.querySelectorAll('.vh-mb-switch-btn').forEach(b => b.classList.remove('is-active'));
        btnEl.classList.add('is-active');
        if (pill) {
          pill.style.left = btnEl.offsetLeft + 'px';
          pill.style.width = btnEl.offsetWidth + 'px';
        }
      }
      const cap = document.getElementById('mb-range-caption');
      if (cap) {
        cap.textContent = span === '7D'
          ? `Across ${st.categoriesCount} athletic disciplines (7D view)`
          : (span === '15D' ? `Across ${st.categoriesCount} disciplines • 15-day readiness` : `Across ${st.categoriesCount} disciplines • 30-day season`);
      }
    },

    hoverRangeCol: function (idx) {
      const st = this._analyticsState;
      if (!st || !st.rangeCols[idx]) return;
      const col = st.rangeCols[idx];
      const stage = document.getElementById('mb-range-stage');
      if (stage) {
        stage.classList.add('has-hover');
        stage.querySelectorAll('.vh-range-col-btn').forEach((b, i) => b.classList.toggle('is-hovered', i === idx));
      }
      const head = document.getElementById('mb-range-headline');
      const cap = document.getElementById('mb-range-caption');
      const low = document.getElementById('mb-range-low');
      const avg = document.getElementById('mb-range-avg');
      const peak = document.getElementById('mb-range-peak');
      if (head) head.innerHTML = this.renderOdometerHtml(`${col.low} to ${col.high}`);
      if (cap) cap.textContent = `${col.fullLabel} • ${col.avg}% cleared`;
      if (low) low.textContent = col.low;
      if (avg) avg.textContent = `${col.avg}%`;
      if (peak) peak.textContent = col.high;
    },

    leaveRangeCol: function () {
      const st = this._analyticsState;
      if (!st) return;
      const stage = document.getElementById('mb-range-stage');
      if (stage) {
        stage.classList.remove('has-hover');
        stage.querySelectorAll('.vh-range-col-btn').forEach(b => b.classList.remove('is-hovered'));
      }
      const head = document.getElementById('mb-range-headline');
      const cap = document.getElementById('mb-range-caption');
      const low = document.getElementById('mb-range-low');
      const avg = document.getElementById('mb-range-avg');
      const peak = document.getElementById('mb-range-peak');
      if (head) head.innerHTML = this.renderOdometerHtml(String(st.athletesCount));
      if (cap) cap.textContent = `Across ${st.categoriesCount} athletic disciplines`;
      if (low) low.textContent = st.minRoster;
      if (avg) avg.textContent = st.avgRoster;
      if (peak) peak.textContent = st.maxRoster;
    },

    switchUsageTab: function (tab, btnEl) {
      const st = this._analyticsState;
      if (!st) return;
      st.usageTab = tab;
      const wrap = document.getElementById('mb-usage-tabs');
      const pill = document.getElementById('mb-usage-pill');
      if (wrap && btnEl) {
        wrap.querySelectorAll('.vh-mb-switch-btn').forEach(b => b.classList.remove('is-active'));
        btnEl.classList.add('is-active');
        if (pill) {
          pill.style.left = btnEl.offsetLeft + 'px';
          pill.style.width = btnEl.offsetWidth + 'px';
        }
      }
      const pctEl = document.getElementById('mb-usage-pct');
      const unitEl = document.getElementById('mb-usage-unit');
      const capEl = document.getElementById('mb-usage-caption');
      const svgEl = document.getElementById('mb-usage-svg');
      let val = st.upcomingGames;
      let pctShare = st.totalGames > 0 ? Math.round((st.upcomingGames / st.totalGames) * 100) : 0;
      let unit = 'Scheduled';
      let cap = `Upcoming ${st.upcomingGames} / ${st.totalGames} official varsity matches`;
      if (tab === 'clearance') {
        val = st.clearanceRate;
        pctShare = st.clearanceRate;
        unit = '% Cleared';
        cap = `${st.clearedCount} / ${st.athletesCount} student-athletes verified`;
      } else if (tab === 'teams') {
        val = st.categoriesCount;
        pctShare = 100;
        unit = 'Teams';
        cap = `${st.categoriesCount} active intercollegiate sports`;
      }
      if (pctEl) pctEl.innerHTML = this.renderOdometerHtml(String(val));
      if (unitEl) unitEl.textContent = unit;
      if (capEl) capEl.textContent = cap;
      if (svgEl) {
        const segs = svgEl.querySelectorAll('.vh-usage-seg');
        const litCount = Math.round((pctShare / 100) * segs.length);
        const huePalette = ['#0e8140', '#18934b', '#25a656', '#38b863', '#52C872', '#6bd384', '#86dc98', '#a3e4ae', '#f59e0b', '#ef4444'];
        segs.forEach((seg, i) => {
          const isLit = i < litCount;
          seg.classList.toggle('is-lit', isLit);
          const colorIdx = Math.min(huePalette.length - 1, Math.floor((i / segs.length) * (pctShare > 80 ? huePalette.length : 6)));
          seg.setAttribute('stroke', isLit ? huePalette[colorIdx] : '#EEF2EF');
        });
      }
    },

    hoverGrowthCp: function (idx) {
      const st = this._analyticsState;
      if (!st || !st.growthCheckpoints[idx]) return;
      const cp = st.growthCheckpoints[idx];
      const stage = document.getElementById('mb-growth-stage');
      if (stage) {
        stage.classList.add('has-hover');
        stage.querySelectorAll('.vh-growth-checkpoint').forEach((b, i) => b.classList.toggle('is-hovered', i === idx));
      }
      const head = document.getElementById('mb-growth-headline');
      const cap = document.getElementById('mb-growth-caption');
      if (head) head.innerHTML = this.renderOdometerHtml(String(cp.cleared));
      if (cap) cap.textContent = `${cp.label}: ${cp.cleared} of ${cp.value} cleared (${cp.pct}%)`;
    },

    leaveGrowthCp: function () {
      const st = this._analyticsState;
      if (!st) return;
      const stage = document.getElementById('mb-growth-stage');
      if (stage) {
        stage.classList.remove('has-hover');
        stage.querySelectorAll('.vh-growth-checkpoint').forEach(b => b.classList.remove('is-hovered'));
      }
      const head = document.getElementById('mb-growth-headline');
      const cap = document.getElementById('mb-growth-caption');
      if (head) head.innerHTML = this.renderOdometerHtml(String(st.injuredCount));
      if (cap) cap.textContent = `${st.expiredCount} clearances need renewal across ${st.categoriesCount} sports`;
    },

    /**
     * Renders Analytics & Overview KPI Dashboard with Active Hover Analytical Graphs
     */
    renderAnalyticsView: function (mount) {
      const athletes = window.VH.records.athletes.list();
      const categories = window.VH.records.categories.list();
      const games = window.VH.records.games.list();

      // Compute live clearance stats
      let clearedCount = 0;
      let injuredCount = 0;
      let expiredCount = 0;
      const today = new Date().toISOString().split('T')[0];

      athletes.forEach(a => {
        const clr = window.VH.services.clearance.getClearance(a, today);
        if (clr.isCleared) clearedCount++;
        if (clr.status === 'Injured') injuredCount++;
        if (clr.status === 'Expired') expiredCount++;
      });

      const clearanceRate = athletes.length > 0 ? Math.round((clearedCount / athletes.length) * 100) : 0;
      const upcomingGames = games.filter(g => g.status === 'Scheduled').length;
      const completedGames = games.filter(g => g.status === 'Completed').length;

      // Per-category stats for interactive charts
      const catStats = categories.map(cat => {
        const catAthletes = athletes.filter(a => a.categoryId === cat.id);
        const catCleared = catAthletes.filter(a => window.VH.services.clearance.getClearance(a, today).isCleared).length;
        const catGames = games.filter(g => g.categoryId === cat.id).length;
        const pct = catAthletes.length > 0 ? Math.round((catCleared / catAthletes.length) * 100) : 0;
        const shortCode = (cat.code || cat.name.slice(0, 3)).toUpperCase();
        return { cat, total: catAthletes.length, cleared: catCleared, games: catGames, pct, shortCode };
      });
      const maxBarTotal = Math.max(1, ...catStats.map(s => s.total));

      // Donut SVG math (r=54, circumference = 2 * pi * 54 = 339.29)
      const totalHealth = Math.max(1, athletes.length);
      const circ = 339.29;
      const clearedLen = (clearedCount / totalHealth) * circ;
      const injuredLen = (injuredCount / totalHealth) * circ;
      const otherCount = Math.max(0, athletes.length - clearedCount - injuredCount);
      const otherLen = (otherCount / totalHealth) * circ;

      // Sparkline SVG points across categories
      const sparkW = 460;
      const sparkH = 110;
      const sparkPoints = catStats.map((s, idx) => {
        const x = catStats.length > 1 ? 24 + (idx * ((sparkW - 48) / (catStats.length - 1))) : sparkW / 2;
        const y = sparkH - 20 - ((s.pct / 100) * (sparkH - 40));
        return { x: Math.round(x), y: Math.round(y), label: s.cat.name, pct: s.pct, total: s.total, games: s.games };
      });
      const sparkPathD = sparkPoints.length
        ? sparkPoints.map((p, i) => (i === 0 ? 'M ' : 'L ') + p.x + ' ' + p.y).join(' ')
        : 'M 24 60 L 436 60';

      // Store live analytics state for interactive Motion Brew cards
      const rangeCols = catStats.map(s => ({
        label: s.shortCode,
        fullLabel: s.cat.name,
        low: s.cleared,
        high: Math.max(s.total, s.cleared),
        avg: s.pct,
        games: s.games
      }));
      const minRoster = rangeCols.length ? Math.min(...rangeCols.map(c => c.low)) : 0;
      const maxRoster = rangeCols.length ? Math.max(...rangeCols.map(c => c.high)) : 0;
      const rangeScaleMax = Math.max(1, maxRoster);
      const avgRoster = rangeCols.length ? Math.round(athletes.length / rangeCols.length) : 0;
      const avgPctPos = rangeScaleMax > 0 ? Math.max(10, Math.min(88, Math.round((avgRoster / rangeScaleMax) * 100))) : 50;

      this._analyticsState = {
        athletesCount: athletes.length,
        categoriesCount: categories.length,
        clearedCount: clearedCount,
        injuredCount: injuredCount,
        expiredCount: expiredCount,
        clearanceRate: clearanceRate,
        upcomingGames: upcomingGames,
        completedGames: completedGames,
        totalGames: games.length,
        rangeSpan: '7D',
        rangeCols: rangeCols,
        minRoster: minRoster,
        maxRoster: maxRoster,
        avgRoster: avgRoster,
        usageTab: 'fixtures',
        growthCheckpoints: catStats.map((s, idx) => ({
          label: s.cat.name,
          short: s.shortCode,
          value: s.total,
          cleared: s.cleared,
          pct: s.pct,
          xPct: catStats.length > 1 ? 12 + Math.round((idx / (catStats.length - 1)) * 76) : 50
        }))
      };

      // QuotaGauge 270-deg radial ticks (36 ticks from -135deg to +135deg, centered at 105, 96)
      const totalTicks = 36;
      const litTicksCount = Math.round((clearanceRate / 100) * totalTicks);
      const qCx = 105;
      const qCy = 96;
      let quotaTicksSvg = '';
      for (let i = 0; i < totalTicks; i++) {
        const deg = -135 + (i * (270 / (totalTicks - 1))) - 90;
        const rad = deg * (Math.PI / 180);
        const isLit = i < litTicksCount;
        const isTip = i === Math.max(0, litTicksCount - 1) && litTicksCount > 0;
        const rIn = 64;
        const rOut = isTip ? 84 : (isLit ? 80 : 76);
        const x1 = (qCx + rIn * Math.cos(rad)).toFixed(2);
        const y1 = (qCy + rIn * Math.sin(rad)).toFixed(2);
        const x2 = (qCx + rOut * Math.cos(rad)).toFixed(2);
        const y2 = (qCy + rOut * Math.sin(rad)).toFixed(2);
        quotaTicksSvg += `<line class="vh-quota-tick ${isLit ? 'is-lit' : ''} ${isTip ? 'is-tip' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"></line>`;
      }

      // UsageRing 18 segmented SVG arc paths (centered at 86, 86, r=66)
      const ringSegs = 18;
      const totalGamesCount = Math.max(1, games.length);
      const fixturesShare = Math.round((upcomingGames / totalGamesCount) * 100);
      const litSegs = Math.round((fixturesShare / 100) * ringSegs);
      const uCx = 86;
      const uCy = 86;
      const uR = 66;
      const stepDeg = 360 / ringSegs;
      const arcSpanDeg = stepDeg - 8; // 8deg gap for round caps
      const huePalette = ['#0e8140', '#18934b', '#25a656', '#38b863', '#52C872', '#6bd384', '#86dc98', '#a3e4ae', '#f59e0b', '#ef4444'];
      let usageSegsSvg = '';
      for (let i = 0; i < ringSegs; i++) {
        const startDeg = -90 + (i * stepDeg) + 4;
        const endDeg = startDeg + arcSpanDeg;
        const a1 = startDeg * (Math.PI / 180);
        const a2 = endDeg * (Math.PI / 180);
        const x1 = (uCx + uR * Math.cos(a1)).toFixed(2);
        const y1 = (uCy + uR * Math.sin(a1)).toFixed(2);
        const x2 = (uCx + uR * Math.cos(a2)).toFixed(2);
        const y2 = (uCy + uR * Math.sin(a2)).toFixed(2);
        const isLit = i < litSegs;
        const colorIdx = Math.min(huePalette.length - 1, Math.floor((i / ringSegs) * (fixturesShare > 80 ? huePalette.length : 6)));
        const strokeColor = isLit ? huePalette[colorIdx] : '#EEF2EF';
        usageSegsSvg += `<path class="vh-usage-seg ${isLit ? 'is-lit' : ''}" d="M ${x1} ${y1} A ${uR} ${uR} 0 0 1 ${x2} ${y2}" stroke="${strokeColor}"></path>`;
      }

      mount.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:20px;">
          
          <!-- Motion Brew 2x2 Analytics Cards Grid (RangeChart, QuotaGauge, UsageRing, GrowthStream) -->
          <div class="vh-mb-analytics-grid">
            
            <!-- 1. RangeChart: Active Roster Size -->
            <div class="vh-mb-card" id="mb-range-card">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-vh-muted">Active Roster Size</span>
                  <div class="flex items-baseline gap-2 mt-1">
                    <span class="text-3xl font-serif font-bold text-vh-dark" id="mb-range-headline">${this.renderOdometerHtml(String(athletes.length))}</span>
                    <span class="text-xs font-bold text-[#0e8140]">athletes</span>
                  </div>
                  <p class="text-xs text-vh-muted mt-0.5" id="mb-range-caption">Across ${categories.length} athletic disciplines</p>
                </div>
                <div class="vh-mb-switch" id="mb-range-switch" role="tablist" aria-label="Roster range span">
                  <div class="vh-mb-switch-pill" id="mb-range-switch-pill" style="left:3px; width:34px;"></div>
                  <button type="button" class="vh-mb-switch-btn is-active" onclick="window.VH.admin.switchRangeSpan('7D', this)">7D</button>
                  <button type="button" class="vh-mb-switch-btn" onclick="window.VH.admin.switchRangeSpan('15D', this)">15D</button>
                  <button type="button" class="vh-mb-switch-btn" onclick="window.VH.admin.switchRangeSpan('30D', this)">30D</button>
                </div>
              </div>

              <div class="vh-range-stage" id="mb-range-stage" onmouseleave="window.VH.admin.leaveRangeCol()">
                <div class="vh-range-avg-line" style="top:${100 - avgPctPos}%;">
                  <span class="vh-range-avg-tag">Avg ${avgRoster}</span>
                </div>
                ${rangeCols.map((col, idx) => {
        const highPct = col.high > 0 ? Math.max(18, Math.round((col.high / rangeScaleMax) * 90)) : 8;
        const lowPct = col.low > 0 ? Math.max(4, Math.round((col.low / rangeScaleMax) * 40)) : 4;
        const pillH = Math.max(10, highPct - lowPct);
        return `
                    <button 
                      type="button" 
                      class="vh-range-col-btn" 
                      data-range-idx="${idx}"
                      aria-label="${window.VH.utils.escapeHTML(col.fullLabel)}: ${col.low} cleared of ${col.high} total"
                      onmouseenter="window.VH.admin.hoverRangeCol(${idx})"
                      onfocus="window.VH.admin.hoverRangeCol(${idx})"
                      onblur="window.VH.admin.leaveRangeCol()"
                    >
                      <div class="vh-range-track">
                        <div class="vh-range-pill" style="bottom:${lowPct}%; height:${pillH}%;">
                          <span class="vh-range-dot" style="top:3px;"></span>
                          <span class="vh-range-dot" style="bottom:3px;"></span>
                        </div>
                      </div>
                      <span class="vh-range-day-lbl">${window.VH.utils.escapeHTML(col.label)}</span>
                    </button>
                  `;
      }).join('')}
              </div>

              <div class="vh-range-stats-tiles">
                <div class="vh-range-stat-tile">
                  <div class="text-[10px] font-bold uppercase text-vh-muted">Lowest</div>
                  <div class="text-sm font-serif font-bold text-vh-dark mt-0.5" id="mb-range-low">${minRoster}</div>
                </div>
                <div class="vh-range-stat-tile">
                  <div class="text-[10px] font-bold uppercase text-vh-muted">Average</div>
                  <div class="text-sm font-serif font-bold text-vh-dark mt-0.5" id="mb-range-avg">${avgRoster}</div>
                </div>
                <div class="vh-range-stat-tile">
                  <div class="text-[10px] font-bold uppercase text-vh-muted">Peak</div>
                  <div class="text-sm font-serif font-bold text-vh-dark mt-0.5" id="mb-range-peak">${maxRoster}</div>
                </div>
              </div>

              <button type="button" class="vh-range-full-btn" onclick="window.VH.admin.switchModule('people')">
                <span>Full stats</span>
                <span class="vh-arrow-slide">→</span>
              </button>
            </div>

            <!-- 2. QuotaGauge: Medical Clearance Rate -->
            <div class="vh-mb-card" id="mb-quota-card" aria-label="Medical Clearance Rate ${clearanceRate}%, ${clearedCount} of ${athletes.length} verified">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-vh-muted">Medical Clearance Rate</span>
                  <h3 class="text-lg font-serif font-bold text-vh-dark mt-0.5">Verification Quota</h3>
                </div>
                <span class="vh-pill-tag vh-pill-tag--green">${clearedCount}/${athletes.length} VERIFIED</span>
              </div>

              <div class="vh-quota-gauge-wrap">
                <svg viewBox="0 0 210 168" style="width:210px; height:168px; display:block; overflow:visible;">
                  ${quotaTicksSvg}
                </svg>
                <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; padding-top:18px;">
                  <div class="vh-quota-bolt-circle">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  </div>
                  <div class="text-3xl font-serif font-bold text-vh-dark mt-2">${this.renderOdometerHtml(String(clearanceRate))}%</div>
                </div>
              </div>

              <div class="vh-quota-caption-swap">
                <div class="vh-quota-cap-default">
                  <div class="text-xs font-bold text-vh-dark">${clearanceRate}% of varsity roster cleared</div>
                  <div class="text-[11px] text-vh-muted">${clearedCount} of ${athletes.length} fully verified</div>
                </div>
                <div class="vh-quota-cap-hover">
                  <div class="text-xs font-bold text-[#0e8140]">${Math.max(0, athletes.length - clearedCount)} remaining to full clearance</div>
                  <div class="text-[11px] text-vh-muted">${expiredCount} clearances need renewal</div>
                </div>
              </div>
            </div>

            <!-- 3. UsageRing: Upcoming Competitions & Utilization -->
            <div class="vh-mb-card" id="mb-usage-card">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-vh-muted">Upcoming Competitions</span>
                  <h3 class="text-lg font-serif font-bold text-vh-dark mt-0.5">Calendar & Share</h3>
                </div>
                <div class="vh-mb-switch" id="mb-usage-tabs" role="tablist" aria-label="Usage resource tabs">
                  <div class="vh-mb-switch-pill" id="mb-usage-pill" style="left:3px; width:58px;"></div>
                  <button type="button" class="vh-mb-switch-btn is-active" onclick="window.VH.admin.switchUsageTab('fixtures', this)">Fixtures</button>
                  <button type="button" class="vh-mb-switch-btn" onclick="window.VH.admin.switchUsageTab('clearance', this)">Cleared</button>
                  <button type="button" class="vh-mb-switch-btn" onclick="window.VH.admin.switchUsageTab('teams', this)">Teams</button>
                </div>
              </div>

              <div class="vh-usage-ring-wrap">
                <svg viewBox="0 0 172 172" style="width:172px; height:172px; display:block;" id="mb-usage-svg">
                  ${usageSegsSvg}
                </svg>
                <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                  <div class="text-3xl font-serif font-bold text-vh-dark" id="mb-usage-pct">${this.renderOdometerHtml(String(upcomingGames))}</div>
                  <div class="text-[10px] font-bold uppercase tracking-wider text-vh-muted mt-0.5" id="mb-usage-unit">Scheduled</div>
                </div>
              </div>

              <div style="text-align:center;">
                <div class="text-xs font-bold text-vh-dark" id="mb-usage-caption">Upcoming ${upcomingGames} / ${games.length} official varsity matches</div>
                <div class="text-[11px] text-vh-muted mt-0.5">${completedGames} completed on official varsity calendar</div>
              </div>
            </div>

            <!-- 4. GrowthStream: Injured Reserve & Readiness Stream -->
            <div class="vh-mb-card" id="mb-growth-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-vh-muted">Injured Reserve</span>
                  <div style="display:flex; align-items:center; gap:10px; margin-top:4px;">
                    <span class="text-3xl font-serif font-bold text-vh-dark" id="mb-growth-headline">${this.renderOdometerHtml(String(injuredCount))}</span>
                    <span class="vh-pill-tag vh-pill-tag--green" style="font-size:10px;">
                      <span>↗</span>
                      <span>${expiredCount} renewal</span>
                    </span>
                  </div>
                  <p class="text-xs text-vh-muted mt-1" id="mb-growth-caption">${expiredCount} clearances need renewal across ${categories.length} sports</p>
                </div>
                <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="padding:6px 12px; font-size:11px;" onclick="window.VH.admin.switchModule('people')">
                  Audit →
                </button>
              </div>

              <div class="vh-growth-stage" id="mb-growth-stage" onmouseleave="window.VH.admin.leaveGrowthCp()">
                <svg viewBox="0 0 400 130" preserveAspectRatio="none" style="width:100%; height:100%; overflow:visible;">
                  <g class="vh-growth-band-reveal">
                    <path d="M 0 112 C 90 108, 150 86, 220 68 C 290 50, 340 28, 400 18 L 400 126 L 0 126 Z" fill="rgba(82, 200, 114, 0.16)"></path>
                    <path d="M 0 116 C 90 114, 150 96, 220 82 C 290 68, 340 48, 400 38 L 400 126 L 0 126 Z" fill="rgba(14, 129, 64, 0.22)"></path>
                    <path d="M 0 120 C 90 119, 150 106, 220 96 C 290 86, 340 70, 400 60 L 400 126 L 0 126 Z" fill="rgba(14, 129, 64, 0.34)"></path>
                  </g>
                </svg>

                ${this._analyticsState.growthCheckpoints.map((cp, idx) => `
                  <button 
                    type="button" 
                    class="vh-growth-checkpoint" 
                    data-cp-idx="${idx}"
                    style="left:${cp.xPct}%;"
                    aria-label="${window.VH.utils.escapeHTML(cp.label)}: ${cp.cleared}/${cp.value} cleared"
                    onmouseenter="window.VH.admin.hoverGrowthCp(${idx})"
                    onfocus="window.VH.admin.hoverGrowthCp(${idx})"
                    onblur="window.VH.admin.leaveGrowthCp()"
                  >
                    <span class="vh-growth-cp-pill">${cp.short} ${cp.cleared}/${cp.value}</span>
                    <span class="vh-growth-cp-line"></span>
                  </button>
                `).join('')}
              </div>
            </div>

          </div>

          <!-- Active Hover Animated Analytical Graphs Row -->
          <div class="vh-analytics-charts-grid">
            
            <!-- Graph 1: Interactive Discipline Roster & Clearance Bar Chart -->
            <div class="vh-chart-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:8px;">
                <div>
                  <span class="vh-pill-tag vh-pill-tag--green">LIVE ANALYTICS</span>
                  <h3 class="text-xl font-serif font-bold text-vh-dark" style="margin-top:8px;">Roster & Clearance by Sport</h3>
                </div>
                <div style="display:flex; align-items:center; gap:12px; font-size:11px; font-weight:700; color:#64746B;">
                  <span style="display:inline-flex; align-items:center; gap:5px;"><span style="width:8px; height:8px; border-radius:2px; background:#52C872;"></span>Cleared</span>
                  <span style="display:inline-flex; align-items:center; gap:5px;"><span style="width:8px; height:8px; border-radius:2px; background:#1E2E26;"></span>Total</span>
                </div>
              </div>

              <div class="vh-bar-chart-stage" id="vh-analytics-bar-chart">
                ${catStats.map(s => {
        const totalH = Math.max(14, Math.round((s.total / maxBarTotal) * 148));
        const clearedH = s.total > 0 ? Math.round((s.cleared / s.total) * totalH) : 0;
        return `
                    <div 
                      class="vh-bar-col"
                      onmousemove="window.VH.admin.showChartTooltip(event, '${window.VH.utils.escapeHTML(s.cat.name)}', '${s.cleared}/${s.total} Cleared (${s.pct}%) • ${s.games} Matches')"
                      onmouseleave="window.VH.admin.hideChartTooltip()"
                      onclick="window.VH.admin.switchModule('people')"
                    >
                      <div style="font-size:10px; font-weight:800; color:#1E2E26; margin-bottom:4px;">${s.total}</div>
                      <div class="vh-bar-track">
                        <div class="vh-bar-fill-total" style="height:${totalH}px;">
                          <div class="vh-bar-fill-cleared" style="height:${clearedH}px;"></div>
                        </div>
                      </div>
                      <span class="vh-bar-label">${window.VH.utils.escapeHTML(s.shortCode)}</span>
                    </div>
                  `;
      }).join('')}
              </div>
            </div>

            <!-- Graph 2: Interactive Medical Clearance Ratio Donut Chart -->
            <div class="vh-chart-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                <div>
                  <span class="vh-pill-tag">READINESS RATIO</span>
                  <h3 class="text-xl font-serif font-bold text-vh-dark" style="margin-top:8px;">Medical Clearance Health</h3>
                </div>
              </div>

              <div class="vh-donut-wrap">
                <div style="position:relative; width:156px; height:156px; flex-shrink:0;">
                  <svg class="vh-donut-svg" viewBox="0 0 140 140">
                    <circle cx="70" cy="70" r="54" fill="none" stroke="#F0F3F1" stroke-width="18"></circle>
                    <circle 
                      class="vh-donut-segment" 
                      cx="70" cy="70" r="54" 
                      stroke="#52C872" 
                      stroke-dasharray="${clearedLen} ${circ}" 
                      stroke-dashoffset="0"
                      onmousemove="window.VH.admin.showChartTooltip(event, 'Cleared Athletes', '${clearedCount} athletes (${clearanceRate}%) eligible for play')"
                      onmouseleave="window.VH.admin.hideChartTooltip()"
                    ></circle>
                    <circle 
                      class="vh-donut-segment" 
                      cx="70" cy="70" r="54" 
                      stroke="#D93829" 
                      stroke-dasharray="${injuredLen} ${circ}" 
                      stroke-dashoffset="${-clearedLen}"
                      onmousemove="window.VH.admin.showChartTooltip(event, 'Injured Reserve', '${injuredCount} athletes currently on medical hold')"
                      onmouseleave="window.VH.admin.hideChartTooltip()"
                    ></circle>
                    ${otherCount > 0 ? `
                    <circle 
                      class="vh-donut-segment" 
                      cx="70" cy="70" r="54" 
                      stroke="#F59E0B" 
                      stroke-dasharray="${otherLen} ${circ}" 
                      stroke-dashoffset="${-(clearedLen + injuredLen)}"
                      onmousemove="window.VH.admin.showChartTooltip(event, 'Expired / Pending', '${otherCount} athletes awaiting renewal')"
                      onmouseleave="window.VH.admin.hideChartTooltip()"
                    ></circle>` : ''}
                  </svg>
                  <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                    <span class="text-2xl font-serif font-bold text-vh-dark">${clearanceRate}%</span>
                    <span style="font-size:10px; font-weight:800; color:#8C9990; text-transform:uppercase;">Cleared</span>
                  </div>
                </div>

                <div style="flex:1; min-width:160px; display:flex; flex-direction:column; gap:8px;">
                  <div class="vh-donut-legend-row" onmousemove="window.VH.admin.showChartTooltip(event, 'Cleared', '${clearedCount} Active & Verified')" onmouseleave="window.VH.admin.hideChartTooltip()">
                    <span style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:700;"><span style="width:10px; height:10px; border-radius:50%; background:#52C872;"></span>Cleared</span>
                    <strong style="font-size:13px;">${clearedCount}</strong>
                  </div>
                  <div class="vh-donut-legend-row" onmousemove="window.VH.admin.showChartTooltip(event, 'Injured', '${injuredCount} On Medical Hold')" onmouseleave="window.VH.admin.hideChartTooltip()">
                    <span style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:700;"><span style="width:10px; height:10px; border-radius:50%; background:#D93829;"></span>Injured</span>
                    <strong style="font-size:13px;">${injuredCount}</strong>
                  </div>
                  <div class="vh-donut-legend-row" onmousemove="window.VH.admin.showChartTooltip(event, 'Renewal Needed', '${expiredCount} Expired Clearances')" onmouseleave="window.VH.admin.hideChartTooltip()">
                    <span style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:700;"><span style="width:10px; height:10px; border-radius:50%; background:#F59E0B;"></span>Expired</span>
                    <strong style="font-size:13px;">${expiredCount}</strong>
                  </div>
                </div>
              </div>
            </div>

          </div>

          <!-- Graph 3: Interactive Readiness Trend Sparkline + Audit Controls -->
          <div class="vh-analytics-charts-grid">
            
            <!-- Category Readiness Trend & Disciplines -->
            <div class="vh-chart-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                <div>
                  <h3 class="text-xl font-serif font-bold text-vh-dark">Athletic Disciplines Breakdown</h3>
                  <p class="text-xs text-vh-muted">Hover trend points for sport readiness or click Manage to edit rosters</p>
                </div>
                <span class="vh-pill-tag">${categories.length} TEAMS</span>
              </div>

              <!-- Interactive Trend Sparkline -->
              <div style="background:#F8FAF8; border:1px solid #EEF2EF; border-radius:0px; padding:12px; margin-bottom:16px;">
                <svg viewBox="0 0 ${sparkW} ${sparkH}" style="width:100%; height:96px; overflow:visible;">
                  <path class="vh-sparkline-path" d="${sparkPathD}"></path>
                  ${sparkPoints.map(p => `
                    <circle 
                      class="vh-sparkline-dot" 
                      cx="${p.x}" cy="${p.y}" r="4.5"
                      onmousemove="window.VH.admin.showChartTooltip(event, '${window.VH.utils.escapeHTML(p.label)}', 'Readiness: ${p.pct}% • ${p.total} Athletes • ${p.games} Matches')"
                      onmouseleave="window.VH.admin.hideChartTooltip()"
                    ></circle>
                  `).join('')}
                </svg>
              </div>

              <div style="display:flex; flex-direction:column; gap:10px;">
                ${catStats.map(s => `
                  <div style="padding:12px 16px; border-radius:0px; background:#F9FAF9; border:1px solid #EEF2EF; display:flex; align-items:center; justify-content:space-between; gap:12px;">
                    <div>
                      <div class="font-bold text-vh-dark text-sm">${window.VH.utils.escapeHTML(s.cat.name)} (${window.VH.utils.escapeHTML(s.cat.teamName)})</div>
                      <div class="text-xs text-vh-muted">${s.total} Athletes • ${s.cleared} Cleared (${s.pct}%)</div>
                    </div>
                    <a href="#people" class="vh-pill-btn vh-pill-btn--outline" style="padding:6px 14px; font-size:12px;" onclick="window.VH.admin.switchModule('people')">
                      Manage →
                    </a>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Health Protocol & Quick Deletion Test -->
            <div class="vh-chart-card" style="display:flex; flex-direction:column; justify-content:space-between;">
              <div>
                <span class="vh-pill-tag" style="margin-bottom:10px;">SYSTEM INTEGRITY</span>
                <h3 class="text-xl font-serif font-bold text-vh-dark" style="margin:6px 0 10px 0;">Audit Controls</h3>
                <p class="text-sm text-vh-muted leading-relaxed">
                  Medical clearances require Active roster status and valid unexpired certifications. Deletions require animated modal verification.
                </p>
              </div>
            </div>

          </div>

        </div>
      `;
    },

    /**
     * Renders clean placeholder for modules ready for Phase 2 CRUD
     */
    renderModulePlaceholder: function (mount, moduleId) {
      const mod = MODULES.find(m => m.id === moduleId) || { label: moduleId, icon: '⚙️', desc: '' };

      mount.innerHTML = `
        <div class="vh-card bg-vh-card border border-vh-border rounded-bento p-12 text-center shadow-none">
          <div class="w-16 h-16 bg-[#F9FAF9] border border-vh-border-subtle text-3xl rounded-full flex items-center justify-center mx-auto mb-4">
            ${mod.icon}
          </div>
          <h2 class="text-2xl font-serif font-bold text-vh-dark mb-2">${mod.label} Module</h2>
          <p class="text-sm text-vh-muted max-width-lg mx-auto mb-6">
            ${mod.desc}. This module workspace is scaffolded and ready for full CRUD form integration in Phase 2.
          </p>
          <div class="inline-flex items-center gap-3">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline" onclick="window.VH.admin.switchModule('analytics')">
              ← Return to Analytics
            </button>
          </div>
        </div>
      `;
    },

    /**
     * Confirms sensitive actions across all modules.
     * Uses APEX Athletics confirmation modal with corner diagonal stripes and solid green CTA.
     */
    confirmDelete: function (title, message, onConfirm) {
      if (window.VH && window.VH.dialog && typeof window.VH.dialog.confirm === 'function') {
        return window.VH.dialog.confirm({
          title: title || 'Are you sure?',
          message: message || "This action can't be undone.",
          confirmText: 'Confirm Delete',
          cancelText: 'Cancel',
          onConfirm: onConfirm
        });
      }

      const backdrop = document.getElementById('admin-modal-backdrop');
      const titleEl = document.getElementById('admin-modal-title');
      const msgEl = document.getElementById('admin-modal-message');
      const btnCancel = document.getElementById('admin-modal-btn-cancel');
      const btnConfirm = document.getElementById('admin-modal-btn-confirm');

      if (!backdrop) return;

      if (titleEl) titleEl.textContent = title || 'Confirm Record Deletion';
      if (msgEl) msgEl.textContent = message || 'Are you sure you wish to delete this record? This action cannot be undone.';

      backdrop.style.display = 'flex';
      backdrop.classList.remove('hidden');

      function cleanup() {
        backdrop.style.display = 'none';
        backdrop.classList.add('hidden');
        btnCancel.removeEventListener('click', handleCancel);
        btnConfirm.removeEventListener('click', handleConfirm);
      }

      function handleCancel() {
        cleanup();
      }

      function handleConfirm() {
        cleanup();
        if (typeof onConfirm === 'function') {
          onConfirm();
        }
      }

      btnCancel.addEventListener('click', handleCancel);
      btnConfirm.addEventListener('click', handleConfirm);
    },

    /**
     * Demo test for deletion confirmation modal
     */
    testDeleteModal: function (contextName) {
      const name = contextName || 'Jordan Hayes (Senior Guard)';
      this.confirmDelete(
        'Delete ' + name + '?',
        'Are you sure you want to permanently remove "' + name + '" from the varsity database? This action can\'t be undone.',
        function () {
          if (window.VH && window.VH.toast) {
            window.VH.toast.success('Success!', 'Record deletion successfully confirmed and processed.');
          }
        }
      );
    },

    /**
     * Terminates session and logs out with confirmation modal
     */
    handleLogout: function () {
      if (window.VH && window.VH.dialog && typeof window.VH.dialog.confirm === 'function') {
        window.VH.dialog.confirm({
          title: 'Sign Out?',
          message: 'Are you sure you want to sign out of the VarsityHub Admin Portal?',
          confirmText: 'Sign Out',
          cancelText: 'Cancel',
          onConfirm: function () {
            window.VH.auth.logout('admin-login.html');
          }
        });
      } else if (confirm('Are you sure you want to sign out of the VarsityHub Admin Portal?')) {
        window.VH.auth.logout('admin-login.html');
      }
    },

    /**
     * Showcase demonstration of all exception modal states matching design context
     */
    showDemoDialog: function (type) {
      if (!window.VH || !window.VH.dialog) return;
      if (type === 'error') {
        window.VH.dialog.error({
          title: 'Something went wrong!',
          message: "We couldn't complete your request. Please try again later.",
          onRetry: function () {
            if (window.VH.toast) window.VH.toast.info('Retrying request...');
          }
        });
      } else if (type === 'confirm') {
        window.VH.dialog.confirm({
          title: 'Are you sure?',
          message: "This action can't be undone.",
          onConfirm: function () {
            if (window.VH.toast) window.VH.toast.success('Success!', 'Action confirmed successfully.');
          }
        });
      } else if (type === 'offline') {
        window.VH.dialog.offline({
          title: 'No Internet Connection',
          message: 'Check your connection and try again.'
        });
      } else if (type === 'loading') {
        const loader = window.VH.dialog.loading({
          title: 'Loading...',
          message: 'Please wait a moment.'
        });
        setTimeout(() => loader.close(), 3000);
      } else if (type === 'progress') {
        const prog = window.VH.dialog.progress({
          title: 'Loading game data...',
          percent: 55
        });
        setTimeout(() => prog.setProgress(100, 'Game data synchronized!'), 1500);
        setTimeout(() => prog.close(), 3200);
      } else if (type === 'toasts') {
        window.VH.toast.success('Success!', 'Game schedule has been loaded.');
        setTimeout(() => window.VH.toast.error('Error!', 'Failed to load data. Please try again.'), 400);
        setTimeout(() => window.VH.toast.warning('Warning!', 'Your session will expire soon.'), 800);
        setTimeout(() => window.VH.toast.info('Heads up!', 'This feature is under maintenance.'), 1200);
      }
    }
  };

})(window);
