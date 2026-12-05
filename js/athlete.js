/**
 * VarsityHub - Athlete Portal Controller (athlete.js)
 * Implements Personalized Student-Athlete Dashboard:
 * - Category + Athlete ID authentication
 * - Prominent Medical Clearance Banner (Cleared, Injured, Expired, Pending)
 * - Physical Biometrics & Clinical BMI Card
 * - Horizontal "Leading Marks" Category-Specific Stat Cards
 * - Dual-List of Upcoming Matches & Past Performance
 * - Conference Standings Context
 *
 * Strict Visual Identity: Premium Light-Mode Bento (#F5F7F5 background,
 * Pure White #FFFFFF cards, Dark Green #1E2E26 accents, 0 glassmorphism, 0 drop-shadows)
 */
(function (window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.athlete = window.VH.athlete || {};

  const SESSION_KEY = 'vh.v1.athlete_session';

  window.VH.athlete = {
    /**
     * Initializes the Athlete Portal
     */
    init: function () {
      // 1. Ensure seed dataset is loaded
      if (window.VH.seed && typeof window.VH.seed.init === 'function') {
        window.VH.seed.init(false);
      }

      // 2. Check active athlete session
      const currentSession = this.getSession();
      const mount = document.getElementById('athlete-app-root');
      if (!mount) return;

      if (currentSession && currentSession.athleteId) {
        const athlete = window.VH.records.athletes.get(currentSession.athleteId);
        if (athlete) {
          this.renderDashboard(athlete, mount);
          return;
        }
      }

      // Default to Login View
      this.renderLoginView(mount);
    },

    /**
     * Retrieves active athlete session
     */
    getSession: function () {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    /**
     * Saves athlete session
     */
    setSession: function (athlete) {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({
          athleteId: athlete.id,
          categoryId: athlete.categoryId,
          fullName: athlete.firstName + ' ' + athlete.lastName,
          timestamp: new Date().toISOString()
        }));
      } catch (e) { }
    },

    /**
     * Clears athlete session
     */
    clearSession: function () {
      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch (e) { }
    },

    /**
     * Derives or returns account-based credentials for a student-athlete record.
     * Supports Admin-configured email/username/password with deterministic fallbacks.
     */
    getAthleteAccountInfo: function (athlete, allList) {
      if (!athlete) {
        return { username: '', email: '', studentId: '', password: '' };
      }
      const roster = Array.isArray(allList)
        ? allList
        : ((window.VH.records && window.VH.records.athletes) ? window.VH.records.athletes.list() : [athlete]);

      function baseSlugFor(a) {
        const raw = ((a.firstName || '') + '.' + (a.lastName || ''))
          .toLowerCase()
          .replace(/[^a-z0-9.]/g, '')
          .replace(/\.+/g, '.')
          .replace(/^\.+|\.+$/g, '');
        return raw || String(a.id || 'athlete').toLowerCase();
      }

      const base = baseSlugFor(athlete);
      const myIdx = roster.findIndex(x => x && x.id === athlete.id);
      const hasDupBefore = myIdx > 0 && roster.slice(0, myIdx).some(x => x && baseSlugFor(x) === base);
      const fallbackUser = hasDupBefore ? `${base}.${athlete.jerseyNo !== undefined ? athlete.jerseyNo : myIdx}` : base;

      const username = (athlete.username && String(athlete.username).trim())
        ? String(athlete.username).trim().toLowerCase()
        : fallbackUser;
      const email = (athlete.email && String(athlete.email).trim())
        ? String(athlete.email).trim().toLowerCase()
        : `${username}@student.apex.edu`;
      const studentId = (athlete.studentId && String(athlete.studentId).trim())
        ? String(athlete.studentId).trim()
        : ('STU-' + String(athlete.id || '').replace(/^ath_?/i, '').toUpperCase());
      const password = (athlete.passwordHash && String(athlete.passwordHash).trim())
        ? String(athlete.passwordHash).trim()
        : ((athlete.password && String(athlete.password).trim()) ? String(athlete.password).trim() : 'athlete2026');

      return { username, email, studentId, password };
    },

    /**
     * Authenticates a student-athlete by email, username, or student ID + password.
     * @returns {{ success: boolean, error?: string, athlete?: Object, credentials?: Object }}
     */
    authenticate: function (identifier, password) {
      const idClean = String(identifier || '').trim().toLowerCase();
      const pwClean = String(password || '').trim();
      if (!idClean || !pwClean) {
        return { success: false, error: 'Please enter both your student email/username and password.' };
      }

      const allAthletes = (window.VH.records && window.VH.records.athletes) ? window.VH.records.athletes.list() : [];
      for (let i = 0; i < allAthletes.length; i++) {
        const ath = allAthletes[i];
        const creds = this.getAthleteAccountInfo(ath, allAthletes);
        const matchesId =
          creds.email.toLowerCase() === idClean ||
          creds.username.toLowerCase() === idClean ||
          creds.studentId.toLowerCase() === idClean ||
          String(ath.id || '').toLowerCase() === idClean;

        if (matchesId) {
          if (creds.password !== pwClean) {
            return { success: false, error: 'Invalid password for this student-athlete account.' };
          }
          return { success: true, athlete: ath, credentials: creds };
        }
      }

      return { success: false, error: 'Student-athlete account not found. Verify your email/username or try a Quick Demo profile below.' };
    },

    togglePasswordVisibility: function () {
      const passEl = document.getElementById('athlete-login-password');
      const btn = document.getElementById('btn-athlete-toggle-pw');
      if (!passEl || !btn) return;
      if (passEl.type === 'password') {
        passEl.type = 'text';
        btn.textContent = 'Hide';
      } else {
        passEl.type = 'password';
        btn.textContent = 'Show';
      }
    },

    // =========================================================================
    // 1. LOGIN VIEW (Account-Based Auth + Quick Demo + 6-Digit Verification Code)
    // =========================================================================
    renderLoginView: function (mount) {
      if (window.VH.motion && typeof window.VH.motion.destroyAll === 'function') {
        window.VH.motion.destroyAll();
      }
      const self = this;
      const categories = window.VH.records.categories.list();
      const allAthletes = window.VH.records.athletes.list();

      // Representative demo accounts across clearance states
      const demoAthletes = [
        allAthletes.find(a => a.categoryId === 'cat_volleyball' && a.status === 'Active') || allAthletes[0],
        allAthletes.find(a => a.categoryId === 'cat_basketball' && a.status === 'Active') || allAthletes[1],
        allAthletes.find(a => a.status === 'Injured') || allAthletes[2],
        allAthletes.find(a => a.clearanceState === 'Pending' || a.clearanceState === 'Rejected') || allAthletes[3]
      ].filter((a, idx, arr) => Boolean(a) && arr.findIndex(x => x && x.id === a.id) === idx);

      const portalBase = (typeof window.location !== 'undefined' && window.location.pathname && window.location.pathname.includes('/pages/'))
        ? '../index.html'
        : 'index.html';
      const adminLoginHref = (typeof window.location !== 'undefined' && window.location.pathname && window.location.pathname.includes('/pages/'))
        ? '../admin-login.html'
        : 'admin-login.html';
      const coachLoginHref = (typeof window.location !== 'undefined' && window.location.pathname && window.location.pathname.includes('/pages/'))
        ? '../coach-login.html'
        : 'coach-login.html';
      const assetPrefix = portalBase.startsWith('..') ? '../' : '';

      function renderDemoButtons(list) {
        const today = new Date().toISOString().split('T')[0];
        if (!list || list.length === 0) {
          const emptyMsg = allAthletes.length === 0
            ? 'No student-athletes enrolled yet. Enroll a student or import a CSV in the Admin Console to activate login profiles.'
            : 'No matching student-athlete accounts found.';
          return `<div class="p-4 text-center text-xs text-vh-muted border border-dashed border-vh-border rounded-xl">${emptyMsg}</div>`;
        }
        return list.map(a => {
          const clr = window.VH.services.clearance.getClearance(a, today);
          const cat = categories.find(c => c.id === a.categoryId) || { name: a.categoryId };
          const creds = self.getAthleteAccountInfo(a, allAthletes);
          return `
            <button type="button" class="vh-ap-demo-btn" onclick="window.VH.athlete.quickDemoLogin('${a.id}')">
              <div style="overflow:hidden; text-overflow:ellipsis; min-width:0; text-align:left;">
                <div style="font-weight:600; font-size:13px; color:#0B1410;">
                  ${window.VH.utils.escapeHTML(a.firstName + ' ' + a.lastName)} (#${a.jerseyNo})
                </div>
                <div style="font-size:11px; color:#71717A; margin-top:2px;">
                  ${window.VH.utils.escapeHTML(cat.name)} • ${window.VH.utils.escapeHTML(a.position || 'Varsity')}
                </div>
                <div style="font-size:10.5px; color:#14532D; font-family:ui-monospace,monospace; margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${window.VH.utils.escapeHTML(creds.email)} • pw: ${window.VH.utils.escapeHTML(creds.password)}
                </div>
              </div>
              <span class="vh-ap-demo-badge ${clr.isCleared ? 'is-cleared' : 'is-hold'}" style="flex-shrink:0;">
                ${window.VH.utils.escapeHTML(clr.status)}
              </span>
            </button>
          `;
        }).join('');
      }

      mount.innerHTML = `
        <div class="vh-ap-login-shell" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-ap-login-wrap">

            <!-- Main Login Card (Account-Based Student Sign In + OTP Security) -->
            <div class="vh-ap-login-card vh-ap-reveal" style="--vh-delay:0ms;">
              <div class="vh-ap-login-hero">
                <img src="${assetPrefix}assets/featured-stadium-bg.jpg" alt="" aria-hidden="true" class="vh-ap-cover-img" style="opacity:0.32;" onerror="this.style.display='none'">
                <div class="vh-ap-login-brand">
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
                    <div class="vh-ap-login-logo" style="margin-bottom:0;"><img src="${assetPrefix}assets/apex-official-logo.jpg" alt="Apex State University Athletics Official Logo" class="vh-official-logo-img"></div>
                    <span class="vh-pill-tag" style="background:rgba(212,249,224,0.14); color:#C1FBD4; border-color:rgba(193,251,212,0.3);">STUDENT-ATHLETE PORTAL</span>
                  </div>
                  <h1 class="vh-ap-login-title" data-vh-blur-reveal data-vh-blur="13">Athlete Sign In</h1>
                  <p class="vh-ap-login-subtitle">
                    Sign in with your student-athlete portal account to access medical clearances, clinical physique metrics, and schedules.
                  </p>
                </div>
              </div>

              <div class="vh-ap-login-body">
                <form id="form-athlete-login" class="vh-ap-login-form">
                  <div>
                    <label for="athlete-login-identifier" class="vh-ap-login-label">Student Email, Username, or ID *</label>
                    <input
                      type="text"
                      id="athlete-login-identifier"
                      name="identifier"
                      class="vh-input"
                      placeholder="e.g., first.last@student.apex.edu or username"
                      required
                      autocomplete="username"
                    >
                  </div>

                  <div>
                    <label for="athlete-login-password" class="vh-ap-login-label">Portal Password *</label>
                    <div class="vh-password-wrap">
                      <input
                        type="password"
                        id="athlete-login-password"
                        name="password"
                        class="vh-input"
                        style="padding-right:64px;"
                        placeholder="••••••••"
                        required
                        autocomplete="current-password"
                      >
                      <button type="button" id="btn-athlete-toggle-pw" class="vh-password-toggle" onclick="window.VH.athlete.togglePasswordVisibility()">Show</button>
                    </div>
                    <p class="vh-ap-login-hint">Default demo password: <code class="font-mono font-bold">athlete2026</code> (or select a Quick Demo profile below).</p>
                  </div>

                  <div id="login-error-box" class="vh-ap-login-error hidden" role="alert"></div>

                  <button type="submit" id="btn-athlete-submit" class="vh-ap-shimmer-btn">
                    <span>Sign In to Dashboard</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </button>
                </form>

                <div class="vh-ap-login-footer" style="flex-wrap:wrap; gap:10px;">
                  <a href="${portalBase}" class="inline-flex items-center gap-1.5">${window.VH.utils.arrowIcon('left')}<span>Public Portal</span></a>
                  <div class="flex items-center gap-4">
                    <a href="${coachLoginHref}" class="inline-flex items-center gap-1.5"><span>Coach Login</span>${window.VH.utils.arrowIcon('right')}</a>
                    <a href="${adminLoginHref}" class="inline-flex items-center gap-1.5"><span>Admin Login</span>${window.VH.utils.arrowIcon('right')}</a>
                  </div>
                </div>
              </div>
            </div>

            <!-- Quick Demo Account Selector Card -->
            <div class="vh-ap-demo-card vh-ap-reveal" style="--vh-delay:90ms;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                <span class="vh-ap-demo-heading" style="margin-bottom:0;">Quick Login Demo (Student Accounts)</span>
                <button type="button" id="btn-toggle-all-demo-athletes" class="text-[11px] font-bold text-[#14532D] hover:underline" style="background:none; border:none; cursor:pointer;">
                  Browse All Accounts (${allAthletes.length}) →
                </button>
              </div>
              <div id="athlete-demo-search-wrap" style="display:none; margin-bottom:10px;">
                <input type="text" id="athlete-demo-search" class="vh-input text-xs" placeholder="Filter by student name, sport, email, or jersey #...">
              </div>
              <div class="vh-ap-demo-list" id="athlete-demo-list" style="max-height:320px; overflow-y:auto;">
                ${renderDemoButtons(demoAthletes)}
              </div>
            </div>

          </div>
        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.mountScrollReveals === 'function') {
        window.VH.motion.mountScrollReveals(mount);
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }

      // Toggle Browse All Accounts & Search
      let showingAll = false;
      const toggleAllBtn = document.getElementById('btn-toggle-all-demo-athletes');
      const searchWrap = document.getElementById('athlete-demo-search-wrap');
      const searchInput = document.getElementById('athlete-demo-search');
      const demoListEl = document.getElementById('athlete-demo-list');

      if (toggleAllBtn && demoListEl) {
        toggleAllBtn.addEventListener('click', () => {
          showingAll = !showingAll;
          if (showingAll) {
            toggleAllBtn.textContent = 'Show Top Demo States';
            if (searchWrap) searchWrap.style.display = 'block';
            demoListEl.innerHTML = renderDemoButtons(allAthletes);
            if (searchInput) setTimeout(() => searchInput.focus(), 50);
          } else {
            toggleAllBtn.textContent = `Browse All Accounts (${allAthletes.length}) →`;
            if (searchWrap) searchWrap.style.display = 'none';
            if (searchInput) searchInput.value = '';
            demoListEl.innerHTML = renderDemoButtons(demoAthletes);
          }
        });
      }

      if (searchInput && demoListEl) {
        searchInput.addEventListener('input', (e) => {
          const q = String(e.target.value || '').trim().toLowerCase();
          const filtered = allAthletes.filter(a => {
            const cat = categories.find(c => c.id === a.categoryId);
            const creds = self.getAthleteAccountInfo(a, allAthletes);
            const hay = [a.firstName, a.lastName, '#' + a.jerseyNo, a.position, cat ? cat.name : '', creds.email, creds.username, creds.studentId].join(' ').toLowerCase();
            return !q || hay.includes(q);
          });
          demoListEl.innerHTML = renderDemoButtons(filtered);
        });
      }

      function resetSubmitButton() {
        const btn = document.getElementById('btn-athlete-submit');
        if (!btn) return;
        btn.disabled = false;
        btn.innerHTML = `<span>Sign In to Dashboard</span>${window.VH.utils.arrowIcon('right')}`;
      }

      function startAthleteAuthAndOtp(identifierVal, passwordVal) {
        const errBox = document.getElementById('login-error-box');
        const submitBtn = document.getElementById('btn-athlete-submit');
        const passInput = document.getElementById('athlete-login-password');
        if (errBox) {
          errBox.classList.add('hidden');
          errBox.textContent = '';
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span class="vh-btn-spinner"></span><span>Verifying Account...</span>';
        }

        const res = self.authenticate(identifierVal, passwordVal);
        if (!res.success || !res.athlete) {
          const msg = res.error || 'Authentication failed. Please check your credentials.';
          if (errBox) {
            errBox.textContent = msg;
            errBox.classList.remove('hidden');
          }
          if (window.VH && window.VH.toast) {
            window.VH.toast.error('Sign In Failed', msg);
          }
          resetSubmitButton();
          if (passInput) {
            passInput.value = '';
            passInput.focus();
          }
          return;
        }

        const athlete = res.athlete;
        const creds = res.credentials;
        const cat = categories.find(c => c.id === athlete.categoryId);
        const summaryHtml = `
          <div style="background:#F8FAF9; border:1px solid #E2E6E3; border-radius:12px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div style="min-width:0;">
              <div class="text-xs font-bold text-vh-dark truncate">${window.VH.utils.escapeHTML(athlete.firstName + ' ' + athlete.lastName)} (#${athlete.jerseyNo})</div>
              <div class="text-[11px] text-vh-muted truncate">${window.VH.utils.escapeHTML(cat ? cat.name : athlete.categoryId)} • ${window.VH.utils.escapeHTML(creds.studentId)}</div>
            </div>
            <span class="vh-pill-tag" style="font-size:9px; flex-shrink:0;">ATHLETE</span>
          </div>
        `;

        if (window.VH.utils && typeof window.VH.utils.openVerificationCodeModal === 'function') {
          window.VH.utils.openVerificationCodeModal({
            email: creds.email,
            portalLabel: 'VarsityHub Student-Athlete Portal',
            continueLabel: 'Continue to Athlete Dashboard →',
            summaryHtml: summaryHtml,
            onCancel: function () {
              resetSubmitButton();
            },
            onContinue: function () {
              self.setSession(athlete);
              if (window.VH && window.VH.toast) {
                window.VH.toast.success('Welcome Back!', 'Signed in as ' + athlete.firstName + ' ' + athlete.lastName);
              }
              self.renderDashboard(athlete, mount);
            }
          });
        } else {
          self.setSession(athlete);
          self.renderDashboard(athlete, mount);
        }
      }

      self._submitAthleteLoginFlow = startAthleteAuthAndOtp;

      // Handle Account Form Submit
      const form = document.getElementById('form-athlete-login');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const idEl = document.getElementById('athlete-login-identifier');
          const pwEl = document.getElementById('athlete-login-password');
          startAthleteAuthAndOtp(idEl ? idEl.value : '', pwEl ? pwEl.value : '');
        });
      }
    },

    /**
     * Quick Demo UI launcher: fills the selected athlete's account credentials
     * and launches account verification + 6-digit OTP modal.
     */
    quickDemoLogin: function (athleteId) {
      const athlete = window.VH.records.athletes.get(athleteId);
      if (!athlete) return;
      const creds = this.getAthleteAccountInfo(athlete);
      const idEl = document.getElementById('athlete-login-identifier');
      const pwEl = document.getElementById('athlete-login-password');
      if (idEl) idEl.value = creds.email;
      if (pwEl) pwEl.value = creds.password;
      if (window.VH && window.VH.toast) {
        window.VH.toast.info('Demo Account Filled', `${athlete.firstName} ${athlete.lastName} (${creds.email})`);
      }
      if (typeof this._submitAthleteLoginFlow === 'function') {
        this._submitAthleteLoginFlow(creds.email, creds.password);
      } else {
        this.quickLogin(athleteId);
      }
    },

    /**
     * Direct quick login helper (programmatic / optional interactive OTP)
     */
    quickLogin: function (athleteId, opts) {
      if (opts && opts.interactive && typeof this.quickDemoLogin === 'function') {
        return this.quickDemoLogin(athleteId);
      }
      const athlete = window.VH.records.athletes.get(athleteId);
      if (!athlete) return;
      this.setSession(athlete);
      const mount = document.getElementById('athlete-app-root');
      if (mount) {
        this.renderDashboard(athlete, mount);
      }
    },

    // =========================================================================
    // 2. DASHBOARD VIEW (Bento Grid layout replacing screen)
    // =========================================================================
    renderDashboard: function (athlete, mount) {
      if (!mount) return;
      if (!athlete || !athlete.id) {
        this.clearSession();
        this.renderLoginView(mount);
        return;
      }
      if (window.VH.motion && typeof window.VH.motion.destroyAll === 'function') {
        window.VH.motion.destroyAll();
      }
      const today = new Date().toISOString().split('T')[0];
      const category = window.VH.records.categories.get(athlete.categoryId) || {
        id: athlete.categoryId,
        name: 'Varsity Discipline',
        teamName: 'Apex Titans'
      };

      // 1. Evaluate Medical Clearance (with Date Validation & Auto-Expired Suspension Resolution)
      if (window.VH.coachOps && typeof window.VH.coachOps.resolveExpiredSuspension === 'function') {
        athlete = window.VH.coachOps.resolveExpiredSuspension(athlete, today) || athlete;
      }
      const clearance = window.VH.services.clearance.getClearance(athlete, today);
      const cr = window.VH.clearanceRequests || null;
      const dateValid = cr ? cr.isClearanceValid(athlete, today) : clearance.isCleared;
      const effectiveCleared = Boolean(clearance.isCleared && dateValid);
      const isActivelySuspended = String(athlete.status || '').trim() === 'Suspended' && clearance.status === 'Suspended';
      const suspDaysDisplay = Number(athlete.suspensionDays) || Number(clearance.suspensionDays) || 0;
      const suspUntilStr = athlete.suspendedUntil ? window.VH.utils.formatDate(athlete.suspendedUntil) : '';
      const activeRequest = cr ? cr.getActiveRequest(athlete.id) : null;
      const latestRequest = cr ? cr.getLatestRequest(athlete.id) : null;
      const athleteInbox = cr ? cr.getAthleteInbox(athlete.id) : [];
      const unreadMailboxCount = cr ? cr.getUnreadCount(athlete.id) : 0;
      const isPendingRequest = !isActivelySuspended && Boolean(activeRequest || clearance.status === 'Pending');
      const clearedDateStr = athlete.clearedAt ? window.VH.utils.formatDate(athlete.clearedAt) : 'Verified on File';
      const validUntilStr = athlete.clearanceValidUntil || athlete.validUntil;
      const validUntilFmt = validUntilStr ? window.VH.utils.formatDate(validUntilStr) : '—';
      const holdReasons = (clearance.reasons && clearance.reasons.length > 0)
        ? clearance.reasons.join(' ')
        : 'Medical clearance documentation is required before competition.';
      const templateBase = (typeof window.location !== 'undefined' && window.location.pathname && window.location.pathname.includes('/pages/'))
        ? '../clearance-template.html'
        : 'clearance-template.html';

      // 2. Evaluate Clinical BMI
      const bmiEval = window.VH.services.bmi.evaluate(athlete.weightKg, athlete.heightCm);

      // 3. Dynamic Stats Schema & Aggregates
      const schema = window.VH.services.stats.getSchema(athlete.categoryId);
      const catAthletes = window.VH.records.athletes.list(a => a.categoryId === athlete.categoryId);
      const aggregates = window.VH.services.stats.aggregateCategoryStats(athlete.categoryId, catAthletes);

      // 4. Games: Past & Upcoming
      const allGames = window.VH.records.games.list(g => g.categoryId === athlete.categoryId);
      const upcomingGames = allGames.filter(g => g.status === 'Scheduled' || g.status === 'Live');
      upcomingGames.sort((a, b) => new Date(a.date) - new Date(b.date));

      const pastGames = allGames.filter(g => g.status === 'Completed');
      pastGames.sort((a, b) => new Date(b.date) - new Date(a.date));

      // 5. Standings Context (division-scoped live standings)
      const athleteDiv = (window.VH.coachOps && typeof window.VH.coachOps.resolveAthleteDivision === 'function')
        ? window.VH.coachOps.resolveAthleteDivision(athlete, category)
        : (athlete.gender && String(athlete.gender).toLowerCase() === 'female' ? "Women's" : (athlete.gender && String(athlete.gender).toLowerCase() === 'male' ? "Men's" : 'All'));
      const standingsRecord = window.VH.records.standings.get(athlete.categoryId) || {};
      const allCatGames = window.VH.records.games.list();
      const customTeams = (window.VH.records.teams && typeof window.VH.records.teams.list === 'function')
        ? window.VH.records.teams.list(t => t.categoryId === athlete.categoryId)
        : [];
      const byDivStandings = (window.VH.services.standings && typeof window.VH.services.standings.calculateByDivision === 'function')
        ? window.VH.services.standings.calculateByDivision(allCatGames, athlete.categoryId, category.teamName || 'APEX', standingsRecord.overrides, customTeams)
        : { mens: standingsRecord.teams || [], womens: [] };
      const divTeams = athleteDiv === "Women's"
        ? (byDivStandings.womens || [])
        : (athleteDiv === "Men's" ? (byDivStandings.mens || []) : [...(byDivStandings.mens || []), ...(byDivStandings.womens || [])]);
      const teams = divTeams.length > 0 ? divTeams : (standingsRecord.teams || []);
      const homeTeamStanding = teams.find(t => t.isHomeTeam) || teams[0];

      // 5b. Assigned Coaches from Admin Dashboard (scoped to athlete's sport AND division)
      const assignedCoaches = (window.VH.records && window.VH.records.coaches && typeof window.VH.records.coaches.list === 'function')
        ? window.VH.records.coaches.list(c => {
          if (c.categoryId !== athlete.categoryId) return false;
          const chDiv = c.division || c.genderDivision || 'All';
          if (!window.VH.coachOps || typeof window.VH.coachOps.divisionMatches !== 'function') return true;
          return window.VH.coachOps.divisionMatches(athleteDiv, chDiv);
        })
        : [];
      const onlineCoaches = assignedCoaches.filter(c => c.active !== false);
      const awayCoaches = assignedCoaches.filter(c => c.active === false);
      const stackLimit = 4;
      const stackedCoaches = assignedCoaches.slice(0, stackLimit);
      const extraCoachesCount = Math.max(0, assignedCoaches.length - stackLimit);
      const getInitials = (name) => String(name || 'CH').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || 'CH';

      // 6. Real Computed Metrics for 4 Compact Cards
      const totalActivities = allGames.length;
      const achievementsCount = homeTeamStanding ? (Number(homeTeamStanding.won) || 0) : 0;
      const competitionsCount = upcomingGames.length;
      const primaryMetric = schema && schema.length > 0 ? schema[0] : null;
      const primaryVal = (primaryMetric && athlete.stats && athlete.stats[primaryMetric.key] !== undefined && athlete.stats[primaryMetric.key] !== null)
        ? window.VH.services.stats.formatStat(athlete.categoryId, primaryMetric.key, athlete.stats[primaryMetric.key])
        : '—';
      const primaryLabel = primaryMetric ? primaryMetric.label : 'No Metric';

      const siteInfo = (window.VH.records.site && typeof window.VH.records.site.get === 'function')
        ? window.VH.records.site.get()
        : { season: '2026-2027 SEASON' };
      const portalBase = (typeof window.location !== 'undefined' && window.location.pathname && window.location.pathname.includes('/pages/'))
        ? '../index.html'
        : 'index.html';
      const assetPrefix = portalBase.startsWith('..') ? '../' : '';
      const rawCover = category.image || 'assets/hero-athletes.jpg';
      const coverImg = (!rawCover.startsWith('..') && !rawCover.startsWith('http') && !rawCover.startsWith('data:'))
        ? (assetPrefix + rawCover)
        : rawCover;

      mount.innerHTML = `
        <div class="vh-ap-shell" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-ap-container">

            <!-- 0. INTEGRATED OBSIDIAN PORTAL BAR (Matching Viewer Portal Top Header) -->
            <div class="vh-ap-topbar vh-ap-reveal" style="--vh-delay:0ms;">
              <div style="display:flex; align-items:center; gap:10px;">
                <div class="vh-ap-brand-mark"><img src="${assetPrefix}assets/apex-official-logo.jpg" alt="Apex State University Athletics Official Logo" class="vh-official-logo-img"></div>
                <div>
                  <div style="font-size:13px; font-weight:600; color:#FFFFFF; line-height:1.2;">Apex State • Student-Athlete Portal</div>
                  <div style="font-size:10.5px; color:#C1FBD4; letter-spacing:0.06em; text-transform:uppercase;">${window.VH.utils.escapeHTML(siteInfo.season || '2026–2027 SEASON')}</div>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <a href="${portalBase}" target="_blank" rel="noopener" class="vh-ap-cover-btn">
                  <span>Public Portal</span>
                  ${window.VH.utils.arrowIcon('right')}
                </a>
                <button type="button" class="vh-ap-cover-btn vh-ap-cover-btn--danger" onclick="window.VH.athlete.handleLogout()">Sign Out</button>
              </div>
            </div>

            <!-- 1. FULL-WIDTH OBSIDIAN PROFILE BANNER + MINIMAL IDENTITY BAR -->
            <header class="vh-ap-header-card vh-ap-reveal" style="--vh-delay:30ms;">
              <div class="vh-ap-cover">
                <img src="${coverImg}" alt="${window.VH.utils.escapeHTML(category.name)}" class="vh-ap-cover-img" onerror="this.onerror=null; this.src='${assetPrefix}assets/featured-stadium-bg.jpg'">
                <span class="vh-pill-tag" style="position:relative; z-index:3; background:rgba(212,249,224,0.14); color:#C1FBD4; border-color:rgba(193,251,212,0.3);">
                  ${window.VH.utils.escapeHTML(category.name)} • #${athlete.jerseyNo}
                </span>
                <div class="vh-ap-cover-actions">
                  <span style="font-size:11px; font-weight:600; color:rgba(255,255,255,0.75); letter-spacing:0.06em; text-transform:uppercase;">
                    ${window.VH.utils.escapeHTML(category.teamName)}
                  </span>
                </div>
              </div>

              <div class="vh-ap-identity-bar">
                <div class="vh-ap-identity-left">
                  <div class="vh-ap-avatar-ring">
                    ${athlete.photo ? `
                      <img src="${athlete.photo}" alt="${window.VH.utils.escapeHTML(athlete.firstName + ' ' + athlete.lastName)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                      <div class="vh-ap-avatar-fallback" style="display:none;">${athlete.firstName[0]}${athlete.lastName[0]}</div>
                    ` : `
                      <div class="vh-ap-avatar-fallback">${athlete.firstName[0]}${athlete.lastName[0]}</div>
                    `}
                  </div>
                  <div>
                    <div class="vh-ap-name-row">
                      <h1 class="vh-ap-name" id="vh-ap-hero-blur-text" data-vh-blur-reveal data-vh-blur="13">${window.VH.utils.escapeHTML(athlete.firstName + ' ' + athlete.lastName)}</h1>
                      ${clearance.isCleared ? `
                        <span class="vh-ap-verified-badge" title="Medically Cleared & Verified">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </span>
                      ` : ''}
                    </div>
                    <div class="vh-ap-meta-line">
                      <span>${window.VH.utils.escapeHTML(category.name)} • ${window.VH.utils.escapeHTML(athlete.position || 'Student-Athlete')}</span>
                      <span>•</span>
                      <span>${window.VH.utils.escapeHTML(category.teamName)}</span>
                      <span>•</span>
                      <span>${window.VH.utils.escapeHTML(athlete.yearLevel || 'Varsity')}</span>
                    </div>
                  </div>
                </div>

                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                  <button type="button" id="btn-ap-open-id-card" class="vh-ap-edit-btn" style="background:#FFFFFF; color:#0B1410; border:1px solid #D4D4D8;" onclick="window.VH.athleteIdCard && window.VH.athleteIdCard.openIdCardModal('${athlete.id}')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h10"/></svg>
                    <span>Student ID Card</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </button>
                  <button type="button" class="vh-ap-edit-btn" onclick="window.VH.athlete.openEditProfileModal('${athlete.id}')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    <span>Edit Profile</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </button>
                </div>
              </div>
            </header>

            <!-- MOTION BREW GLIDING PILL SECTION FILTER BAR + TEAM MORPH COACHES -->
            <nav class="vh-ap-reveal" style="--vh-delay:40ms; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;" aria-label="Profile sections">
              <div class="vh-ap-tabs-bar" id="vh-ap-tabs-bar" role="tablist">
                <div class="vh-ap-tab-pill" id="vh-ap-tab-pill"></div>
                <button type="button" class="vh-ap-tab-btn is-active" role="tab" aria-selected="true" data-ap-tab="bio" onclick="window.VH.athlete.switchProfileTab('bio', this)">Biometrics & Standing</button>
                <button type="button" class="vh-ap-tab-btn" role="tab" aria-selected="false" data-ap-tab="perf" onclick="window.VH.athlete.switchProfileTab('perf', this)">Season Metrics</button>
                <button type="button" class="vh-ap-tab-btn" role="tab" aria-selected="false" data-ap-tab="matches" onclick="window.VH.athlete.switchProfileTab('matches', this)">Schedules</button>
                <button type="button" class="vh-ap-tab-btn" role="tab" aria-selected="false" data-ap-tab="standings" onclick="window.VH.athlete.switchProfileTab('standings', this)">Standings</button>
                <button type="button" class="vh-ap-tab-btn" role="tab" aria-selected="false" data-ap-tab="policy" onclick="window.VH.athlete.switchProfileTab('policy', this)">Clearance Policy</button>
                <button type="button" class="vh-ap-tab-btn" role="tab" aria-selected="false" data-ap-tab="mailbox" onclick="window.VH.athlete.switchProfileTab('mailbox', this)">
                  <span>Mailbox</span>
                  ${unreadMailboxCount > 0 ? `<span id="vh-ap-mailbox-badge" style="margin-left:6px; padding:1px 6px; background:#22C55E; color:#0F172A; font-size:10px; font-weight:800; border-radius:3px;">${unreadMailboxCount}</span>` : ''}
                </button>
              </div>

              <!-- TeamMorph: Assigned Coaches from Admin Dashboard -->
              <div class="vh-tm-root" id="vh-tm-root">
                <button type="button" class="vh-tm-pill" id="vh-tm-trigger" aria-expanded="false" aria-controls="vh-tm-card" onclick="window.VH.athlete.toggleTeamMorph(true)">
                  ${assignedCoaches.length > 0 ? `
                    <span class="vh-tm-stack">
                      ${stackedCoaches.map(c => `
                        <span class="vh-tm-avatar" title="${window.VH.utils.escapeHTML(c.name)}">
                          ${c.photo ? `<img src="${window.VH.utils.escapeHTML(c.photo)}" alt="${window.VH.utils.escapeHTML(c.name)}">` : getInitials(c.name)}
                        </span>
                      `).join('')}
                      ${extraCoachesCount > 0 ? `<span class="vh-tm-plus-chip">+${extraCoachesCount}</span>` : ''}
                    </span>
                    <span class="vh-ap-pulse-wrap" aria-hidden="true">
                      <span class="vh-ap-pulse-ring" style="background:${onlineCoaches.length > 0 ? '#22C55E' : '#94A3B8'};"></span>
                      <span class="vh-ap-clearance-dot" style="background:${onlineCoaches.length > 0 ? '#22C55E' : '#94A3B8'}; width:8px; height:8px;"></span>
                    </span>
                    <span class="vh-tm-pill-label">${assignedCoaches.length} Assigned ${assignedCoaches.length === 1 ? 'Coach' : 'Coaches'}</span>
                  ` : `
                    <span class="vh-ap-clearance-dot" style="background:#94A3B8; width:8px; height:8px;"></span>
                    <span class="vh-tm-pill-label" style="color:#64748B;">No coach assigned • Nothing to show here</span>
                  `}
                </button>

                <div class="vh-tm-card hidden" id="vh-tm-card" role="dialog" aria-label="Assigned Coaching Staff">
                  <div class="vh-tm-card-head">
                    <div>
                      <div style="font-family:var(--vh-font-serif); font-size:15px; font-weight:800; color:#0F172A;">Assigned Coaches</div>
                      <div style="font-size:11px; color:#64748B;">${window.VH.utils.escapeHTML(category.name)} (${window.VH.utils.escapeHTML(athleteDiv)})</div>
                    </div>
                    <button type="button" class="vh-cat-modal-close" id="vh-tm-close" aria-label="Close coaches list" onclick="window.VH.athlete.toggleTeamMorph(false)">✕</button>
                  </div>

                  ${assignedCoaches.length === 0 ? `
                    <div class="vh-tm-empty">
                      <div style="font-size:13px; font-weight:700; color:#0F172A;">No coach assigned (Nothing to show here)</div>
                      <div style="font-size:11px; color:#64748B; margin-top:4px;">No coach has been assigned to ${window.VH.utils.escapeHTML(category.name)} (${window.VH.utils.escapeHTML(athleteDiv)}) yet.</div>
                    </div>
                  ` : `
                    ${onlineCoaches.length > 0 ? `
                      <div class="vh-tm-group-label">Online (${onlineCoaches.length})</div>
                      <div>
                        ${onlineCoaches.map((c, idx) => `
                          <div class="vh-tm-row" style="--vh-delay:${idx * 45}ms;">
                            <div class="vh-tm-row-main">
                              <span class="vh-tm-avatar">
                                ${c.photo ? `<img src="${window.VH.utils.escapeHTML(c.photo)}" alt="${window.VH.utils.escapeHTML(c.name)}">` : getInitials(c.name)}
                              </span>
                              <div style="min-width:0;">
                                <div class="vh-tm-row-name">${window.VH.utils.escapeHTML(c.name)}</div>
                                <div class="vh-tm-row-role">${window.VH.utils.escapeHTML(c.title || 'Head Coach')}</div>
                              </div>
                            </div>
                            <span class="vh-tm-row-right">${c.experienceYears ? `${c.experienceYears}y exp` : 'Active'}</span>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                    ${awayCoaches.length > 0 ? `
                      <div class="vh-tm-group-label">Away (${awayCoaches.length})</div>
                      <div>
                        ${awayCoaches.map((c, idx) => `
                          <div class="vh-tm-row is-away" style="--vh-delay:${(onlineCoaches.length + idx) * 45}ms;">
                            <div class="vh-tm-row-main">
                              <span class="vh-tm-avatar">
                                ${c.photo ? `<img src="${window.VH.utils.escapeHTML(c.photo)}" alt="${window.VH.utils.escapeHTML(c.name)}">` : getInitials(c.name)}
                              </span>
                              <div style="min-width:0;">
                                <div class="vh-tm-row-name">${window.VH.utils.escapeHTML(c.name)}</div>
                                <div class="vh-tm-row-role">${window.VH.utils.escapeHTML(c.title || 'Coach')}</div>
                              </div>
                            </div>
                            <span class="vh-tm-row-right">Away</span>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                  `}
                </div>
              </div>
            </nav>

            <!-- 2. MEDICAL CLEARANCE ALERT (With Date Validation & Request Action) -->
            <div class="vh-ap-clearance ${effectiveCleared ? 'is-cleared' : 'is-hold'} vh-ap-reveal" style="--vh-delay:80ms;" role="status" id="vh-ap-clearance-banner">
              <div style="display:flex; align-items:center; gap:12px;">
                <span class="vh-ap-pulse-wrap">
                  <span class="vh-ap-pulse-ring" style="background:${effectiveCleared ? '#22C55E' : (isPendingRequest ? '#D97706' : '#DC2626')};"></span>
                  <span class="vh-ap-clearance-dot" style="background:${effectiveCleared ? '#22C55E' : (isPendingRequest ? '#D97706' : '#DC2626')};"></span>
                </span>
                <div>
                  <div style="font-size:13px; font-weight:800;">
                    ${effectiveCleared
          ? `Medically Cleared — Eligible for Play (Cleared: ${clearedDateStr} • Valid Until: ${validUntilFmt})`
          : (isActivelySuspended
            ? `Suspended for ${suspDaysDisplay > 0 ? suspDaysDisplay : 'temporary'} day${suspDaysDisplay === 1 ? '' : 's'}${athlete.suspendedUntil ? ` • Automatically cleared to play on ${suspUntilStr}` : ''}`
            : (isPendingRequest
              ? 'Your request has been sent to the admin wait for it to be approved'
              : `Uncleared to Play — Status: ${clearance.status}`))}
                  </div>
                  ${!effectiveCleared && !isPendingRequest ? `
                    <div style="font-size:12px; margin-top:2px;">
                      ${isActivelySuspended
            ? `No clearance request is needed. Your account will automatically become cleared to play after your suspension ends${athlete.suspendedUntil ? ' (' + window.VH.utils.escapeHTML(athlete.suspendedUntil) + ')' : ''}.${athlete.suspensionReason ? ' Reason: ' + window.VH.utils.escapeHTML(athlete.suspensionReason) : ''}`
            : (latestRequest && latestRequest.status === 'declined' && latestRequest.responseMessage
              ? `Admin Response: ${window.VH.utils.escapeHTML(latestRequest.responseMessage)}`
              : window.VH.utils.escapeHTML(holdReasons))}
                    </div>
                  ` : ''}
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <span style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; padding:6px 12px; border-radius:3px; background:${effectiveCleared ? '#14532D' : (isPendingRequest ? '#B45309' : '#DC2626')}; color:#FFFFFF;">
                  ${effectiveCleared ? 'CLEARED' : (isActivelySuspended ? 'SUSPENDED' : (isPendingRequest ? 'PENDING' : 'UNCLEARED'))}
                </span>
                <button type="button" id="btn-ap-view-policy" class="vh-pill-btn vh-pill-btn--outline" style="font-size:12px; background:#FFFFFF; border-color:#CBD5E1; color:#0F172A;" onclick="window.VH.athlete.openClearancePolicyModal('${athlete.id}')">
                  Clearance Policy
                </button>
                ${!effectiveCleared && !isActivelySuspended ? (isPendingRequest ? `
                  <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="font-size:12px; opacity:0.65; cursor:not-allowed;" disabled>
                    Request Pending
                  </button>
                ` : `
                  <button type="button" id="btn-ap-request-clearance" class="vh-pill-btn" style="font-size:12px; background:#0B1410; border-color:#0B1410;" onclick="window.VH.athlete.openClearanceRequestModal('${athlete.id}')">
                    <span>Request Clearance</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </button>
                `) : ''}
              </div>
            </div>

            <!-- 3. FOUR COMPACT STATISTIC CARDS (Bound to Real Data + Number Tickers) -->
            <div class="vh-ap-stats-grid vh-ap-reveal" style="--vh-delay:120ms;" data-ap-section="bio">
              <div class="vh-ap-stat-card">
                <div class="vh-ap-stat-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                </div>
                <div>
                  <div style="font-size:11px; font-weight:600; color:#71717A; text-transform:uppercase; letter-spacing:0.05em;">Total Activities</div>
                  <div class="vh-ap-tabular" data-ap-ticker="${totalActivities}" style="font-size:1.55rem; font-weight:600; color:#0B1410; line-height:1.15;">${totalActivities}</div>
                </div>
              </div>

              <div class="vh-ap-stat-card">
                <div class="vh-ap-stat-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
                </div>
                <div>
                  <div style="font-size:11px; font-weight:600; color:#71717A; text-transform:uppercase; letter-spacing:0.05em;">Achievements (Wins)</div>
                  <div class="vh-ap-tabular" data-ap-ticker="${achievementsCount}" style="font-size:1.55rem; font-weight:600; color:#0B1410; line-height:1.15;">${achievementsCount}</div>
                </div>
              </div>

              <div class="vh-ap-stat-card">
                <div class="vh-ap-stat-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M8 2h8a2 2 0 0 1 2 2v6a6 6 0 0 1-12 0V4a2 2 0 0 1 2-2z"/></svg>
                </div>
                <div>
                  <div style="font-size:11px; font-weight:600; color:#71717A; text-transform:uppercase; letter-spacing:0.05em;">Competitions</div>
                  <div class="vh-ap-tabular" data-ap-ticker="${competitionsCount}" style="font-size:1.55rem; font-weight:600; color:#0B1410; line-height:1.15;">${competitionsCount}</div>
                </div>
              </div>

              <div class="vh-ap-stat-card">
                <div class="vh-ap-stat-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </div>
                <div>
                  <div style="font-size:11px; font-weight:600; color:#71717A; text-transform:uppercase; letter-spacing:0.05em;">Best Record</div>
                  <div class="vh-ap-tabular" style="font-size:1.55rem; font-weight:600; color:#0B1410; line-height:1.15;">${primaryVal}</div>
                  <div style="font-size:10px; font-weight:700; color:#14532D;">${window.VH.utils.escapeHTML(primaryLabel)}</div>
                </div>
              </div>
            </div>

            <!-- 4. MAIN PROFILE CONTENT (Two-Column Desktop Layout) -->
            <div class="vh-ap-two-col vh-ap-reveal" style="--vh-delay:160ms;" data-ap-section="bio">
              <!-- Left Column: Personal Information -->
              <section class="vh-ap-card">
                <div>
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                      <span>Personal Information</span>
                    </h2>
                    <button type="button" class="text-xs font-bold text-[#14532D] hover:underline" style="background:none; border:none; cursor:pointer;" onclick="window.VH.athlete.toggleClinicalDetails()">
                      View Details →
                    </button>
                  </div>

                  <div>
                    <div class="vh-ap-info-row">
                      <span class="vh-ap-info-lbl">Date of Birth</span>
                      <span class="vh-ap-info-val">${window.VH.utils.formatDate(athlete.dateOfBirth)} (${window.VH.utils.calculateAge(athlete.dateOfBirth)} yrs)</span>
                    </div>
                    <div class="vh-ap-info-row">
                      <span class="vh-ap-info-lbl">Division / Year</span>
                      <span class="vh-ap-info-val">${window.VH.utils.escapeHTML(athleteDiv && athleteDiv !== 'All' ? athleteDiv : (category.genderDivision || 'Varsity'))} • ${window.VH.utils.escapeHTML(athlete.yearLevel || 'Student-Athlete')}</span>
                    </div>
                    <div class="vh-ap-info-row">
                      <span class="vh-ap-info-lbl">Height</span>
                      <span class="vh-ap-info-val">${athlete.heightCm} cm</span>
                    </div>
                    <div class="vh-ap-info-row">
                      <span class="vh-ap-info-lbl">Weight & BMI</span>
                      <span class="vh-ap-info-val">${athlete.weightKg} kg • BMI ${bmiEval.bmi || '—'} (${bmiEval.category})</span>
                    </div>
                    <div class="vh-ap-info-row">
                      <span class="vh-ap-info-lbl">Club / Team</span>
                      <span class="vh-ap-info-val">${window.VH.utils.escapeHTML(category.teamName)} (#${athlete.jerseyNo})</span>
                    </div>
                  </div>
                </div>

                <div id="ap-clinical-details" class="hidden" style="margin-top:14px; padding:12px 14px; border-radius:12px; background:#F8FAFC; border:1px solid #E2E8F0; font-size:12px; color:#64748B;">
                  <strong style="color:#0F172A;">Clinical BMI Assessment:</strong> ${window.VH.utils.escapeHTML(bmiEval.recommendation)}
                </div>
              </section>

              <!-- Right Column: Athlete Standing -->
              <section class="vh-ap-card">
                <div>
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                      <span>Athlete Standing</span>
                    </h2>
                    <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D; border-color:#BBF7D0;">CONFERENCE RANK</span>
                  </div>

                  ${homeTeamStanding ? `
                    <div style="text-align:center; padding:18px 12px;">
                      <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:#71717A;">Conference Rank</div>
                      <div style="font-family:'Inter', Arial, sans-serif; font-size:3.25rem; font-weight:600; letter-spacing:-0.03em; color:#0B1410; line-height:1.05; margin:6px 0;">
                        #${homeTeamStanding.rank || 1}
                      </div>
                      <div style="font-size:13px; font-weight:600; color:#0B1410;">
                        ${window.VH.utils.escapeHTML(homeTeamStanding.team)}
                      </div>
                      <div style="font-size:12px; font-weight:500; color:#71717A; margin-top:4px;">
                        ${homeTeamStanding.won} Wins • ${homeTeamStanding.lost} Losses • ${homeTeamStanding.pts} Total Points
                      </div>
                    </div>
                  ` : `
                    <p style="font-size:13px; color:#71717A; padding:24px 0; text-align:center;">Conference standings will appear once matches are recorded.</p>
                  `}
                </div>

                <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="width:100%; font-size:12px; border-color:#E4E4E7; color:#0B1410;" onclick="window.VH.athlete.switchProfileTab('standings')">
                  <span>View Full League Standings</span>
                  ${window.VH.utils.arrowIcon('right')}
                </button>
              </section>
            </div>

            <!-- 5. OBSIDIAN DARK SEASON PERFORMANCE METRICS CARD -->
            <section class="vh-ap-perf-card vh-ap-reveal" style="--vh-delay:200ms;" data-ap-section="perf">
              <img src="${assetPrefix}assets/featured-stadium-bg.jpg" alt="" aria-hidden="true" class="vh-ap-perf-bg" onerror="this.style.display='none'">
              <div style="position:relative; z-index:2; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding-bottom:14px; border-bottom:1px solid #1E2E26;">
                <div>
                  <span style="font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:#C1FBD4;">LEADING MARKS</span>
                  <h2 style="font-family:'Inter', Arial, sans-serif; font-size:1.35rem; font-weight:400; letter-spacing:-0.01em; color:#FFFFFF; margin:4px 0 0 0;">Season Performance Metrics</h2>
                </div>
                <span style="font-size:11px; font-weight:600; padding:5px 12px; border-radius:9999px; background:rgba(212,249,224,0.12); color:#C1FBD4; border:1px solid rgba(193,251,212,0.22);">
                  ${window.VH.utils.escapeHTML(siteInfo.season || '2026-2027 SEASON')}
                </span>
              </div>

              <div class="vh-ap-perf-grid">
                ${schema.map(field => {
              const rawVal = athlete.stats ? athlete.stats[field.key] : null;
              const hasMetric = rawVal !== undefined && rawVal !== null && rawVal !== '';
              const athleteVal = hasMetric ? rawVal : null;
              const metricAgg = aggregates.metrics[field.key];
              const squadAvg = metricAgg ? metricAgg.average : 0;
              const topVal = metricAgg ? metricAgg.max : (field.max || 100);
              let pct = 0;
              if (athleteVal !== null && topVal > 0) {
                pct = Math.min(100, Math.max(10, Math.round((Number(athleteVal) / topVal) * 100)));
              }
              return `
                    <div class="vh-ap-perf-tile">
                      <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:rgba(255,255,255,0.8);">
                        ${window.VH.utils.escapeHTML(field.label)}
                      </div>
                      <div class="vh-ap-perf-val vh-ap-tabular">
                        ${athleteVal !== null ? window.VH.services.stats.formatStat(athlete.categoryId, field.key, athleteVal) : '—'}
                      </div>
                      <div style="font-size:11px; color:#86EFAC; font-weight:600; margin-top:6px;">
                        Squad Avg: ${window.VH.services.stats.formatStat(athlete.categoryId, field.key, squadAvg)}
                      </div>
                      <div style="width:100%; height:4px; background:rgba(255,255,255,0.16); border-radius:9999px; margin-top:10px; overflow:hidden;">
                        <div class="vh-ap-perf-bar-fill" style="width:${pct}%; height:100%; background:#22C55E; border-radius:9999px;"></div>
                      </div>
                    </div>
                  `;
            }).join('')}
              </div>
            </section>

            <!-- 6. MATCH HISTORY (RECENT RESULTS) & UPCOMING EVENTS (NEXT MATCHES) -->
            <div class="vh-ap-two-col vh-ap-reveal" style="--vh-delay:240ms;" data-ap-section="matches">
              <!-- Recent Results -->
              <section class="vh-ap-card">
                <div>
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M8 2h8a2 2 0 0 1 2 2v6a6 6 0 0 1-12 0V4a2 2 0 0 1 2-2z"/></svg>
                      <span>Recent Results</span>
                    </h2>
                    <button type="button" class="text-xs font-bold text-[#14532D] hover:underline" style="background:none; border:none; cursor:pointer;" onclick="window.VH.athlete.switchProfileTab('matches')">View All →</button>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:10px;">
                    ${pastGames.length === 0 ? `
                      <div style="padding:24px; text-align:center; font-size:12px; color:#64748B; background:#F8FAFC; border-radius:12px;">
                        No completed matches recorded yet for this season.
                      </div>
                    ` : pastGames.slice(0, 4).map(g => `
                      <div class="vh-ap-match-row">
                        <div>
                          <div style="font-size:13px; font-weight:700; color:#0F172A;">
                            ${window.VH.utils.escapeHTML(g.homeTeam || category.teamName)} vs ${window.VH.utils.escapeHTML(g.awayTeam || g.opponent || 'Opponent')}
                          </div>
                          <div style="font-size:11px; color:#64748B; margin-top:2px;">
                            ${window.VH.utils.escapeHTML(category.name)} • ${window.VH.utils.escapeHTML(g.division || g.divisionId || category.genderDivision || category.gender || 'Varsity')} • ${window.VH.utils.formatDate(g.date)}
                          </div>
                        </div>
                        <div style="font-family:var(--vh-font-serif); font-size:1rem; font-weight:800; color:#14532D; background:#F0FDF4; border:1px solid #BBF7D0; padding:4px 12px; border-radius:9999px; white-space:nowrap;">
                          ${g.homeScore ?? '-'} : ${g.awayScore ?? '-'}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </section>

              <!-- Next Matches / Events -->
              <section class="vh-ap-card">
                <div>
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      <span>Next Matches / Events</span>
                    </h2>
                    <button type="button" class="text-xs font-bold text-[#14532D] hover:underline" style="background:none; border:none; cursor:pointer;" onclick="window.VH.athlete.switchProfileTab('matches')">View All →</button>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:10px;">
                    ${upcomingGames.length === 0 ? `
                      <div style="padding:24px; text-align:center; font-size:12px; color:#64748B; background:#F8FAFC; border-radius:12px;">
                        No upcoming fixtures scheduled for this team.
                      </div>
                    ` : upcomingGames.slice(0, 4).map(g => `
                      <div class="vh-ap-match-row">
                        <div>
                          <div style="font-size:13px; font-weight:700; color:#0F172A;">
                            ${window.VH.utils.escapeHTML(g.homeTeam || category.teamName)} vs ${window.VH.utils.escapeHTML(g.awayTeam || g.opponent || 'Opponent')}
                          </div>
                          <div style="font-size:11px; color:#64748B; margin-top:2px;">
                            ${window.VH.utils.escapeHTML(g.division || g.divisionId || category.genderDivision || category.gender || 'Varsity')} • ${window.VH.utils.formatDate(g.date)} • ${window.VH.utils.escapeHTML(g.time || 'TBA')} • ${window.VH.utils.escapeHTML(g.venue || 'Main Arena')}
                          </div>
                        </div>
                        <span style="font-size:10px; font-weight:800; text-transform:uppercase; padding:4px 10px; border-radius:9999px; background:#14532D; color:#FFFFFF; white-space:nowrap;">
                          ${window.VH.utils.escapeHTML(g.status || 'Scheduled')}
                        </span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </section>
            </div>

            <!-- 6a. COACH-PUBLISHED TRAINING SCHEDULES (Asia/Manila + Read Tracking) -->
            ${(() => {
          const coachScheds = window.VH.coachOps ? window.VH.coachOps.getAthleteSchedules(athlete.id) : [];
          return `
                <section class="vh-ap-card vh-ap-reveal" style="--vh-delay:250ms;" data-ap-section="matches" id="vh-ap-training-schedules">
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title">
                      <span>Team Practice &amp; Training Schedules</span>
                    </h2>
                    <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">${coachScheds.length} ${coachScheds.length === 1 ? 'SESSION' : 'SESSIONS'}</span>
                  </div>
                  ${coachScheds.length === 0 ? `
                    <div style="padding:20px; text-align:center; font-size:12px; color:#64748B; background:#F8FAFC; border:1px dashed #CBD5E1;">
                      No practice or training schedules published by your coach yet.
                    </div>
                  ` : `
                    <div style="display:flex; flex-direction:column; gap:12px;">
                      ${coachScheds.map(s => {
            const startFmt = window.VH.utils.formatTime(s.startTime);
            const endFmt = window.VH.utils.formatTime(s.endTime);
            const dateFmt = window.VH.utils.formatDate(s.date, 'long');
            const coachLabel = /^coach\b/i.test(s.authorName || '') ? s.authorName : ('Coach ' + (s.authorName || 'Staff'));
            const typeLabel = s.type === 'training' ? 'TRAINING' : 'PRACTICE';
            return `
                          <button type="button" class="vh-ap-match-row" style="width:100%; text-align:left; cursor:pointer; display:flex; flex-direction:column; align-items:stretch; gap:10px; ${s.inAppState === 'unread' ? 'border-left:3px solid #14532D; background:#F0FDF4;' : ''}" onclick="window.VH.athlete.openTrainingSchedule('${s.id}', '${athlete.id}')">
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; border-bottom:1px solid #E2E8F0; padding-bottom:8px;">
                              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <span style="font-size:10px; font-weight:800; padding:2px 8px; background:#14532D; color:#FFFFFF; border-radius:3px;">${typeLabel}</span>
                                <span style="font-size:14px; font-weight:700; color:#0F172A;">${window.VH.utils.escapeHTML(s.title)}</span>
                                ${s.approvedByLabel ? `<span style="font-size:10px; font-weight:800; padding:2px 8px; background:#DCFCE7; color:#15803D; border:1px solid #86EFAC; border-radius:3px;">✓ ${window.VH.utils.escapeHTML(s.approvedByLabel)}</span>` : ''}
                                ${s.status === 'cancelled' ? '<span style="font-size:10px; font-weight:800; padding:2px 6px; background:#DC2626; color:#FFFFFF; border-radius:3px;">CANCELLED</span>' : ''}
                                ${(s.version || 1) > 1 && s.status !== 'cancelled' ? '<span style="font-size:10px; font-weight:800; padding:2px 6px; background:#B45309; color:#FFFFFF; border-radius:3px;">UPDATED</span>' : ''}
                                ${s.inAppState === 'unread' ? '<span style="font-size:10px; font-weight:800; padding:2px 6px; background:#22C55E; color:#0F172A; border-radius:3px;">NEW</span>' : ''}
                              </div>
                              <span style="font-size:11px; font-weight:700; color:#14532D;">${s.inAppState === 'read' ? '✓ Read' : 'Mark Read →'}</span>
                            </div>

                            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; font-size:12px;">
                              <div>
                                <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#64748B;">WHO</div>
                                <div style="font-weight:700; color:#0F172A; margin-top:2px;">${window.VH.utils.escapeHTML(s.sportName || category.name)} (${window.VH.utils.escapeHTML(s.divisionId || 'Varsity')})</div>
                                <div style="font-size:11px; color:#475569;">Posted by ${window.VH.utils.escapeHTML(coachLabel)}${s.approvedByLabel ? ' • ' + window.VH.utils.escapeHTML(s.approvedByLabel) : ''}</div>
                              </div>
                              <div>
                                <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#64748B;">WHAT</div>
                                <div style="font-weight:700; color:#0F172A; margin-top:2px;">${typeLabel}: ${window.VH.utils.escapeHTML(s.title)}</div>
                                ${s.notes ? `<div style="font-size:11px; color:#475569;">${window.VH.utils.escapeHTML(s.notes)}</div>` : `<div style="font-size:11px; color:#64748B;">Scheduled team session</div>`}
                              </div>
                              <div>
                                <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#64748B;">WHERE</div>
                                <div style="font-weight:700; color:#0F172A; margin-top:2px;">${window.VH.utils.escapeHTML(s.venue)}</div>
                                <div style="font-size:11px; color:#475569;">${window.VH.utils.escapeHTML(category.teamName || 'Varsity Facility')}</div>
                              </div>
                              <div>
                                <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#64748B;">WHEN</div>
                                <div style="font-weight:700; color:#0F172A; margin-top:2px;">${window.VH.utils.escapeHTML(dateFmt)}</div>
                                <div style="font-size:11px; color:#14532D; font-weight:600;">${window.VH.utils.escapeHTML(startFmt)} – ${window.VH.utils.escapeHTML(endFmt)} (Asia/Manila)</div>
                              </div>
                            </div>
                          </button>
                        `;
          }).join('')}
                    </div>
                  `}
                </section>
              `;
        })()}

            <!-- 6b. DEDICATED CONFERENCE STANDINGS TABLES (Men's & Women's Divisions) -->
            ${(() => {
              const allStandingsGames = window.VH.records.games.list();
              const customDivTeams = (window.VH.records.teams && typeof window.VH.records.teams.list === 'function')
                ? window.VH.records.teams.list(t => t.categoryId === athlete.categoryId)
                : [];
              const divStandings = (window.VH.services.standings && typeof window.VH.services.standings.calculateByDivision === 'function')
                ? window.VH.services.standings.calculateByDivision(allStandingsGames, athlete.categoryId, category.teamName, standingsRecord && standingsRecord.overrides, customDivTeams)
                : { mens: [], womens: [] };
              const renderAthDivTable = (divLabel, divRows) => `
                <div style="margin-top:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                    <span style="font-size:12px; font-weight:800; color:#0F172A;">${window.VH.utils.escapeHTML(category.name)} — ${divLabel}</span>
                    <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">${divRows.length} TEAMS</span>
                  </div>
                  ${divRows.length === 0 ? `
                    <div style="padding:20px; text-align:center; font-size:12px; color:#64748B; background:#F8FAFC; border:1px dashed #CBD5E1;">
                      No record yet for ${window.VH.utils.escapeHTML(category.name)} (${divLabel}).
                    </div>
                  ` : `
                    <div style="overflow-x:auto; border:1px solid #E2E8F0;">
                      <table class="w-full text-left border-collapse" style="font-size:13px;">
                        <thead>
                          <tr style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; font-size:11px; font-weight:700; text-transform:uppercase; color:#64748B;">
                            <th style="padding:10px 12px;">Rank</th>
                            <th style="padding:10px 12px;">Team</th>
                            <th style="padding:10px 10px; text-align:center;">P</th>
                            <th style="padding:10px 10px; text-align:center;">W</th>
                            <th style="padding:10px 10px; text-align:center;">L</th>
                            <th style="padding:10px 10px; text-align:center;">PTS</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${divRows.map((t, idx) => `
                            <tr style="border-bottom:1px solid #F1F5F9; ${t.isHomeTeam ? 'background:#F0FDF4; font-weight:700;' : ''}">
                              <td style="padding:10px 12px; color:#14532D; font-weight:800;">#${t.rank || idx + 1}</td>
                              <td style="padding:10px 12px;">
                                <div style="display:flex; align-items:center; gap:8px;">
                                  <span style="display:inline-flex; background:#16211B; padding:2px; border-radius:3px;">${window.VH.utils.getTeamBadge(t.team, 24)}</span>
                                  <span style="color:#0F172A;">${window.VH.utils.escapeHTML(t.team)}</span>
                                  ${t.isHomeTeam ? '<span style="font-size:10px; padding:1px 6px; background:#14532D; color:#FFFFFF; border-radius:3px;">YOUR TEAM</span>' : ''}
                                </div>
                              </td>
                              <td style="padding:10px 10px; text-align:center;">${t.played ?? 0}</td>
                              <td style="padding:10px 10px; text-align:center; color:#15803D;">${t.won ?? 0}</td>
                              <td style="padding:10px 10px; text-align:center; color:#B91C1C;">${t.lost ?? 0}</td>
                              <td style="padding:10px 10px; text-align:center; font-weight:800; color:#0F172A;">${t.pts ?? 0}</td>
                            </tr>
                          `).join('')}
                        </tbody>
                      </table>
                    </div>
                  `}
                </div>
              `;
              return `
                <section class="vh-ap-card vh-ap-reveal" style="--vh-delay:260ms;" data-ap-section="standings" id="vh-ap-standings-section">
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                      <span>Conference Standings — ${window.VH.utils.escapeHTML(category.name)}</span>
                    </h2>
                    <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">MEN'S &amp; WOMEN'S</span>
                  </div>
                  ${renderAthDivTable("Men's Division", divStandings.mens)}
                  ${renderAthDivTable("Women's Division", divStandings.womens)}
                </section>
              `;
            })()}

            <!-- 7. STUDENT MAILBOX (Admin Clearance Responses) -->
            <section class="vh-ap-card vh-ap-reveal" style="--vh-delay:280ms;" data-ap-section="mailbox" id="vh-ap-mailbox-section">
              <div class="vh-ap-card-head" style="flex-wrap:wrap;">
                <h2 class="vh-ap-card-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  <span>Student Mailbox</span>
                </h2>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="vh-pill-tag" style="background:${unreadMailboxCount > 0 ? '#DCFCE7' : '#F8FAFC'}; color:#14532D;">
                    ${unreadMailboxCount > 0 ? `${unreadMailboxCount} UNREAD` : `${athleteInbox.length} MESSAGES`}
                  </span>
                  ${athleteInbox.length > 0 ? `
                    <button type="button" id="btn-ap-mark-all-read" class="vh-pill-btn vh-pill-btn--outline" style="font-size:11px; padding:5px 10px; min-height:32px;" onclick="window.VH.athlete.markAllAthleteMessagesRead('${athlete.id}')">
                      Mark All Read
                    </button>
                    <button type="button" id="btn-ap-clear-mailbox" class="vh-pill-btn vh-pill-btn--outline" style="font-size:11px; padding:5px 10px; min-height:32px; color:#B91C1C; border-color:#FECACA;" onclick="window.VH.athlete.clearAthleteMailbox('${athlete.id}')">
                      Clear Mailbox
                    </button>
                  ` : ''}
                </div>
              </div>

              <div style="display:flex; flex-direction:column; gap:10px;">
                ${athleteInbox.length === 0 ? `
                  <div style="padding:24px; text-align:center; font-size:12px; color:#64748B; background:#F8FAFC; border:1px dashed #CBD5E1;">
                    No messages yet. Administrative responses to your medical clearance requests will appear here.
                  </div>
                ` : athleteInbox.map(msg => `
                  <button
                    type="button"
                    class="vh-ap-match-row"
                    style="width:100%; text-align:left; cursor:pointer; ${!msg.read ? 'border-left:3px solid #14532D; background:#F0FDF4;' : ''}"
                    onclick="window.VH.athlete.openAthleteMessage('${msg.id}', '${athlete.id}')"
                  >
                    <div style="min-width:0; flex:1;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:13px; font-weight:${!msg.read ? '800' : '700'}; color:#0F172A;">
                          ${window.VH.utils.escapeHTML(msg.subject)}
                        </span>
                        ${!msg.read ? '<span style="font-size:10px; font-weight:800; padding:2px 6px; background:#14532D; color:#FFFFFF; border-radius:3px;">NEW</span>' : ''}
                      </div>
                      <div style="font-size:12px; color:#475569; margin-top:3px;">
                        ${window.VH.utils.escapeHTML(msg.body)}
                      </div>
                      <div style="font-size:11px; color:#64748B; margin-top:4px;">
                        From: ${window.VH.utils.escapeHTML(msg.from || 'Athletic Admin')} • ${window.VH.utils.formatDate(msg.createdAt, 'short')}
                      </div>
                    </div>
                    <span style="font-size:11px; font-weight:700; color:#14532D; white-space:nowrap;">
                      ${msg.read ? 'Read' : 'Open →'}
                    </span>
                  </button>
                `).join('')}
              </div>
            </section>

            <!-- 7b. COACH-TO-ATHLETE MESSAGES (Assigned Coaches Only) -->
            ${(() => {
          const coachMsgs = window.VH.coachOps ? window.VH.coachOps.getMessagesForAthlete(athlete.id, 'athlete') : [];
          return `
                <section class="vh-ap-card vh-ap-reveal" style="--vh-delay:300ms;" data-ap-section="mailbox" id="vh-ap-coach-messages">
                  <div class="vh-ap-card-head">
                    <h2 class="vh-ap-card-title"><span>Coach Messages</span></h2>
                    <span class="vh-pill-tag">${coachMsgs.length} MESSAGES</span>
                  </div>
                  ${coachMsgs.length === 0 ? `
                    <div style="padding:20px; text-align:center; font-size:12px; color:#64748B; background:#F8FAFC; border:1px dashed #CBD5E1;">
                      No messages from your assigned coaches yet.
                    </div>
                  ` : `
                    <div style="display:flex; flex-direction:column; gap:8px;">
                      ${coachMsgs.slice(0, 10).map(m => `
                        <div class="vh-ap-match-row">
                          <div style="min-width:0; flex:1;">
                            <div style="font-size:12px; font-weight:700; color:#0F172A;">
                              ${m.senderRole === 'coach' ? `Coach ${window.VH.utils.escapeHTML(m.coachName)}` : 'You'}
                            </div>
                            <div style="font-size:12px; color:#334155; margin-top:2px;">${window.VH.utils.escapeHTML(m.body)}</div>
                          </div>
                          <span style="font-size:11px; color:#64748B;">${window.VH.utils.formatDate(m.sentAt, 'short')}</span>
                        </div>
                      `).join('')}
                    </div>
                  `}
                </section>
              `;
        })()}

            <!-- 8. CLEARANCE POLICY & ATHLETE ELIGIBILITY PROTOCOL -->
            <section class="vh-ap-card vh-ap-reveal" style="--vh-delay:320ms;" data-ap-section="policy" id="vh-ap-policy-section">
              ${this.renderClearancePolicyMarkup(athlete, clearance, effectiveCleared, bmiEval, validUntilFmt)}
            </section>

          </div>
        </div>
      `;

      const initialTab = this._activeTab || 'bio';
      this.switchProfileTab(initialTab);
      this.animateTickers(mount);
      this.bindCrossTabRefresh(athlete.id, mount);
      if (window.VH.motion && typeof window.VH.motion.mountScrollReveals === 'function') {
        window.VH.motion.mountScrollReveals(mount);
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    bindCrossTabRefresh: function (athleteId, mount) {
      if (this._crossTabBound) return;
      this._crossTabBound = true;
      let lastRefreshAt = 0;
      const refreshIfActive = () => {
        const now = Date.now();
        if (now - lastRefreshAt < 800) return;
        lastRefreshAt = now;
        const sess = this.getSession();
        const root = document.getElementById('athlete-app-root');
        if (!sess || !sess.athleteId || !root) return;
        const fresh = window.VH.records.athletes.get(sess.athleteId);
        if (fresh) this.renderDashboard(fresh, root);
      };
      if (window.VH.clearanceRequests && typeof window.VH.clearanceRequests.bindStorageSync === 'function') {
        window.VH.clearanceRequests.bindStorageSync(refreshIfActive);
      }
      if (typeof window.addEventListener === 'function') {
        window.addEventListener('focus', refreshIfActive);
      }
    },

    openTrainingSchedule: function (scheduleId, athleteId) {
      if (window.VH.coachOps) {
        window.VH.coachOps.markDeliveryRead(scheduleId, athleteId);
        this.notify('Schedule marked as read.');
        const fresh = window.VH.records.athletes.get(athleteId);
        const mount = document.getElementById('athlete-app-root');
        if (fresh && mount) this.renderDashboard(fresh, mount);
      }
    },

    markAllAthleteMessagesRead: function (athleteId) {
      const cr = window.VH.clearanceRequests;
      if (!cr) return;
      cr.markAllRead(athleteId);
      this.notify('All mailbox messages marked as read.');
      const fresh = window.VH.records.athletes.get(athleteId);
      const mount = document.getElementById('athlete-app-root');
      if (fresh && mount) this.renderDashboard(fresh, mount);
    },

    clearAthleteMailbox: function (athleteId) {
      const cr = window.VH.clearanceRequests;
      if (!cr) return;
      cr.clearMailbox(athleteId);
      this.notify('Student Mailbox cleared.');
      const fresh = window.VH.records.athletes.get(athleteId);
      const mount = document.getElementById('athlete-app-root');
      if (fresh && mount) this.renderDashboard(fresh, mount);
    },

    openAthleteMessage: function (messageId, athleteId) {
      const cr = window.VH.clearanceRequests;
      if (!cr) return;
      const inbox = cr.getAthleteInbox(athleteId);
      const msg = inbox.find(m => m.id === messageId);
      if (!msg) return;
      cr.markRead(messageId);

      const existing = document.getElementById('vh-ap-msg-modal');
      if (existing) existing.remove();
      const modal = document.createElement('div');
      modal.id = 'vh-ap-msg-modal';
      modal.className = 'vh-anim-modal-backdrop';
      modal.innerHTML = `
        <div class="vh-anim-modal-card" style="max-width:480px;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid #E2E8F0;">
            <div>
              <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">STUDENT MAILBOX</span>
              <h3 style="font-size:1.15rem; font-weight:700; color:#0F172A; margin:6px 0 0 0;">${window.VH.utils.escapeHTML(msg.subject)}</h3>
            </div>
            <button type="button" class="vh-cat-modal-close" id="ap-msg-close" aria-label="Close message">✕</button>
          </div>
          <div style="font-size:12px; color:#64748B; margin-bottom:12px;">
            From: <strong style="color:#0F172A;">${window.VH.utils.escapeHTML(msg.from)}</strong> • ${window.VH.utils.formatDate(msg.createdAt, 'long')}
          </div>
          <div style="padding:16px; background:#F8FAFC; border:1px solid #E2E8F0; font-size:13px; color:#0F172A; line-height:1.6;">
            ${window.VH.utils.escapeHTML(msg.body)}
          </div>
          ${msg.decision === 'approved' && msg.validUntil ? `
            <div style="margin-top:12px; padding:10px 14px; background:#F0FDF4; border:1px solid #BBF7D0; font-size:12px; color:#14532D; font-weight:700;">
              Cleared Date: ${window.VH.utils.formatDate(msg.validFrom)} • Valid Until: ${window.VH.utils.formatDate(msg.validUntil)}
            </div>
          ` : ''}
          <div style="display:flex; justify-content:flex-end; margin-top:18px;">
            <button type="button" class="vh-pill-btn" id="ap-msg-ok" style="font-size:12px; background:#14532D; border-color:#14532D;">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeAndRefresh = () => {
        modal.remove();
        const fresh = window.VH.records.athletes.get(athleteId);
        const mount = document.getElementById('athlete-app-root');
        if (fresh && mount) this.renderDashboard(fresh, mount);
      };
      document.getElementById('ap-msg-close').onclick = closeAndRefresh;
      document.getElementById('ap-msg-ok').onclick = closeAndRefresh;
    },

    buildClearancePdf: function (kind, athlete) {
      const ath = athlete || {};
      const fullName = ((ath.firstName || '') + ' ' + (ath.lastName || '')).trim() || 'Student-Athlete';
      const cat = (window.VH.records && window.VH.records.categories && ath.categoryId)
        ? window.VH.records.categories.get(ath.categoryId)
        : null;
      const sportName = cat ? cat.name : (ath.categoryId || 'Varsity Athletics');
      const divName = ath.division || ath.gender || 'Varsity';
      const safePdfStr = (s) => String(s || '').replace(/[^\x20-\x7E]/g, ' ').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      const isInjury = kind === 'injury';
      const formCode = isInjury ? 'VH-MED-INJURY-2026' : 'VH-MED-NEW-2026';
      const formTitle = isInjury ? 'INJURED PLAYER RETURN-TO-PLAY CLEARANCE' : 'NEW PLAYER PRE-PARTICIPATION MEDICAL CLEARANCE';
      const filename = isInjury
        ? `VarsityHub_Injury_Clearance_${String(ath.id || 'athlete').replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`
        : `VarsityHub_New_Player_Clearance_${String(ath.id || 'athlete').replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;

      const lines = [
        { y: 748, font: 'F2', size: 10, text: 'APEX STATE UNIVERSITY - VARSITYHUB ATHLETICS' },
        { y: 726, font: 'F2', size: 15, text: formTitle },
        { y: 706, font: 'F1', size: 10, text: `Form Code: ${formCode}    Track: ${isInjury ? 'Injury Return Evaluation' : 'New / Annual Pre-Participation'}` },
        { y: 676, font: 'F2', size: 11, text: '1. STUDENT-ATHLETE RECORD' },
        { y: 656, font: 'F1', size: 10, text: `Full Name: ${fullName}      Athlete ID: ${ath.id || 'N/A'}      Jersey: #${ath.jerseyNo || 'N/A'}` },
        { y: 638, font: 'F1', size: 10, text: `Discipline & Division: ${sportName} (${divName})      Height/Weight: ${ath.heightCm || '--'} cm / ${ath.weightKg || '--'} kg` },
        { y: 610, font: 'F2', size: 11, text: isInjury ? '2. INJURY & REHABILITATION EVALUATION' : '2. PRE-PARTICIPATION MEDICAL SCREENING' },
        { y: 590, font: 'F1', size: 10, text: isInjury ? `Reported Injury / Expected Return: ${ath.injuredUntil || 'Consult Athletic Trainer'}` : 'Physical Vitals / Cardiovascular / Musculoskeletal Check: ____________________________' },
        { y: 570, font: 'F1', size: 10, text: isInjury ? 'Rehab Protocol & Functional Readiness Notes: ________________________________________' : 'Allergies / Chronic Conditions / Medications: _______________________________________' },
        { y: 540, font: 'F2', size: 11, text: '3. ATTENDING PHYSICIAN CERTIFICATION' },
        { y: 520, font: 'F1', size: 10, text: isInjury ? '[  ] CLEARED FOR FULL RETURN TO PLAY      [  ] CLEARED W/ RESTRICTIONS      [  ] EXTEND HOLD' : '[  ] CLEARED FOR FULL INTERCOLLEGIATE COMPETITION      [  ] HOLD / FURTHER REVIEW REQUIRED' },
        { y: 486, font: 'F1', size: 10, text: 'Physician Name & License #: ______________________________   Date Examined: ____________' },
        { y: 458, font: 'F1', size: 10, text: 'Physician Signature & Official Stamp: ____________________________________________________' },
        { y: 422, font: 'F1', size: 9, text: 'Upload signed scan or PDF in the VarsityHub Athlete Portal Clearance Request dialog (max 500 KB).' }
      ];

      const pdfOps = ['0.75 w 48 696 m 564 696 l S 48 440 m 564 440 l S'];
      lines.forEach(l => {
        pdfOps.push(`BT /${l.font} ${l.size} Tf 48 ${l.y} Td (${safePdfStr(l.text)}) Tj ET`);
      });
      const streamData = pdfOps.join('\n');

      const objects = [
        '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
        '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
        '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
        '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
        '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
        `6 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`
      ];

      let pdf = '%PDF-1.4\n';
      const offsets = [0];
      objects.forEach(obj => {
        offsets.push(pdf.length);
        pdf += obj;
      });
      const xrefOffset = pdf.length;
      pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
      for (let i = 1; i <= objects.length; i++) {
        pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
      }
      pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

      const sizeBytes = pdf.length;
      const sizeLabel = (sizeBytes / 1024).toFixed(1) + ' KB';
      return { filename: filename, pdfContent: pdf, sizeBytes: sizeBytes, sizeLabel: sizeLabel };
    },

    downloadClearancePdf: function (kind, athlete) {
      const built = this.buildClearancePdf(kind, athlete);
      return new Promise((resolve) => {
        try {
          if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            const blob = new Blob([built.pdfContent], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = built.filename;
            a.style.display = 'none';
            document.body.appendChild(a);
            if (typeof a.click === 'function') a.click();
            setTimeout(() => {
              try { if (a.parentNode) a.remove(); URL.revokeObjectURL(url); } catch (_) {}
            }, 400);
          }
        } catch (_) {}
        setTimeout(() => resolve(built), 620);
      });
    },

    openClearanceRequestModal: function (athleteId) {
      const athlete = window.VH.records.athletes.get(athleteId);
      const cr = window.VH.clearanceRequests;
      if (!athlete || !cr) return;
      if (cr.getActiveRequest(athleteId)) {
        this.notify('Your request has been sent to the admin wait for it to be approved');
        return;
      }

      const existing = document.getElementById('vh-ap-req-modal');
      if (existing) existing.remove();

      const isInjuredAth = String(athlete.status || '').trim() === 'Injured';
      let selectedClearanceType = isInjuredAth ? 'returning_player' : 'new_player';
      const newPdfMeta = this.buildClearancePdf('new', athlete);
      const injPdfMeta = this.buildClearancePdf('injury', athlete);

      let attachedFile = null;
      let isSubmitting = false;

      const modal = document.createElement('div');
      modal.id = 'vh-ap-req-modal';
      modal.className = 'vh-anim-modal-backdrop';
      modal.innerHTML = `
        <div class="vh-anim-modal-card" style="max-width:580px; max-height:90vh; overflow-y:auto;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid #E2E8F0; gap:10px; flex-wrap:wrap;">
            <div>
              <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">CLEARANCE APPLICATION</span>
              <h3 style="font-size:1.2rem; font-weight:700; color:#0F172A; margin:6px 0 0 0;">Send approval request to admin?</h3>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <button type="button" id="btn-ap-req-view-policy" class="vh-pill-btn vh-pill-btn--outline" style="font-size:11px; padding:6px 10px; min-height:32px;" onclick="window.VH.athlete.openClearancePolicyModal('${athlete.id}')">Policy &amp; Protocol</button>
              <button type="button" class="vh-cat-modal-close" id="ap-req-close" aria-label="Close modal">✕</button>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:16px;">
            <!-- Player Status Choice: New Player vs Returning Player -->
            <div style="padding:14px; background:#F8FAFC; border:1px solid #E2E8F0;">
              <div style="font-size:11px; font-weight:800; color:#14532D; text-transform:uppercase; letter-spacing:0.06em;">Approval Type • Choose Player Status</div>
              <p style="font-size:12px; color:#475569; margin:4px 0 10px 0;">Select whether this approval request is for a New Player or a Returning Player:</p>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;" role="radiogroup" aria-label="Approval player type">
                <button type="button" id="btn-ap-type-new" role="radio" aria-checked="${selectedClearanceType === 'new_player' ? 'true' : 'false'}" style="text-align:left; padding:10px 12px; border:2px solid ${selectedClearanceType === 'new_player' ? '#14532D' : '#CBD5E1'}; background:${selectedClearanceType === 'new_player' ? '#F0FDF4' : '#FFFFFF'}; border-radius:8px; cursor:pointer;">
                  <div style="font-size:12px; font-weight:800; color:#0F172A;">New Player</div>
                  <div style="font-size:11px; color:#64748B; margin-top:2px;">First-time varsity onboarding or annual clearance</div>
                </button>
                <button type="button" id="btn-ap-type-returning" role="radio" aria-checked="${selectedClearanceType === 'returning_player' ? 'true' : 'false'}" style="text-align:left; padding:10px 12px; border:2px solid ${selectedClearanceType === 'returning_player' ? '#14532D' : '#CBD5E1'}; background:${selectedClearanceType === 'returning_player' ? '#F0FDF4' : '#FFFFFF'}; border-radius:8px; cursor:pointer;">
                  <div style="font-size:12px; font-weight:800; color:#0F172A;">Returning Player</div>
                  <div style="font-size:11px; color:#64748B; margin-top:2px;">Returning roster member or post-injury return to play</div>
                </button>
              </div>
            </div>

            <!-- Step 1: 2 Separate Auto-Downloadable PDFs (No Print Page) -->
            <div style="padding:14px; background:#F8FAFC; border:1px solid #E2E8F0;">
              <div style="font-size:11px; font-weight:800; color:#14532D; text-transform:uppercase; letter-spacing:0.06em;">Step 1 • Download Official Clearance PDF Form (2 PDFs)</div>
              <p style="font-size:12px; color:#475569; margin:6px 0 12px 0; line-height:1.5;">
                Tap a button below to automatically download the matching PDF file directly to your device, have it signed by the physician, and upload below.
              </p>
              <div style="display:grid; grid-template-columns:1fr; gap:10px;">
                <div id="ap-pdf-card-new" style="padding:12px; background:#FFFFFF; border:1px solid ${selectedClearanceType === 'new_player' ? '#14532D' : '#E2E8F0'}; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                  <div style="min-width:0; flex:1 1 220px;">
                    <div style="font-size:12px; font-weight:700; color:#0F172A;">1. New Player Medical Clearance (.pdf) ${!isInjuredAth ? '<span style="font-size:10px; font-weight:800; color:#15803D; margin-left:4px;">(Standard)</span>' : ''}</div>
                    <div style="font-size:11px; color:#64748B;">For incoming / new varsity athletes and annual pre-participation clearance.</div>
                  </div>
                  <div id="dl-btn-mount-new-pdf"></div>
                </div>
                <div id="ap-pdf-card-injury" style="padding:12px; background:${isInjuredAth ? '#FEF2F2' : '#FFFFFF'}; border:1px solid ${isInjuredAth || selectedClearanceType === 'returning_player' ? (isInjuredAth ? '#DC2626' : '#14532D') : '#E2E8F0'}; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                  <div style="min-width:0; flex:1 1 220px;">
                    <div style="font-size:12px; font-weight:700; color:${isInjuredAth ? '#991B1B' : '#0F172A'};">2. Injured / Returning Player Return-to-Play Clearance (.pdf) ${isInjuredAth ? '<span style="font-size:10px; font-weight:800; color:#DC2626; margin-left:4px;">(Required for Injury)</span>' : ''}</div>
                    <div style="font-size:11px; color:#64748B;">Dedicated injury recovery &amp; physician return-to-play clearance file.</div>
                  </div>
                  <div id="dl-btn-mount-injury-pdf"></div>
                </div>
              </div>
            </div>

            <!-- Step 2 -->
            <div style="padding:14px; background:#F8FAFC; border:1px solid #E2E8F0;">
              <div style="font-size:11px; font-weight:800; color:#14532D; text-transform:uppercase; letter-spacing:0.06em;">Step 2 • Upload Signed Clearance Photo or PDF</div>
              <p style="font-size:12px; color:#475569; margin:6px 0 10px 0; line-height:1.5;">
                With the signed soft copy or hard copy in hand, upload a photo or PDF scan (max 500 KB).
              </p>
              <input type="file" id="ap-req-file-input" accept="image/*,application/pdf" style="font-size:12px; color:#0F172A; width:100%;">
              <div id="ap-req-file-error" class="hidden" style="margin-top:8px; padding:8px 10px; background:#FEF2F2; border:1px solid #FECACA; color:#B91C1C; font-size:12px; font-weight:600;"></div>
              <div id="ap-req-file-preview" class="hidden" style="margin-top:10px; padding:10px; background:#FFFFFF; border:1px solid #E2E8F0; display:flex; align-items:center; justify-content:space-between; gap:10px;"></div>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px; padding-top:18px; margin-top:18px; border-top:1px solid #E2E8F0;">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline" id="ap-req-cancel" style="font-size:12px;">Cancel</button>
            <button type="button" class="vh-pill-btn" id="ap-req-send" style="font-size:12px; background:#14532D; border-color:#14532D; opacity:0.5; cursor:not-allowed;" disabled>Send to Admin →</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const newMount = document.getElementById('dl-btn-mount-new-pdf');
      const injMount = document.getElementById('dl-btn-mount-injury-pdf');
      if (window.VH.motion && typeof window.VH.motion.DownloadButton === 'function') {
        window.VH.motion.DownloadButton(newMount, {
          id: 'btn-dl-new-player-pdf',
          label: 'New Player PDF',
          size: newPdfMeta.sizeLabel,
          onDownload: () => this.downloadClearancePdf('new', athlete)
        });
        window.VH.motion.DownloadButton(injMount, {
          id: 'btn-dl-injury-clearance-pdf',
          label: 'Injury Clearance PDF',
          size: injPdfMeta.sizeLabel,
          variant: isInjuredAth ? 'crimson' : 'ink',
          onDownload: () => this.downloadClearancePdf('injury', athlete)
        });
      } else {
        if (newMount) {
          newMount.innerHTML = `<button type="button" id="btn-dl-new-player-pdf" class="vh-pill-btn vh-pill-btn--outline text-xs">New Player PDF (${newPdfMeta.sizeLabel})</button>`;
          document.getElementById('btn-dl-new-player-pdf').onclick = () => this.downloadClearancePdf('new', athlete);
        }
        if (injMount) {
          injMount.innerHTML = `<button type="button" id="btn-dl-injury-clearance-pdf" class="vh-pill-btn vh-pill-btn--outline text-xs">Injury Clearance PDF (${injPdfMeta.sizeLabel})</button>`;
          document.getElementById('btn-dl-injury-clearance-pdf').onclick = () => this.downloadClearancePdf('injury', athlete);
        }
      }

      const close = () => modal.remove();
      document.getElementById('ap-req-close').onclick = close;
      document.getElementById('ap-req-cancel').onclick = close;

      const btnTypeNew = document.getElementById('btn-ap-type-new');
      const btnTypeRet = document.getElementById('btn-ap-type-returning');
      const pdfCardNew = document.getElementById('ap-pdf-card-new');
      const pdfCardInj = document.getElementById('ap-pdf-card-injury');
      const syncClearanceType = (typeVal) => {
        selectedClearanceType = typeVal === 'returning_player' ? 'returning_player' : 'new_player';
        if (btnTypeNew) {
          btnTypeNew.setAttribute('aria-checked', String(selectedClearanceType === 'new_player'));
          btnTypeNew.style.borderColor = selectedClearanceType === 'new_player' ? '#14532D' : '#CBD5E1';
          btnTypeNew.style.background = selectedClearanceType === 'new_player' ? '#F0FDF4' : '#FFFFFF';
        }
        if (btnTypeRet) {
          btnTypeRet.setAttribute('aria-checked', String(selectedClearanceType === 'returning_player'));
          btnTypeRet.style.borderColor = selectedClearanceType === 'returning_player' ? '#14532D' : '#CBD5E1';
          btnTypeRet.style.background = selectedClearanceType === 'returning_player' ? '#F0FDF4' : '#FFFFFF';
        }
        if (pdfCardNew) {
          pdfCardNew.style.borderColor = selectedClearanceType === 'new_player' ? '#14532D' : '#E2E8F0';
        }
        if (pdfCardInj) {
          pdfCardInj.style.borderColor = isInjuredAth ? '#DC2626' : (selectedClearanceType === 'returning_player' ? '#14532D' : '#E2E8F0');
        }
      };
      if (btnTypeNew) btnTypeNew.onclick = () => syncClearanceType('new_player');
      if (btnTypeRet) btnTypeRet.onclick = () => syncClearanceType('returning_player');

      const fileInput = document.getElementById('ap-req-file-input');
      const errBox = document.getElementById('ap-req-file-error');
      const previewBox = document.getElementById('ap-req-file-preview');
      const sendBtn = document.getElementById('ap-req-send');

      const updateSendState = () => {
        const ready = Boolean(attachedFile && attachedFile.dataUrl) && !isSubmitting;
        sendBtn.disabled = !ready;
        sendBtn.style.opacity = ready ? '1' : '0.5';
        sendBtn.style.cursor = ready ? 'pointer' : 'not-allowed';
      };

      const renderPreview = () => {
        if (!attachedFile) {
          previewBox.classList.add('hidden');
          previewBox.innerHTML = '';
          updateSendState();
          return;
        }
        previewBox.classList.remove('hidden');
        const isImg = attachedFile.type && attachedFile.type.startsWith('image/');
        previewBox.innerHTML = `
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            ${isImg
            ? `<img src="${attachedFile.dataUrl}" alt="Attachment preview" style="width:44px; height:44px; object-fit:cover; border:1px solid #E2E8F0; flex-shrink:0;">`
            : `<div style="width:44px; height:44px; background:#14532D; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; flex-shrink:0;">PDF</div>`}
            <div style="min-width:0;">
              <div style="font-size:12px; font-weight:700; color:#0F172A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${window.VH.utils.escapeHTML(attachedFile.name)}</div>
              <div style="font-size:11px; color:#64748B;">${Math.max(1, Math.round(attachedFile.size / 1024))} KB</div>
            </div>
          </div>
          <button type="button" id="ap-req-remove-file" style="font-size:11px; font-weight:700; color:#B91C1C; padding:4px 8px; border:1px solid #FECACA; background:#FEF2F2; cursor:pointer;">Remove</button>
        `;
        document.getElementById('ap-req-remove-file').onclick = () => {
          attachedFile = null;
          fileInput.value = '';
          renderPreview();
        };
        updateSendState();
      };

      fileInput.onchange = (ev) => {
        errBox.classList.add('hidden');
        const file = ev.target.files && ev.target.files[0];
        if (!file) {
          attachedFile = null;
          renderPreview();
          return;
        }
        const isImage = file.type && file.type.startsWith('image/');
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        if (!isImage && !isPdf) {
          errBox.textContent = 'Unsupported file type. Please upload an image (JPG/PNG) or PDF.';
          errBox.classList.remove('hidden');
          attachedFile = null;
          renderPreview();
          return;
        }

        const reader = new FileReader();
        reader.onload = (loadEv) => {
          const rawUrl = loadEv.target.result;
          if (isImage && typeof document.createElement === 'function') {
            const img = new Image();
            img.onload = () => {
              const maxDim = 1024;
              let w = img.width || 800;
              let h = img.height || 600;
              if (w > maxDim || h > maxDim) {
                const ratio = Math.min(maxDim / w, maxDim / h);
                w = Math.round(w * ratio);
                h = Math.round(h * ratio);
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(img, 0, 0, w, h);
                const compressed = canvas.toDataURL('image/jpeg', 0.78);
                const estBytes = Math.round((compressed.length * 3) / 4);
                if (estBytes > cr.MAX_ATTACHMENT_BYTES) {
                  errBox.textContent = 'Compressed image still exceeds 500 KB. Please choose a smaller photo.';
                  errBox.classList.remove('hidden');
                  attachedFile = null;
                } else {
                  attachedFile = { name: file.name, type: 'image/jpeg', size: estBytes, dataUrl: compressed };
                }
                renderPreview();
                return;
              }
              attachedFile = { name: file.name, type: file.type, size: file.size, dataUrl: rawUrl };
              renderPreview();
            };
            img.src = rawUrl;
          } else {
            if (file.size > cr.MAX_ATTACHMENT_BYTES) {
              errBox.textContent = 'PDF exceeds the 500 KB limit. Please upload a smaller scan or photo.';
              errBox.classList.remove('hidden');
              attachedFile = null;
            } else {
              attachedFile = { name: file.name, type: 'application/pdf', size: file.size, dataUrl: rawUrl };
            }
            renderPreview();
          }
        };
        reader.readAsDataURL(file);
      };

      sendBtn.onclick = () => {
        if (isSubmitting || !attachedFile) return;
        isSubmitting = true;
        updateSendState();
        const res = cr.submitRequest(athlete.id, attachedFile, { clearanceType: selectedClearanceType });
        if (!res.ok) {
          isSubmitting = false;
          errBox.textContent = res.error || 'Could not submit request.';
          errBox.classList.remove('hidden');
          updateSendState();
          return;
        }
        close();
        this.notify('Your request has been sent to the admin wait for it to be approved');
        const fresh = window.VH.records.athletes.get(athlete.id);
        const mount = document.getElementById('athlete-app-root');
        if (mount && fresh) this.renderDashboard(fresh, mount);
      };
    },

    toggleTeamMorph: function (open) {
      const trigger = document.getElementById('vh-tm-trigger');
      const card = document.getElementById('vh-tm-card');
      const root = document.getElementById('vh-tm-root');
      if (!trigger || !card || !root) return;

      const shouldOpen = (typeof open === 'boolean') ? open : card.classList.contains('hidden');
      if (shouldOpen) {
        card.classList.remove('hidden');
        trigger.setAttribute('aria-expanded', 'true');
        const closeBtn = document.getElementById('vh-tm-close');
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();

        if (!this._tmListenersBound) {
          this._tmListenersBound = true;
          document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
              const c = document.getElementById('vh-tm-card');
              if (c && !c.classList.contains('hidden')) this.toggleTeamMorph(false);
            }
          });
          document.addEventListener('click', (e) => {
            const r = document.getElementById('vh-tm-root');
            const c = document.getElementById('vh-tm-card');
            if (r && c && !c.classList.contains('hidden') && !r.contains(e.target)) {
              this.toggleTeamMorph(false);
            }
          });
        }
      } else {
        card.classList.add('hidden');
        trigger.setAttribute('aria-expanded', 'false');
        if (typeof trigger.focus === 'function') trigger.focus();
      }
    },

    switchProfileTab: function (tabKey, btnEl) {
      const validTabs = ['bio', 'perf', 'matches', 'standings', 'policy', 'mailbox'];
      const resolvedKey = validTabs.includes(tabKey) ? tabKey : 'bio';
      this._activeTab = resolvedKey;
      const bar = document.getElementById('vh-ap-tabs-bar');
      if (bar && typeof bar.querySelectorAll === 'function') {
        bar.querySelectorAll('.vh-ap-tab-btn').forEach(btn => {
          const active = btn === btnEl || btn.getAttribute('data-ap-tab') === resolvedKey;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
      }
      this.syncTabPill();

      document.querySelectorAll('[data-ap-section]').forEach(sec => {
        const key = sec.getAttribute('data-ap-section');
        sec.style.display = (resolvedKey === key) ? '' : 'none';
      });
    },

    renderClearancePolicyMarkup: function (athlete, clearance, effectiveCleared, bmiEval, validUntilFmt) {
      const ath = athlete || {};
      const clr = clearance || (window.VH.services && window.VH.services.clearance ? window.VH.services.clearance.getClearance(ath) : { isCleared: false, daysRemaining: 0, renewSoon: false });
      const bmi = bmiEval || (ath.heightCm && ath.weightKg && window.VH.services && window.VH.services.bmi ? window.VH.services.bmi.evaluate(ath.weightKg, ath.heightCm) : { bmi: '—', category: 'Normal' });
      const esc = window.VH.utils.escapeHTML;

      const statusVal = String(ath.status || 'Active').trim();
      const stateVal = String(ath.clearanceState || ath.medicalClearanceStatus || 'Pending').trim();
      const statusOk = statusVal === 'Active' || Boolean(clr.suspensionAutoCleared);
      const stateOk = stateVal === 'Cleared' || Boolean(clr.suspensionAutoCleared);
      const expiryOk = Boolean(validUntilFmt && validUntilFmt !== 'Not Set' && Number(clr.daysRemaining) >= 0);
      const bmiOk = !bmi || bmi.category !== 'Obese';

      return `
        <div class="vh-ap-card-head" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h2 class="vh-ap-card-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
              <span>VarsityHub Athlete Clearance Policy &amp; Protocol</span>
            </h2>
            <p style="font-size:12px; color:#64748B; margin:4px 0 0 0;">
              Mandatory athletic participation compliance rules enforced across training sessions, fixtures, and credentials.
            </p>
          </div>
          <span class="vh-pill-tag" style="background:${effectiveCleared ? '#F0FDF4' : '#FEF2F2'}; color:${effectiveCleared ? '#14532D' : '#B91C1C'}; border-color:${effectiveCleared ? '#BBF7D0' : '#FECACA'};">
            ${effectiveCleared ? 'COMPLIANT • CLEARED' : 'PROTOCOL REVIEW REQUIRED'}
          </span>
        </div>

        <div class="vh-ap-policy-checks" aria-label="Live Clearance Compliance Summary">
          <div class="vh-ap-policy-check ${statusOk ? 'is-ok' : 'is-warn'}">
            <span style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#64748B;">1. Roster Status</span>
            <strong style="font-size:12.5px; color:${statusOk ? '#14532D' : '#B91C1C'};">${esc(clr.suspensionAutoCleared ? 'Active (Auto-Cleared)' : statusVal)}</strong>
            <span style="font-size:11px; color:#64748B;">Required: Active</span>
          </div>
          <div class="vh-ap-policy-check ${stateOk ? 'is-ok' : 'is-warn'}">
            <span style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#64748B;">2. Medical State</span>
            <strong style="font-size:12.5px; color:${stateOk ? '#14532D' : '#B91C1C'};">${esc(clr.suspensionAutoCleared ? 'Cleared' : stateVal)}</strong>
            <span style="font-size:11px; color:#64748B;">Required: Cleared</span>
          </div>
          <div class="vh-ap-policy-check ${expiryOk ? 'is-ok' : 'is-warn'}">
            <span style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#64748B;">3. Validity Window</span>
            <strong style="font-size:12.5px; color:${expiryOk ? '#14532D' : '#B91C1C'};">${esc(validUntilFmt || 'Not Set')}</strong>
            <span style="font-size:11px; color:#64748B;">${clr.renewSoon ? 'Renew within 14 days' : '365-day standard cycle'}</span>
          </div>
          <div class="vh-ap-policy-check ${bmiOk ? 'is-ok' : 'is-warn'}">
            <span style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#64748B;">4. Clinical BMI</span>
            <strong style="font-size:12.5px; color:${bmiOk ? '#14532D' : '#B91C1C'};">BMI ${esc(String(bmi.bmi || '—'))} (${esc(bmi.category || 'Normal')})</strong>
            <span style="font-size:11px; color:#64748B;">Non-Obese threshold</span>
          </div>
        </div>

        <div class="vh-ap-policy-grid">
          <div class="vh-ap-policy-item">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="vh-ap-policy-step">01</span>
              <h3 style="font-size:13px; font-weight:800; color:#0F172A; margin:0;">Four-Point Eligibility Standard</h3>
            </div>
            <ul class="vh-ap-policy-list">
              <li>Eligibility requires all 4 checks to pass simultaneously: <strong>Active</strong> roster status, <strong>Cleared</strong> medical state, valid non-expired date, and safe clinical BMI range.</li>
              <li>Renewal alerts trigger automatically within <strong>14 days</strong> prior to expiration; expired clearance suspends competition eligibility immediately.</li>
            </ul>
          </div>

          <div class="vh-ap-policy-item">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="vh-ap-policy-step">02</span>
              <h3 style="font-size:13px; font-weight:800; color:#0F172A; margin:0;">Two-Track Clearance Submission</h3>
            </div>
            <ul class="vh-ap-policy-list">
              <li><strong>New Player (VH-MED-NEW-2026)</strong>: For incoming varsity athletes and annual pre-participation physical clearance.</li>
              <li><strong>Returning / Injured Player (VH-MED-INJURY-2026)</strong>: Required for returning athletes or <strong>Injured</strong> reserve athletes before return-to-play.</li>
              <li>Signed physician scan or PDF (<strong>max 500 KB</strong>) required; only <strong>1 active pending request</strong> is permitted at a time.</li>
            </ul>
          </div>

          <div class="vh-ap-policy-item">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="vh-ap-policy-step">03</span>
              <h3 style="font-size:13px; font-weight:800; color:#0F172A; margin:0;">Training Exclusion &amp; Suspensions</h3>
            </div>
            <ul class="vh-ap-policy-list">
              <li>Athletes marked <strong>Uncleared</strong>, <strong>Pending</strong>, <strong>Injured</strong>, or <strong>Suspended</strong> are automatically excluded from coach training attendance and match rosters.</li>
              <li><strong>Coach Violation Suspension</strong>: Timed suspensions restore eligibility automatically on the <strong>Suspended Until</strong> date — do not submit a clearance request while suspended.</li>
            </ul>
          </div>

          <div class="vh-ap-policy-item">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="vh-ap-policy-step">04</span>
              <h3 style="font-size:13px; font-weight:800; color:#0F172A; margin:0;">Admin Audit, IDs &amp; Record Validity</h3>
            </div>
            <ul class="vh-ap-policy-list">
              <li>Submissions are reviewed in the <strong>Admin Mailbox</strong>; approval issues a <strong>365-day</strong> clearance validity window and sends an official receipt to your <strong>Student Mailbox</strong>.</li>
              <li>Downloadable Student-Athlete IDs strictly reflect your <strong>Admin-assigned Sport &amp; Division</strong> and cannot be self-modified.</li>
            </ul>
          </div>
        </div>
      `;
    },

    openClearancePolicyModal: function (athleteId) {
      let athlete = window.VH.records.athletes.get(athleteId);
      if (!athlete) return;
      const existing = document.getElementById('vh-ap-policy-modal');
      if (existing) existing.remove();

      const today = new Date().toISOString().split('T')[0];
      if (window.VH.coachOps && typeof window.VH.coachOps.resolveExpiredSuspension === 'function') {
        athlete = window.VH.coachOps.resolveExpiredSuspension(athlete, today) || athlete;
      }
      const clearance = window.VH.services.clearance.getClearance(athlete, today);
      const cr = window.VH.clearanceRequests || null;
      const dateValid = cr ? cr.isClearanceValid(athlete, today) : clearance.isCleared;
      const effectiveCleared = Boolean(clearance.isCleared && dateValid);
      const validUntilStr = athlete.clearanceValidUntil || athlete.validUntil;
      const validUntilFmt = validUntilStr ? window.VH.utils.formatDate(validUntilStr, 'short') : 'Not Set';
      const bmiEval = window.VH.services.bmi.evaluate(athlete.weightKg, athlete.heightCm);

      const modal = document.createElement('div');
      modal.id = 'vh-ap-policy-modal';
      modal.className = 'vh-anim-modal-backdrop';
      modal.innerHTML = `
        <div class="vh-anim-modal-card" style="max-width:740px; max-height:90vh; overflow-y:auto;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; margin-bottom:14px; border-bottom:1px solid #E2E8F0;">
            <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">OFFICIAL ATHLETIC PROTOCOL</span>
            <button type="button" class="vh-cat-modal-close" id="ap-policy-close" aria-label="Close modal">✕</button>
          </div>
          ${this.renderClearancePolicyMarkup(athlete, clearance, effectiveCleared, bmiEval, validUntilFmt)}
          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:18px; padding-top:14px; border-top:1px solid #E2E8F0; flex-wrap:wrap;">
            ${!effectiveCleared && String(athlete.status || '').trim() !== 'Suspended' && !(cr && cr.getActiveRequest(athlete.id)) ? `
              <button type="button" id="ap-policy-to-request" class="vh-pill-btn" style="font-size:12px; background:#0B1410; border-color:#0B1410;">
                Proceed to Request Clearance →
              </button>
            ` : ''}
            <button type="button" class="vh-pill-btn vh-pill-btn--outline" id="ap-policy-ok" style="font-size:12px;">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      document.getElementById('ap-policy-close').onclick = close;
      document.getElementById('ap-policy-ok').onclick = close;
      const reqBtn = document.getElementById('ap-policy-to-request');
      if (reqBtn) {
        reqBtn.onclick = () => {
          close();
          this.openClearanceRequestModal(athlete.id);
        };
      }
    },

    syncTabPill: function () {
      const bar = document.getElementById('vh-ap-tabs-bar');
      const pill = document.getElementById('vh-ap-tab-pill');
      if (!bar || !pill || typeof bar.querySelector !== 'function') return;
      const activeBtn = bar.querySelector('.vh-ap-tab-btn.is-active');
      if (!activeBtn) return;
      const offsetLeft = activeBtn.offsetLeft || 5;
      const width = activeBtn.offsetWidth || 88;
      pill.style.width = width + 'px';
      pill.style.transform = 'translateX(' + (offsetLeft - 5) + 'px)';
    },

    animateTickers: function (root) {
      if (typeof window.requestAnimationFrame !== 'function') return;
      if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const els = root.querySelectorAll('[data-ap-ticker]');
      els.forEach(el => {
        const target = parseInt(el.getAttribute('data-ap-ticker'), 10);
        if (isNaN(target) || target <= 0) return;
        const start = performance.now ? performance.now() : Date.now();
        const duration = 520;
        const step = (now) => {
          const elapsed = (now || Date.now()) - start;
          const t = Math.min(1, elapsed / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(target * eased));
          if (t < 1) window.requestAnimationFrame(step);
          else el.textContent = String(target);
        };
        window.requestAnimationFrame(step);
      });
    },

    notify: function (message) {
      if (window.VH && window.VH.toast) {
        window.VH.toast.success('Updated', message);
        return;
      }
      const existing = document.getElementById('vh-ap-toast');
      if (existing) existing.remove();
      const toast = document.createElement('div');
      toast.id = 'vh-ap-toast';
      toast.className = 'vh-ap-toast';
      toast.setAttribute('role', 'status');
      toast.textContent = message;
      document.body.appendChild(toast);
      setTimeout(() => { if (toast.parentNode) toast.remove(); }, 3000);
    },

    toggleClinicalDetails: function () {
      const el = document.getElementById('ap-clinical-details');
      if (el) el.classList.toggle('hidden');
    },

    openEditProfileModal: function (athleteId) {
      const athlete = window.VH.records.athletes.get(athleteId);
      if (!athlete) return;
      const existing = document.getElementById('vh-ap-edit-modal');
      if (existing) existing.remove();

      const modal = document.createElement('div');
      modal.id = 'vh-ap-edit-modal';
      modal.className = 'vh-anim-modal-backdrop';
      modal.innerHTML = `
        <div class="vh-anim-modal-card" style="max-width:480px;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid #E2E8F0;">
            <div>
              <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D; border-color:#BBF7D0;">PROFILE UPDATE</span>
              <h3 style="font-family:var(--vh-font-serif); font-size:1.25rem; font-weight:800; color:#0F172A; margin:6px 0 0 0;">Edit Athlete Profile</h3>
            </div>
            <button type="button" class="vh-cat-modal-close" id="ap-edit-close" aria-label="Close modal">✕</button>
          </div>
          <form id="form-ap-edit" style="display:flex; flex-direction:column; gap:14px;">
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px;">
              <div><label for="ap-edit-h" class="vh-ap-login-label">Height (cm)</label><input type="number" id="ap-edit-h" class="vh-input" min="100" max="250" value="${athlete.heightCm}" required></div>
              <div><label for="ap-edit-w" class="vh-ap-login-label">Weight (kg)</label><input type="number" id="ap-edit-w" class="vh-input" min="30" max="250" value="${athlete.weightKg}" required></div>
              <div>
                <label for="ap-edit-div" class="vh-ap-login-label">Division</label>
                ${(() => {
          const curDiv = athlete.division || (athlete.gender && String(athlete.gender).toLowerCase() === 'female' ? "Women's" : (athlete.gender && String(athlete.gender).toLowerCase() === 'male' ? "Men's" : "Men's"));
          return `
                    <select id="ap-edit-div" class="vh-select">
                      <option value="Men's" ${curDiv === "Men's" ? 'selected' : ''}>Men's</option>
                      <option value="Women's" ${curDiv === "Women's" ? 'selected' : ''}>Women's</option>
                      <option value="Co-Ed" ${curDiv === 'Co-Ed' ? 'selected' : ''}>Co-Ed</option>
                    </select>
                  `;
        })()}
              </div>
            </div>
            <div>
              <label class="vh-ap-login-label">Profile Photo (Browse File or Paste URL)</label>
              <div class="vh-ap-photo-upload">
                <div class="vh-ap-photo-preview" id="ap-edit-preview">
                  ${athlete.photo
          ? `<img src="${window.VH.utils.escapeHTML(athlete.photo)}" alt="Preview" style="width:100%; height:100%; object-fit:cover;">`
          : `${athlete.firstName[0]}${athlete.lastName[0]}`}
                </div>
                <div style="flex:1; display:flex; flex-direction:column; gap:8px;">
                  <input type="file" id="ap-edit-file" accept="image/*" style="font-size:12px; color:#475569;">
                  <input type="text" id="ap-edit-photo" class="vh-input" style="font-size:12px;" value="${window.VH.utils.escapeHTML(athlete.photo || '')}" placeholder="assets/... or https://...">
                </div>
              </div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:10px; padding-top:8px;">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="font-size:12px;" id="ap-edit-cancel">Cancel</button>
              <button type="submit" class="vh-pill-btn" style="font-size:12px; background:#14532D; border-color:#14532D;">Save Changes</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      document.getElementById('ap-edit-close').onclick = close;
      document.getElementById('ap-edit-cancel').onclick = close;

      const fileInput = document.getElementById('ap-edit-file');
      const urlInput = document.getElementById('ap-edit-photo');
      const preview = document.getElementById('ap-edit-preview');
      if (fileInput) {
        fileInput.onchange = (ev) => {
          const file = ev.target.files && ev.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (e) => {
            const dataUrl = e.target.result;
            urlInput.value = dataUrl;
            preview.innerHTML = `<img src="${dataUrl}" alt="Preview" style="width:100%; height:100%; object-fit:cover;">`;
          };
          reader.readAsDataURL(file);
        };
      }

      document.getElementById('form-ap-edit').onsubmit = (e) => {
        e.preventDefault();
        const divEl = document.getElementById('ap-edit-div');
        const nextDiv = divEl ? divEl.value : (athlete.division || "Men's");
        const updated = window.VH.records.athletes.update(athlete.id, {
          heightCm: parseFloat(document.getElementById('ap-edit-h').value),
          weightKg: parseFloat(document.getElementById('ap-edit-w').value),
          division: nextDiv,
          gender: nextDiv === "Women's" ? 'Female' : (nextDiv === "Men's" ? 'Male' : ''),
          photo: urlInput.value.trim()
        });
        close();
        this.notify('Your athlete profile has been saved.');
        const mount = document.getElementById('athlete-app-root');
        if (mount && updated) this.renderDashboard(updated, mount);
      };
    },

    /**
     * Signs out of the Athlete Portal with confirmation modal
     */
    handleLogout: function () {
      const self = this;
      if (window.VH && window.VH.dialog && typeof window.VH.dialog.confirm === 'function') {
        window.VH.dialog.confirm({
          title: 'Sign Out?',
          message: 'Are you sure you want to end your student-athlete session?',
          confirmText: 'Sign Out',
          cancelText: 'Cancel',
          onConfirm: function () {
            self.clearSession();
            const mount = document.getElementById('athlete-app-root');
            if (mount) {
              self.renderLoginView(mount);
            }
            if (window.VH && window.VH.toast) {
              window.VH.toast.info('Signed Out', 'You have been safely signed out.');
            }
          }
        });
      } else {
        this.clearSession();
        const mount = document.getElementById('athlete-app-root');
        if (mount) {
          this.renderLoginView(mount);
        }
      }
    }
  };

})(window);
