/**
 * VarsityHub - Viewer Portal Controller (main.js)
 * Architecture: Vanilla JS Client-Side SPA Routing & Read-Only Bento DOM Injection
 * Redesigned to match the precise athletic editorial Bento aesthetic:
 * - Floating Navigation Pill (Logo, Links, Athlete Portal CTA, Admin Pill)
 * - Top Bento Row: Apex Athletics Hero Card + Athletic Departments 2x2 Grid + Our Teams Metric
 * - Middle Bento Row: Upcoming Games & Fixtures + Latest News Cards with Thumbnails
 * - Bottom Bento Row: Full-Width Academic & Athletic Excellence Architectural Showcase
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.viewer = window.VH.viewer || {};

  // Active view state
  let currentView = 'home';
  let slideDirection = 'right';
  let shouldAnimateSlide = true;
  let activeFeaturedCarouselIndex = 0;
  let activeNewsCategory = 'ALL';
  let activeRosterCategory = 'ALL';
  let activeRosterDivision = 'ALL';
  let activeRosterSearch = '';
  let activeScheduleCategory = 'ALL';
  let activeScheduleDivision = 'ALL';
  let activeScheduleStatus = 'ALL';
  let activeStandingsCategory = 'cat_basketball';

  // Athletic bust silhouette placeholder vector
  const silhouetteSvg = `
    <svg viewBox="0 0 160 160" class="w-full h-full fill-current" preserveAspectRatio="xMidYMax meet">
      <path d="M80 18 C64 18 52 30 52 46 C52 62 64 74 80 74 C96 74 108 62 108 46 C108 30 96 18 80 18 Z M80 84 C56 84 28 98 20 126 C17 136 16 148 16 156 L144 156 C144 148 143 136 140 126 C132 98 104 84 80 84 Z" />
    </svg>
  `;

  const VIEWS = ['home', 'about', 'news', 'rosters', 'schedules', 'standings', 'developers', 'privacy'];

  const DEV_TEAM_MEMBERS = [
    {
      id: 'eau',
      name: 'Eau Gocotano',
      role: 'Project Leader / System Analyst',
      photo: 'assets/dev-eau.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Leading system architecture, sprint governance, RBAC workflow specifications, and cross-team delivery.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:eau.gocotano@apexstate.edu' }
      ]
    },
    {
      id: 'loidelmar',
      name: 'Loidelmar Cacao',
      role: 'UI/UX Designer',
      photo: 'assets/dev-loidelmar.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Crafting VarsityHub’s minimalist athletic design system, component visual hierarchy, and interactive motion specs.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:loidelmar.cacao@apexstate.edu' }
      ]
    },
    {
      id: 'vejay',
      name: 'Vejay Panganoron',
      role: 'Frontend Developer',
      photo: 'assets/dev-vejay.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Engineering responsive SPA layouts, interactive WebGL/canvas visuals, and seamless motion state transitions.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:vejay.panganoron@apexstate.edu' }
      ]
    },
    {
      id: 'john',
      name: 'John Villanueva',
      role: 'JavaScript Developer',
      photo: 'assets/dev-john.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Building domain logic across LocalStorage repositories, scheduling validation engines, and portal modules.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:john.villanueva@apexstate.edu' }
      ]
    },
    {
      id: 'jericho',
      name: 'Jericho Ortilla',
      role: 'Quality Assurance Tester',
      photo: 'assets/dev-jericho.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Verifying regression test coverage, edge-case isolation boundaries, and end-to-end portal stability.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:jericho.ortilla@apexstate.edu' }
      ]
    },
    {
      id: 'euanne',
      name: 'Euanne Gonzales',
      role: 'Documentation Team',
      photo: 'assets/dev-euanne.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Authoring technical system manuals, user portal onboarding guides, and API architecture records.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:euanne.gonzales@apexstate.edu' }
      ]
    },
    {
      id: 'hayden',
      name: 'Hayden Enriquez',
      role: 'Documentation Team',
      photo: 'assets/dev-hayden.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Documenting functional workflows, QA release notes, and athletic compliance specifications.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:hayden.enriquez@apexstate.edu' }
      ]
    },
    {
      id: 'hayven',
      name: 'Hayven Enriquez',
      role: 'Documentation Team',
      photo: 'assets/dev-hayven.png',
      city: 'Batangas',
      timeZone: 'Asia/Manila',
      bio: 'Curating component guides, verification matrices, and user troubleshooting handbooks.',
      socials: [
        { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
        { platform: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
        { platform: 'github', label: 'GitHub', href: 'https://github.com' },
        { platform: 'dribbble', label: 'Dribbble', href: 'https://dribbble.com' },
        { platform: 'email', label: 'Email', href: 'mailto:hayven.enriquez@apexstate.edu' }
      ]
    }
  ];

  window.VH.viewer = {
    /**
     * Initializes the public viewer portal
     */
    init: function() {
      // 1. Ensure seed dataset is loaded
      if (window.VH.seed && typeof window.VH.seed.init === 'function') {
        window.VH.seed.init(false);
      }

      // 2. Set default standings category
      const categories = window.VH.records.categories.list();
      if (categories.length > 0 && !categories.some(c => c.id === activeStandingsCategory)) {
        activeStandingsCategory = categories[0].id;
      }

      // 3. Update hero branding & bind routing
      this.updateHeroBanner();
      this.bindRouting();

      // 4. Initial view resolution
      const initialHash = (window.location.hash || '').replace('#', '').trim().toLowerCase();
      this.navigate(VIEWS.includes(initialHash) ? initialHash : 'home');
    },

    /**
     * Updates header branding text
     */
    updateHeroBanner: function() {
      const site = window.VH.records.site.get();
      const logoEl = document.getElementById('nav-logo-text');
      if (logoEl && site && site.logoText) {
        logoEl.textContent = site.logoText;
      }
    },

    /**
     * Synchronizes hash routing
     */
    bindRouting: function() {
      const self = this;
      window.addEventListener('hashchange', function() {
        const hash = (window.location.hash || '').replace('#', '').trim().toLowerCase();
        if (VIEWS.includes(hash)) {
          self.navigate(hash);
        }
      });
      if (typeof window.addEventListener === 'function') {
        let storageTimer = null;
        window.addEventListener('storage', function(ev) {
          if (!ev || !ev.key || ev.key.startsWith('vh.v1.')) {
            if (storageTimer) clearTimeout(storageTimer);
            storageTimer = setTimeout(function() {
              const mount = document.getElementById('viewer-main-mount');
              if (mount) self.renderView(currentView, mount);
            }, 180);
          }
        });
      }
    },

    /**
     * Navigates to a specific view with directional sliding transition
     */
    navigate: function(viewId) {
      if (!VIEWS.includes(viewId)) viewId = 'home';
      const prevIdx = VIEWS.indexOf(currentView);
      const nextIdx = VIEWS.indexOf(viewId);
      slideDirection = (nextIdx >= prevIdx) ? 'right' : 'left';
      currentView = viewId;

      // Update active nav link pills
      document.querySelectorAll('.vh-viewer-nav-link').forEach(link => {
        link.classList.remove('active', 'bg-[#1E2E26]', 'text-white');
      });

      const activeLink = document.getElementById('nav-link-' + viewId);
      if (activeLink) {
        activeLink.classList.add('active', 'bg-[#1E2E26]', 'text-white');
      }

      // Render view content into main mount
      const mount = document.getElementById('viewer-main-mount');
      if (mount) {
        this.renderView(viewId, mount);
      }
    },

    /**
     * Master View Renderer
     */
    renderView: function(viewId, mount) {
      if (window.VH.motion && typeof window.VH.motion.destroyAll === 'function') {
        window.VH.motion.destroyAll();
      }
      shouldAnimateSlide = true;
      switch (viewId) {
        case 'about':
          this.renderAboutView(mount);
          break;
        case 'news':
          this.renderNewsView(mount);
          break;
        case 'rosters':
          this.renderRostersView(mount);
          break;
        case 'schedules':
          this.renderSchedulesView(mount);
          break;
        case 'standings':
          this.renderStandingsView(mount);
          break;
        case 'developers':
          this.renderDevelopersView(mount);
          break;
        case 'privacy':
          this.renderPrivacyView(mount);
          break;
        case 'home':
        default:
          this.renderHomeView(mount);
          break;
      }

      if (window.VH.motion && typeof window.VH.motion.mountScrollReveals === 'function') {
        window.VH.motion.mountScrollReveals(mount);
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
      if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },

    // =======================================================================
    // 1. HOME VIEW (Exact Match to User's Uploaded Layout Design)
    // =======================================================================
    renderHomeView: function(mount) {
      const news = window.VH.records.news.list();
      const latestNews = (news && news.length > 0) ? news.slice(0, 3) : [];
      const hasThreeOrMoreNews = latestNews.length >= 3;
      const games = window.VH.records.games.list();
      const allCategories = (window.VH.records && window.VH.records.categories) 
        ? window.VH.records.categories.list() 
        : [];

      // Primary 4 sport categories for hero bento row (Basketball, Volleyball, Football, Track & Field)
      const preferredIds = ['cat_basketball', 'cat_volleyball', 'cat_football', 'cat_track'];
      let featuredCategories = [];
      preferredIds.forEach(id => {
        const found = allCategories.find(c => c.id === id);
        if (found) featuredCategories.push(found);
      });
      allCategories.forEach(c => {
        if (featuredCategories.length < 4 && !featuredCategories.some(f => f.id === c.id)) {
          featuredCategories.push(c);
        }
      });
      if (featuredCategories.length === 0) {
        featuredCategories = allCategories.slice(0, 4);
      }

      // Top upcoming / live fixtures from records (no hardcoded mock fallbacks)
      const upcoming = games
        .filter(g => g.status === 'Scheduled' || g.status === 'Live')
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      const topFixtures = upcoming.slice(0, 2);

      // Helper for clean date pill (e.g. NOV 24)
      function formatDatePill(dateStr) {
        if (!dateStr) return 'TBD';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return 'TBD';
        const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
        const day = d.getDate();
        return `${month} ${day}`;
      }

      // Featured Players for Carousel (Admin Managed)
      const featuredItems = (window.VH.records && window.VH.records.featuredPlayers)
        ? window.VH.records.featuredPlayers.listResolved()
        : [];

      if (featuredItems.length > 0) {
        if (activeFeaturedCarouselIndex >= featuredItems.length) {
          activeFeaturedCarouselIndex = 0;
        } else if (activeFeaturedCarouselIndex < 0) {
          activeFeaturedCarouselIndex = featuredItems.length - 1;
        }
      }

      function getCardPos(i, activeIdx, N) {
        if (N <= 1) return 'center';
        let diff = i - activeIdx;
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;
        if (diff === 0) return 'center';
        if (diff === -1) return 'left';
        if (diff === 1) return 'right';
        return diff < 0 ? 'far-left' : 'far-right';
      }

      function renderFeaturedCard(item, i, totalN) {
        if (!item) return '';
        const a = item.athlete || { firstName: 'Varsity', lastName: 'Athlete', jerseyNo: '?', position: 'Player', photo: '' };
        const cat = item.category || { name: (item.categoryId || 'Athletics').replace(/^cat_/i, ''), image: 'assets/hero-athletes.jpg' };
        const stats = item.performanceStats || [];
        const hasPhoto = Boolean(a.photo && a.photo.trim());
        const fallbackSportPhoto = cat.image || 'assets/hero-athletes.jpg';
        const pos = getCardPos(i, activeFeaturedCarouselIndex, totalN);
        const isCenter = pos === 'center';
        const fullName = ((a.firstName || '') + ' ' + (a.lastName || '')).trim() || 'Varsity Athlete';

        return `
          <div 
            id="feat-card-wrap-${i}" 
            data-feat-index="${i}" 
            data-pos="${pos}"
            class="vh-featured-card-wrapper ${isCenter ? 'active' : 'side'}" 
            onclick="window.VH.viewer.switchFeaturedCarousel(${i})" 
            title="${!isCenter ? 'Click to view ' + window.VH.utils.escapeHTML(fullName) : ''}"
          >
            <div class="vh-featured-card">
              <!-- Top Full-Bleed Portrait / Existing Sport Photography with Seamless Gradient Dissolve -->
              <div class="vh-feat-media-top">
                <img
                  src="${window.VH.utils.escapeHTML(hasPhoto ? a.photo : fallbackSportPhoto)}"
                  alt="${window.VH.utils.escapeHTML(fullName)}"
                  onerror="this.onerror=null; this.src='assets/hero-athletes.jpg'"
                >
                <div class="vh-feat-media-fade" aria-hidden="true"></div>
              </div>

              <!-- Crisp Minimalist Jersey Number Pill -->
              <div class="vh-feat-top-pills">
                <span class="vh-feat-pill-badge">#${window.VH.utils.escapeHTML(String(a.jerseyNo || '?'))}</span>
              </div>

              <!-- Lower Frosted Dark Content Panel -->
              <div class="vh-feat-content-bottom">
                <div>
                  <h3 style="font-size:21px; font-weight:500; color:#FFFFFF; line-height:1.18; margin:0; letter-spacing:-0.01em;">
                    ${window.VH.utils.escapeHTML(fullName)}
                  </h3>
                  <div class="vh-feat-sport-label" style="font-size:11px; text-transform:uppercase; letter-spacing:0.08em; color:#C1FBD4; font-weight:600; margin-top:4px;">
                    ${window.VH.utils.escapeHTML(cat.name)}
                  </div>
                  <p style="font-size:12.5px; color:rgba(255,255,255,0.72); line-height:1.48; margin:6px 0 0; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
                    ${window.VH.utils.escapeHTML(item.quoteOrNotes || item.performanceTitle || 'Conference standout and team leader across intercollegiate play.')}
                  </p>
                </div>

                ${stats.length > 0 ? `
                  <div class="vh-feat-stat-strip">
                    ${stats.slice(0, 3).map(s => `
                      <span class="vh-feat-stat-pill">
                        <strong>${window.VH.utils.escapeHTML(String(s.value || ''))}</strong>
                        <span>${window.VH.utils.escapeHTML(s.label || '')}</span>
                      </span>
                    `).join('')}
                  </div>
                ` : ''}

                <a
                  href="#rosters"
                  onclick="event.stopPropagation(); window.VH.viewer.filterRoster('${a.categoryId || cat.id}')"
                  class="vh-feat-cta-pill"
                >
                  <span>Full Squad</span>
                  ${window.VH.utils.arrowIcon('right')}
                </a>
              </div>
            </div>
          </div>
        `;
      }

      const stageHtml = featuredItems.map((item, i) => renderFeaturedCard(item, i, featuredItems.length)).join('');

      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls} space-y-10">

          <!-- ===============================================================
               BAND 1 (DARK MODE): FULL-SCREEN HERO WITH 5-SCENE WEBM PLAYLIST & BLURTEXT
               =============================================================== -->
          <section class="vh-shop-hero relative">
            <div id="vh-hero-video-stage" class="vh-hero-video-stage" aria-hidden="true">
              <video
                id="vh-hero-video-a"
                class="vh-hero-video is-active"
                src="assets/hero-banner.webm"
                poster="assets/hero-banner.jpg"
                autoplay
                muted
                playsinline
                preload="auto"
              ></video>
              <video
                id="vh-hero-video-b"
                class="vh-hero-video"
                src="assets/hero-scene-2.webm"
                muted
                playsinline
                preload="auto"
              ></video>
            </div>
            <div class="absolute inset-0 pointer-events-none" style="background:linear-gradient(98deg, rgba(11,20,16,0.92) 0%, rgba(11,20,16,0.74) 44%, rgba(11,20,16,0.30) 100%), linear-gradient(180deg, rgba(11,20,16,0.45) 0%, transparent 35%, rgba(11,20,16,0.75) 100%);"></div>

            <div class="vh-viewer-contained flex-1 flex flex-col justify-center relative z-10 w-full">
              <!-- Centered Vertical Lockup: Eyebrow + Bold All-Caps BlurText + Subtitle + Bottom CTA -->
              <div class="vh-hero-grid">
                <div class="w-full max-w-5xl text-left flex flex-col items-start">
                  <div class="flex items-center gap-4 flex-wrap mb-4">
                    <span class="vh-shop-eyebrow" style="color:#D4F9E0;">
                      APEX STATE UNIVERSITY • EST. 1895
                    </span>
                    <span class="vh-shop-eyebrow" style="color:rgba(255,255,255,0.58);">
                      2026–2027 OFFICIAL ATHLETICS SEASON
                    </span>
                  </div>
                  <h1 id="vh-hero-blur-text" class="vh-shop-display" style="font-weight:800; text-transform:uppercase; margin:0;">
                    BUILDING CHAMPIONS ON &amp; OFF THE FIELD.
                  </h1>
                  <div class="mt-6 w-full flex flex-col items-start gap-6" style="margin-top:20px;">
                    <p class="text-base sm:text-lg" style="color:rgba(255,255,255,0.82); font-weight:400; max-width:38rem; line-height:1.58; margin:0;">
                      Official intercollegiate rosters, live conference standings, and varsity match schedules across Apex State Athletics.
                    </p>

                    <div class="flex flex-wrap items-center gap-5">
                      <a href="#schedules" class="vh-shop-hero-cta">
                        <span>View Game Schedules</span>
                        ${window.VH.utils.arrowIcon('right')}
                      </a>
                      <button type="button" onclick="window.VH.viewer.openHighlightsModal()" class="vh-shop-hero-link">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        <span>Watch Highlights</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Bottom Full-Bleed Flush Quick-Access Dock Strip -->
            <div class="vh-hero-dock-bar">
              <div class="vh-viewer-contained vh-hero-dock-grid">
                <a href="#standings" class="vh-hero-dock-item">
                  <div>
                    <div class="vh-hero-dock-num">01 • LEAGUE TABLES</div>
                    <div class="vh-hero-dock-title">Conference Standings</div>
                  </div>
                  <span style="color:#C1FBD4;">${window.VH.utils.arrowIcon('right')}</span>
                </a>
                <a href="#schedules" class="vh-hero-dock-item">
                  <div>
                    <div class="vh-hero-dock-num">02 • FIXTURES</div>
                    <div class="vh-hero-dock-title">Game Schedules</div>
                  </div>
                  <span style="color:#C1FBD4;">${window.VH.utils.arrowIcon('right')}</span>
                </a>
                <a href="#rosters" class="vh-hero-dock-item">
                  <div>
                    <div class="vh-hero-dock-num">03 • ${allCategories.length} SPORTS</div>
                    <div class="vh-hero-dock-title">Official Rosters</div>
                  </div>
                  <span style="color:#C1FBD4;">${window.VH.utils.arrowIcon('right')}</span>
                </a>
                <a href="#news" class="vh-hero-dock-item">
                  <div>
                    <div class="vh-hero-dock-num">04 • DISPATCHES</div>
                    <div class="vh-hero-dock-title">Varsity Press (${news.length})</div>
                  </div>
                  <span style="color:#C1FBD4;">${window.VH.utils.arrowIcon('right')}</span>
                </a>
              </div>
            </div>
          </section>

          <!-- ===============================================================
               BAND 2 (ADIDAS DESIGN.MD SECTION): EXPLORE BY SPORT ROUNDED IMAGE CTA
               =============================================================== -->
          <section class="vh-light-band vh-adidas-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
            <div class="vh-viewer-contained space-y-6">
              <div class="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-4">
                <div>
                  <div class="vh-adidas-eyebrow mb-1.5">
                    ATHLETIC DEPARTMENTS • SANCTIONED DISCIPLINES
                  </div>
                  <h2 class="vh-adidas-heading" data-vh-blur-reveal data-vh-blur="13">
                    Explore By Sport
                  </h2>
                </div>

                <span class="vh-adidas-chip">
                  <span class="w-2 h-2 rounded-full bg-[#22C55E]" aria-hidden="true"></span>
                  <span>12+ VARSITY TEAMS • ${allCategories.length} SPORTS</span>
                </span>
              </div>

              <button
                type="button"
                id="btn-view-all-categories"
                onclick="window.VH.viewer.openAllCategoriesModal()"
                class="vh-adidas-cat-showcase"
                data-vh-scroll-reveal
                aria-label="View all sports category"
              >
                <img
                  src="assets/team-huddle.jpg"
                  alt="View all sports category"
                  class="vh-adidas-cat-img"
                  onerror="this.onerror=null; this.src='assets/hero-athletes.jpg'"
                >
                <div class="vh-adidas-cat-scrim" aria-hidden="true"></div>

                <div class="vh-adidas-cat-content">
                  <div class="max-w-xl">
                    <div class="text-[11px] font-bold uppercase tracking-[0.08em] text-[#22C55E] mb-2">
                      INTERCOLLEGIATE SPORTS DIRECTORY
                    </div>
                    <div id="vh-cat-title" class="text-2xl sm:text-4xl font-extrabold uppercase tracking-wide text-white leading-tight">
                      View all sports category
                    </div>
                    <p class="text-xs sm:text-sm text-white/80 font-normal mt-2 max-w-lg leading-relaxed">
                      Browse every official university sport division, active squad counts, and head coach assignments.
                    </p>
                  </div>

                  <span class="vh-adidas-cat-btn">
                    <span>Open Categories</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </span>
                </div>
              </button>

              <!-- One-Line 2-Column Showcase: University Sport Merch & Venues (Home Venues for Home Games) -->
              <div class="vh-adidas-subgrid">
                <button
                  type="button"
                  id="btn-view-merch"
                  onclick="window.VH.viewer.openMerchModal()"
                  class="vh-adidas-cat-showcase vh-adidas-cat-showcase--sub"
                  data-vh-scroll-reveal
                  aria-label="University Sport Merch"
                >
                  <img
                    src="assets/merch-apparel.jpg"
                    alt="University Sport Merch"
                    class="vh-adidas-cat-img"
                    onerror="this.onerror=null; this.src='assets/hero-athletes.jpg'"
                  >
                  <div class="vh-adidas-cat-scrim" aria-hidden="true"></div>

                  <div class="vh-adidas-cat-content">
                    <div class="min-w-0 flex-1">
                      <div class="text-[11px] font-bold uppercase tracking-[0.08em] text-[#22C55E] mb-1.5">
                        OFFICIAL ATHLETICS GEAR
                      </div>
                      <div id="vh-merch-title" class="text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white leading-tight">
                        University Sport Merch
                      </div>
                      <p class="text-xs text-white/80 font-normal mt-1.5 leading-relaxed">
                        Official Apex State hoodies, varsity jerseys, and sideline caps.
                      </p>
                    </div>

                    <span class="vh-adidas-cat-btn">
                      <span>Shop Merch</span>
                      ${window.VH.utils.arrowIcon('right')}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  id="btn-view-venues"
                  onclick="window.VH.viewer.openVenuesModal()"
                  class="vh-adidas-cat-showcase vh-adidas-cat-showcase--sub"
                  data-vh-scroll-reveal
                  style="--vh-sr-delay:90ms;"
                  aria-label="Venues — Home Venues for Home games"
                >
                  <img
                    src="assets/stadium-facility.jpg"
                    alt="Home Venues for Home games"
                    class="vh-adidas-cat-img"
                    onerror="this.onerror=null; this.src='assets/stadium-night.jpg'"
                  >
                  <div class="vh-adidas-cat-scrim" aria-hidden="true"></div>

                  <div class="vh-adidas-cat-content">
                    <div class="min-w-0 flex-1">
                      <div class="text-[11px] font-bold uppercase tracking-[0.08em] text-[#22C55E] mb-1.5">
                        CAMPUS STADIUMS &amp; ARENAS
                      </div>
                      <div id="vh-venues-title" class="text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white leading-tight">
                        Venues • Home Venues for Home games
                      </div>
                      <p class="text-xs text-white/80 font-normal mt-1.5 leading-relaxed">
                        Explore home courts, fields, and arena schedules for varsity games.
                      </p>
                    </div>

                    <span class="vh-adidas-cat-btn">
                      <span>View Venues</span>
                      ${window.VH.utils.arrowIcon('right')}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </section>

          <!-- ===============================================================
               BAND 3 (FULL-WIDTH DARK MODE #0B1410): FEATURED ATHLETES SHOWCASE
               =============================================================== -->
          ${featuredItems.length > 0 ? `
            <section class="vh-dark-showcase-band">
              <img
                src="assets/featured-stadium-bg.jpg"
                alt=""
                aria-hidden="true"
                class="vh-dark-showcase-bg"
                onerror="this.onerror=null; this.src='assets/stadium-night.jpg'"
              >
              <div class="vh-dark-showcase-scrim" aria-hidden="true"></div>
              <div class="vh-viewer-contained relative z-10">
              <div class="vh-featured-section">
                <div class="vh-featured-header-row" style="margin-bottom:24px;">
                  <div>
                    <div class="vh-shop-eyebrow" style="color:#C1FBD4; margin-bottom:6px;">VARSITY SPOTLIGHT</div>
                    <h2 class="vh-shop-display text-3xl sm:text-4xl text-white" style="font-weight:300; color:#FFFFFF; margin:0;" data-vh-blur-reveal data-vh-blur="13" data-vh-blur-accent="2">
                      Featured Athletes &amp; Game Leaders
                    </h2>
                  </div>
                  <a href="#rosters" class="vh-news-filter-pill gap-2" style="text-decoration:none;">
                    <span>All Squads</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </a>
                </div>

                <!-- Carousel Stage Container with Outer Side Arrows -->
                <div class="vh-featured-carousel-wrapper" data-vh-scroll-reveal>
                  <button 
                    type="button" 
                    class="vh-carousel-arrow vh-carousel-arrow--side vh-carousel-arrow--prev" 
                    onclick="window.VH.viewer.prevFeatured()" 
                    title="Previous Player"
                    aria-label="Previous Featured Player"
                  >
                    ${window.VH.utils.chevronSvg('left')}
                  </button>

                  <div 
                    id="vh-featured-stage" 
                    class="vh-featured-stage"
                    ontouchstart="this._touchStartX = event.changedTouches[0].clientX"
                    ontouchend="if (this._touchStartX !== undefined) { const deltaX = event.changedTouches[0].clientX - this._touchStartX; if (deltaX < -40) window.VH.viewer.nextFeatured(); else if (deltaX > 40) window.VH.viewer.prevFeatured(); }"
                  >
                    ${stageHtml}
                  </div>

                  <button 
                    type="button" 
                    class="vh-carousel-arrow vh-carousel-arrow--side vh-carousel-arrow--next" 
                    onclick="window.VH.viewer.nextFeatured()" 
                    title="Next Player"
                    aria-label="Next Featured Player"
                  >
                    ${window.VH.utils.chevronSvg('right')}
                  </button>
                </div>

                <!-- Centered Dot Switchers -->
                <div class="vh-carousel-dots">
                  ${featuredItems.map((_, i) => `
                    <button 
                      type="button" 
                      class="vh-carousel-dot ${i === activeFeaturedCarouselIndex ? 'active' : ''}" 
                      onclick="window.VH.viewer.switchFeaturedCarousel(${i})"
                      title="Player ${i + 1}"
                      aria-label="Go to player ${i + 1}"
                    ></button>
                  `).join('')}
                </div>
              </div>
              </div>
            </section>
          ` : ''}

          <!-- ===============================================================
               BAND 4 (FULL-WIDTH CREAM LIGHT #FBFBF5): UPCOMING FIXTURES & NEWS
               =============================================================== -->
          <section class="vh-cream-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
            <div class="vh-viewer-contained">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              
              <!-- Left Card: UPCOMING GAMES & FIXTURES (lg:col-span-6) -->
              <div class="vh-fixtures-panel lg:col-span-6 bg-white rounded-[20px] border border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between" data-vh-scroll-reveal>
                <div>
                  <div class="vh-section-head-row flex items-center justify-between gap-3 mb-5">
                    <div>
                      <span class="vh-shop-eyebrow" style="color:#14532D;">MATCHDAY CALENDAR</span>
                      <h3 class="text-xl font-semibold text-[#0B1410] mt-1" data-vh-blur-reveal data-vh-blur="13">Upcoming Games &amp; Fixtures</h3>
                    </div>
                    <a href="#schedules" class="vh-pill-btn text-xs font-medium px-4 py-2 border border-[#E4E4E7] text-[#0B1410] hover:border-[#0B1410] transition-colors inline-flex items-center gap-2">
                      <span>View All</span>
                      ${window.VH.utils.arrowIcon('right')}
                    </a>
                  </div>

                  <div class="space-y-4">
                    ${topFixtures.length === 0 ? `
                      <div class="flex flex-col items-center justify-center p-10 text-center text-gray-500 bg-[#FBFBF5] border border-dashed border-[#D4D4D8] rounded-2xl">
                        <svg class="w-7 h-7 mb-2 text-[#1E2E26]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <p class="text-sm font-bold text-[#1E2E26]">No fixtures</p>
                        <p class="text-xs text-gray-500 mt-1">There are currently no upcoming games or fixtures scheduled.</p>
                      </div>
                    ` : topFixtures.map(g => window.VH.utils.renderMatchCard(g)).join('')}
                  </div>
                </div>

                <div class="pt-4 border-t border-[#E4E4E7] flex items-center justify-between mt-5 text-xs text-[#71717A]">
                  <span>Official Intercollegiate Athletics Schedule</span>
                  <a href="#schedules" class="font-semibold text-[#0B1410] hover:underline inline-flex items-center gap-1.5">
                    <span>Full Calendar</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </a>
                </div>
              </div>

              <!-- Right Card: LATEST NEWS (lg:col-span-6) -->
              <div class="lg:col-span-6 bg-white rounded-[20px] border border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between vh-home-news-card" data-vh-scroll-reveal style="--vh-sr-delay:90ms;">
                <div class="vh-home-news-body flex-1 flex flex-col">
                  <div class="flex items-center justify-between mb-4 flex-shrink-0">
                    <div>
                      <span class="vh-shop-eyebrow" style="color:#14532D;">VARSITY PRESS</span>
                      <h3 class="text-xl font-semibold text-[#0B1410] mt-1" data-vh-blur-reveal data-vh-blur="13">Latest News</h3>
                    </div>
                    <a href="#news" class="vh-pill-btn text-xs font-medium px-4 py-2 border border-[#E4E4E7] text-[#0B1410] hover:border-[#0B1410] transition-colors inline-flex items-center gap-2">
                      <span>View All</span>
                      ${window.VH.utils.arrowIcon('right')}
                    </a>
                  </div>

                  <div class="vh-home-news-stack ${hasThreeOrMoreNews ? 'is-full' : ''}">
                    ${latestNews.length === 0 ? `
                      <div class="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400">
                        <svg class="w-7 h-7 mb-2 text-[#1E2E26]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/></svg>
                        <p class="text-xs font-semibold">No recent news published</p>
                      </div>
                    ` : latestNews.map(item => `
                      <a 
                        href="#news" 
                        onclick="window.VH.viewer.openNewsArticle('${item.id}'); return false;"
                        class="vh-home-news-item group"
                      >
                        <img 
                          src="${item.image || 'assets/news-basketball.jpg'}" 
                          alt="${window.VH.utils.escapeHTML(item.title)}" 
                          loading="lazy"
                          decoding="async"
                          onerror="this.onerror=null; this.src='assets/news-basketball.jpg'"
                        >
                        <div class="overflow-hidden flex-1 flex flex-col justify-center">
                          <div class="flex items-center gap-2 mb-1">
                            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#D4F9E0] text-[#0B1410]">
                              ${window.VH.utils.escapeHTML(item.category || 'VARSITY')}
                            </span>
                            <span class="text-[11px] text-[#71717A] font-medium">
                              ${window.VH.utils.formatDate(item.date || item.publishedAt)}
                            </span>
                          </div>
                          <h4 class="font-semibold text-sm sm:text-[15px] text-[#0B1410] leading-snug group-hover:text-[#14532D] transition-colors line-clamp-2">
                            ${window.VH.utils.escapeHTML(item.title)}
                          </h4>
                          <p class="text-xs text-[#71717A] line-clamp-2 mt-1 leading-relaxed">
                            ${window.VH.utils.escapeHTML(item.excerpt || item.content || '')}
                          </p>
                        </div>
                      </a>
                    `).join('')}
                  </div>
                </div>

                <div class="pt-4 border-t border-[#E4E4E7] flex items-center justify-between mt-auto flex-shrink-0">
                  <div class="flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-[#34D399]"></span>
                    <span class="text-xs text-[#71717A] font-medium">Updated daily by Varsity Press</span>
                  </div>
                  <a href="#news" class="text-xs font-semibold text-[#0B1410] hover:underline inline-flex items-center gap-1.5 group">
                    <span>View All Press Stories</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </a>
                </div>
              </div>

            </div>
            </div>
          </section>

          <!-- ===============================================================
               BAND 5 (DARK MODE #0B1410): ARCHITECTURAL ATHLETIC EXCELLENCE (BLENDS INTO FOOTER)
               =============================================================== -->
          <section class="vh-news-hero-banner vh-banner-closing relative overflow-hidden">
            <img 
              src="assets/stadium-facility.jpg" 
              alt="Varsity Sports Complex" 
              class="vh-news-hero-bg"
              loading="lazy"
              decoding="async"
              style="opacity:0.36; object-position:right center;"
            >
            <div class="vh-news-hero-scrim" style="background:linear-gradient(95deg, #0B1410 0%, rgba(11,20,16,0.84) 52%, rgba(11,20,16,0.42) 100%), linear-gradient(180deg, rgba(11,20,16,0.2) 0%, rgba(11,20,16,0.55) 68%, #0B1410 100%);" aria-hidden="true"></div>

            <div class="vh-news-hero-inner relative z-10">
              <div class="max-w-2xl space-y-5" data-vh-scroll-reveal>
                <div>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">ACADEMIC &amp; ATHLETIC EXCELLENCE</span>
                </div>

                <h2 class="vh-shop-display text-3xl sm:text-5xl text-white" style="font-weight:300; color:#FFFFFF; margin:0;" data-vh-blur-reveal data-vh-blur="13" data-vh-blur-accent="2">
                  Tradition of Competitive Spirit &amp; Student Distinction
                </h2>

                <p style="font-size:14px; color:rgba(255,255,255,0.78); line-height:1.6; max-width:36rem; margin:0;">
                  Fostering excellence in both academics and athletics, APEX State continues to develop student-athletes who lead on and off the field.
                </p>

                <div class="flex flex-wrap items-center gap-3">
                  <a href="#about" class="vh-shop-hero-cta">
                    <span>Learn More</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </a>
                  <button
                    type="button"
                    id="btn-band5-developers"
                    onclick="window.VH.viewer.openDevelopersModal()"
                    class="vh-shop-hero-cta vh-shop-hero-cta--ghost"
                  >
                    <span>Developers</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </button>
                  <button
                    type="button"
                    id="btn-band5-report-bug"
                    onclick="window.VH.viewer.openReportBugModal()"
                    class="vh-shop-hero-cta vh-shop-hero-cta--ghost"
                  >
                    <span>Report a Bug</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </button>
                  <a
                    href="#privacy"
                    id="btn-band5-privacy"
                    class="vh-shop-hero-cta vh-shop-hero-cta--ghost"
                  >
                    <span>Privacy Policy</span>
                    ${window.VH.utils.arrowIcon('right')}
                  </a>
                </div>
              </div>
            </div>
          </section>

        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.BlurText === 'function') {
        const heroEl = document.getElementById('vh-hero-blur-text');
        window.VH.motion.BlurText(heroEl, {
          phrases: [
            'BUILDING CHAMPIONS ON & OFF THE FIELD.',
            'PRECISION PERFORMANCE IN EVERY ARENA.'
          ],
          blur: 13,
          splitBy: 'word',
          intervalMs: 5200,
          staggerMs: 42
        });
      }

      if (window.VH.motion && typeof window.VH.motion.HeroVideoPlaylist === 'function') {
        window.VH.motion.HeroVideoPlaylist(document.getElementById('vh-hero-video-stage'), {
          srcs: [
            'assets/hero-banner.webm',
            'assets/hero-scene-2.webm',
            'assets/hero-scene-3.webm',
            'assets/hero-scene-4.webm',
            'assets/hero-scene-5.webm'
          ]
        });
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    // =======================================================================
    // 2. ABOUT VIEW
    // =======================================================================
    renderAboutView: function(mount) {
      const coaches = window.VH.records.coaches.list();
      const categories = window.VH.records.categories.list();

      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls} space-y-8">
          <section class="vh-news-hero-banner" id="vh-about-hero-banner">
            <img src="assets/hero-athletes.jpg" alt="VarsityHub Student Athletes" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">ACADEMIC &amp; ATHLETIC EXCELLENCE</span>
                </div>
                <span class="vh-news-hero-count">2026–2027 Season</span>
              </div>

              <div>
                <h1 id="vh-flip-about" class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                  Tradition of <span style="color:#C1FBD4; font-weight:500;">competitive</span> distinction.
                </h1>
                <p style="font-size:14px; color:rgba(255,255,255,0.78); max-width:44rem; line-height:1.58; margin:0;">
                  Founded on principles of discipline, physical readiness, and collegiate sportsmanship, VarsityHub serves as the central administrative nervous system for our intercollegiate athletic teams.
                </p>
              </div>
            </div>
          </section>

          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-viewer-contained vh-about-stack">
          <div class="vh-about-pillars-grid" data-vh-scroll-reveal>
            <div class="vh-about-pillar-card">
              <span class="vh-about-pill">01 • READINESS</span>
              <h3 class="vh-about-pillar-title" data-vh-blur-reveal data-vh-blur="13">Physiological Readiness</h3>
              <p class="vh-about-pillar-desc">
                Routine biometric tracking, medical clearance verification, and individualized conditioning regimens keep our student-athletes at peak performance.
              </p>
            </div>

            <div class="vh-about-pillar-card">
              <span class="vh-about-pill">02 • SCHOLARSHIP</span>
              <h3 class="vh-about-pillar-title" data-vh-blur-reveal data-vh-blur="13">Academic Integrity</h3>
              <p class="vh-about-pillar-desc">
                Maintaining academic grade standings, study requirements, and holistic development to ensure lifetime distinction beyond the arena.
              </p>
            </div>

            <div class="vh-about-pillar-card">
              <span class="vh-about-pill">03 • LEADERSHIP</span>
              <h3 class="vh-about-pillar-title" data-vh-blur-reveal data-vh-blur="13">Conference Leadership</h3>
              <p class="vh-about-pillar-desc">
                Competing fiercely across 6 sanctioned sports disciplines, earning regional and national tournament honors with sportsmanship.
              </p>
            </div>
          </div>

          <div class="vh-about-coaches-band" data-vh-scroll-reveal style="--vh-sr-delay:80ms;">
            <div class="vh-about-coaches-head">
              <div class="vh-about-coaches-eyebrow">COACHING STAFF</div>
              <h3 class="vh-about-coaches-title" data-vh-blur-reveal data-vh-blur="13">Head Coaches &amp; Mentors</h3>
              <p class="vh-about-coaches-sub">Our seasoned coaching staff brings decades of championship experience.</p>
            </div>

            <div class="vh-about-coaches-grid">
              ${coaches.length === 0 ? `
                <div class="col-span-full p-8 text-center bg-white border border-dashed border-[#D4D4D8] rounded-2xl text-xs text-gray-500">
                  No coaching staff profiles published yet. Appointed coaches will appear here automatically.
                </div>
              ` : coaches.map(c => {
                const cat = categories.find(cat => cat.id === c.categoryId) || { name: c.categoryId };
                const initials = String(c.name || 'CH').trim().split(/\s+/).map(n => n[0]).slice(0, 2).join('').toUpperCase();
                return `
                  <div class="vh-about-coach-card">
                    <div>
                      <div class="vh-about-coach-top">
                        <div class="vh-about-coach-avatar" aria-hidden="true">${window.VH.utils.escapeHTML(initials)}</div>
                        <span class="vh-about-coach-sport">
                          ${window.VH.utils.escapeHTML(cat.name)}
                        </span>
                      </div>
                      <h4 class="vh-about-coach-name">${window.VH.utils.escapeHTML(c.name)}</h4>
                      <div class="vh-about-coach-role">${window.VH.utils.escapeHTML(c.title || 'Head Coach')}</div>
                    </div>
                    <div class="vh-about-coach-meta">
                      <div>${window.VH.utils.escapeHTML(c.email || '—')}</div>
                      <div>Office: ${window.VH.utils.escapeHTML(c.office || 'Athletics Complex')}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          </div>
          </section>

        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-about'), {
          before: 'Tradition of',
          words: ['competitive', 'disciplined', 'fearless'],
          after: 'distinction.'
        });
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    // =======================================================================
    // 3. NEWS VIEW (Matching media_1795325428105_dd354d38.jpg)
    // =======================================================================
    renderNewsView: function(mount) {
      let allNews = window.VH.records.news.list();
      const totalNewsCount = allNews.length;
      let news = allNews;
      const allCategories = ['ALL', 'Basketball', 'Volleyball', 'Administration'];
      
      news.forEach(item => {
        if (item.category && !allCategories.some(c => c.toLowerCase() === item.category.toLowerCase())) {
          allCategories.push(item.category);
        }
      });

      if (activeNewsCategory !== 'ALL') {
        news = news.filter(item => (item.category || '').toLowerCase() === activeNewsCategory.toLowerCase());
      }

      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls} space-y-8">
          
          <!-- Redesigned Editorial News Banner with FlipWords -->
          <section class="vh-news-hero-banner" id="vh-news-hero-banner">
            <img src="assets/stadium-night.jpg" alt="Varsity Press Stadium" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">VARSITY PRESS • LATEST NEWS</span>
                </div>
                <span class="vh-news-hero-count">${news.length} ${news.length === 1 ? 'Story' : 'Stories'} Available</span>
              </div>

              <div class="vh-news-hero-bottom">
                <div>
                  <h1 id="vh-flip-news" class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                    Stay updated with <span style="color:#C1FBD4; font-weight:500;">verified</span> dispatches.
                  </h1>
                  <p style="font-size:14px; color:rgba(255,255,255,0.78); max-width:38rem; line-height:1.55; margin:0;">
                    Game recaps, roster announcements, medical clearance updates, and official dispatches across university athletics.
                  </p>
                </div>
              </div>

              <div class="vh-news-filter-row" role="tablist" aria-label="Filter news by category">
                ${allCategories.map(cat => {
                  const isActive = activeNewsCategory.toLowerCase() === cat.toLowerCase();
                  return `
                    <button
                      type="button"
                      class="vh-news-filter-pill ${isActive ? 'is-active' : ''}"
                      onclick="window.VH.viewer.filterNews('${cat}')"
                      aria-pressed="${isActive ? 'true' : 'false'}"
                    >
                      ${cat === 'ALL' ? 'All Dispatches' : window.VH.utils.escapeHTML(cat)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </section>

          <!-- 3-Column Editorial News Grid -->
          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-viewer-contained">
          ${news.length === 0 ? `
            <div class="bg-white border border-[#E4E4E7] rounded-[20px] p-12 text-center text-gray-500">
              <p class="text-base font-semibold text-[#0B1410] mb-1">${totalNewsCount === 0 ? 'No news stories published yet.' : 'No articles found in this category.'}</p>
              ${totalNewsCount > 0 ? `
                <button type="button" onclick="window.VH.viewer.filterNews('ALL')" class="mt-3 vh-pill-btn text-xs">
                  Show All News
                </button>
              ` : '<p class="text-xs text-gray-500 mt-1">Official press releases and match recaps published by Admin will appear here.</p>'}
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              ${news.map(item => `
                <article class="vh-news-card cursor-pointer group" onclick="window.VH.viewer.openNewsArticle('${item.id}')">
                  
                  <!-- Top Image with Clean Badges -->
                  <div class="vh-news-thumb-wrap">
                    <img 
                      src="${item.image || 'assets/news-basketball.jpg'}" 
                      alt="${window.VH.utils.escapeHTML(item.title)}" 
                      class="vh-news-thumb"
                      loading="lazy"
                      decoding="async"
                      onerror="this.onerror=null; this.src='assets/news-basketball.jpg'"
                    >
                    <div class="vh-news-date-badge">
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      <span>${window.VH.utils.formatDate(item.date || item.publishedAt)}</span>
                    </div>
                    <div class="vh-news-cat-badge">
                      ${window.VH.utils.escapeHTML(item.category || 'VARSITY')}
                    </div>
                  </div>

                  <!-- Clean Light Card Body (Zero AI-slop corner facets) -->
                  <div class="vh-news-body">
                    <div class="relative z-10">
                      <h2 class="vh-news-title" style="font-family:'Inter', sans-serif; font-size:1.05rem; font-weight:600; color:#0B1410;">
                        ${window.VH.utils.escapeHTML(item.title)}
                      </h2>
                      <p class="vh-news-excerpt">
                        ${window.VH.utils.escapeHTML(item.excerpt || item.content || '')}
                      </p>
                    </div>

                    <!-- Card Footer Row -->
                    <div class="vh-news-footer">
                      <div class="vh-news-author-group">
                        <div class="vh-news-author-badge">
                          A
                        </div>
                        <span class="vh-news-author-name">
                          Author: ${window.VH.utils.escapeHTML(item.author || 'Athletics Desk')}
                        </span>
                      </div>

                      <button 
                        type="button" 
                        onclick="event.stopPropagation(); window.VH.viewer.openNewsArticle('${item.id}')"
                        class="vh-news-arrow-btn"
                        aria-label="Read full article: ${window.VH.utils.escapeHTML(item.title)}"
                      >
                        ${window.VH.utils.chevronSvg('right')}
                      </button>
                    </div>

                  </div>
                </article>
              `).join('')}
            </div>
          `}
          </div>
          </section>

        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-news'), {
          before: 'Stay updated with',
          words: ['verified', 'matchday', 'official'],
          after: 'dispatches.'
        });
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    // =======================================================================
    // 4. ROSTERS VIEW (Official Boston Celtics Card Design Layout)
    // =======================================================================
    renderRostersView: function(mount) {
      const categories = window.VH.records.categories.list();
      const athletes = window.VH.records.athletes.list();
      const today = new Date().toISOString().split('T')[0];

      const sportsWithDedicatedMen = new Set();
      const sportsWithDedicatedWomen = new Set();
      categories.forEach(c => {
        const sportKey = String(c.name || '').trim().toLowerCase();
        const g = String(c.genderDivision || c.gender || '').toLowerCase();
        const hasM = /\bmen'?s?\b/i.test(g);
        const hasW = /\bwomen'?s?\b/i.test(g);
        const isC = g.includes('co-ed') || g.includes('coed');
        if (hasM && !hasW && !isC) sportsWithDedicatedMen.add(sportKey);
        if (hasW && !hasM && !isC) sportsWithDedicatedWomen.add(sportKey);
      });

      function matchesDivision(athlete, cat, divKey) {
        if (divKey === 'ALL') return true;
        if (athlete && athlete.gender) {
          const ag = String(athlete.gender).toLowerCase();
          if (divKey === 'MEN') return ag === 'male' || ag === "men's" || ag === 'mens';
          if (divKey === 'WOMEN') return ag === 'female' || ag === "women's" || ag === 'womens';
        }
        if (!cat) return false;
        const sportKey = String(cat.name || '').trim().toLowerCase();
        const gStr = String(cat.genderDivision || cat.gender || '').toLowerCase();
        if (!gStr) return false;
        const hasMen = /\bmen'?s?\b/i.test(gStr);
        const hasWomen = /\bwomen'?s?\b/i.test(gStr);
        const isCoedOnly = gStr.includes('co-ed') || gStr.includes('coed');
        const isCombined = hasMen && hasWomen;
        if (divKey === 'MEN') {
          if (hasMen && !hasWomen && !isCoedOnly) return true;
          if (isCombined && !sportsWithDedicatedMen.has(sportKey)) return true;
          return false;
        }
        if (divKey === 'WOMEN') {
          if (hasWomen && !hasMen && !isCoedOnly) return true;
          if (isCombined && !sportsWithDedicatedWomen.has(sportKey)) return true;
          return false;
        }
        if (divKey === 'COED') return isCoedOnly || isCombined;
        return true;
      }

      const seenSports = new Set();
      const uniqueSportFilters = [];
      categories.forEach(c => {
        const sportKey = String(c.name || '').trim().toLowerCase();
        if (!sportKey || seenSports.has(sportKey)) return;
        seenSports.add(sportKey);
        uniqueSportFilters.push({ key: sportKey, label: c.name.trim(), cat: c });
      });

      let filtered = athletes;
      if (activeRosterDivision !== 'ALL') {
        filtered = filtered.filter(a => {
          const cat = categories.find(c => c.id === a.categoryId);
          return matchesDivision(a, cat, activeRosterDivision);
        });
      }
      if (activeRosterCategory !== 'ALL') {
        filtered = filtered.filter(a => {
          const cat = categories.find(c => c.id === a.categoryId);
          const sportKey = cat ? String(cat.name || '').trim().toLowerCase() : '';
          return a.categoryId === activeRosterCategory || sportKey === activeRosterCategory;
        });
      }
      if (activeRosterSearch) {
        const q = activeRosterSearch.toLowerCase();
        filtered = filtered.filter(a => 
          (a.firstName + ' ' + a.lastName).toLowerCase().includes(q) ||
          String(a.jerseyNo).includes(q) ||
          (a.position || '').toLowerCase().includes(q)
        );
      }

      const activeSportFilter = uniqueSportFilters.find(s => s.key === activeRosterCategory || s.cat.id === activeRosterCategory);
      const activeCatObj = activeSportFilter ? activeSportFilter.cat : categories.find(c => c.id === activeRosterCategory);
      const divDisplay = activeRosterDivision === 'MEN' ? "Men's" : (activeRosterDivision === 'WOMEN' ? "Women's" : (activeRosterDivision === 'COED' ? 'Co-Ed' : ''));
      const rosterHeading = activeCatObj 
        ? `${activeCatObj.name}${divDisplay ? ' (' + divDisplay + ')' : ''} Roster` 
        : (divDisplay ? `${divDisplay} Division Roster` : 'Apex State Athletics Roster');

      // Helper metric conversions matching Celtic reference design
      function formatHeightFtIn(cm) {
        if (!cm) return '6-0';
        const totalInches = Math.round(cm / 2.54);
        const ft = Math.floor(totalInches / 12);
        const inch = totalInches % 12;
        return `${ft}-${inch}`;
      }

      function formatWeightLbs(kg) {
        if (!kg) return '195';
        return String(Math.round(kg * 2.20462));
      }

      function getAthleteAge(dob) {
        if (!dob) return 21;
        const birthDate = new Date(dob);
        const refYear = 2026;
        let age = refYear - birthDate.getFullYear();
        if (birthDate.getMonth() > 10) age--;
        return (age >= 17 && age <= 40) ? age : 21;
      }

      function getAthleteExp(yearLevel) {
        const y = (yearLevel || '').toLowerCase();
        if (y.includes('fresh') || y.includes('1st') || y.includes('rook')) return 'ROOK';
        if (y.includes('sopho') || y.includes('2nd')) return '2 YRS';
        if (y.includes('jun') || y.includes('3rd')) return '3 YRS';
        if (y.includes('sen') || y.includes('4th')) return '4 YRS';
        if (y.includes('grad') || y.includes('5th')) return '5 YRS';
        return '1 YR';
      }

      // Athletic bust silhouette placeholder vector
      const silhouetteSvg = `
        <svg viewBox="0 0 160 180" class="w-full h-full text-[#7A8B99]" fill="currentColor" preserveAspectRatio="xMidYMax meet">
          <path d="M80 16 C63 16 50 29 50 47 C50 61 58 72 70 77 C68 83 67 90 64 96 C50 102 26 112 10 132 C3 141 0 155 0 172 L0 180 L160 180 L160 172 C160 155 157 141 150 132 C134 112 110 102 96 96 C93 90 92 83 90 77 C102 72 110 61 110 47 C110 29 97 16 80 16 Z" />
        </svg>
      `;

      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls} vh-roster-container space-y-8">
          
          <!-- Redesigned Shopify Editorial Rosters Hero Banner with FlipWords -->
          <section class="vh-news-hero-banner" id="vh-rosters-hero-banner">
            <img src="assets/team-huddle.jpg" alt="Varsity Squad Directory" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">OFFICIAL SQUAD DIRECTORY • 2026–2027 SEASON</span>
                </div>
                <span class="vh-news-hero-count">${filtered.length} ${filtered.length === 1 ? 'Athlete' : 'Athletes'} Listed</span>
              </div>

              <div>
                <h1 class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                  ${window.VH.utils.escapeHTML(rosterHeading)}
                </h1>
                <p id="vh-flip-rosters" style="font-size:14px; color:rgba(255,255,255,0.78); max-width:40rem; line-height:1.55; margin:0;">
                  Supporting <span style="color:#C1FBD4; font-weight:600;">cleared</span> varsity athletes across every squad.
                </p>
              </div>

              <!-- Division Pill Filters -->
              <div class="vh-news-filter-row" id="vh-roster-division-filters" role="group" aria-label="Filter rosters by division">
                <span class="vh-shop-banner-label">Division:</span>
                ${[
                  { key: 'ALL', label: 'All Divisions' },
                  { key: 'MEN', label: "Men's" },
                  { key: 'WOMEN', label: "Women's" },
                  { key: 'COED', label: 'Co-Ed' }
                ].map(d => {
                  const isDivActive = activeRosterDivision === d.key;
                  return `
                    <button
                      type="button"
                      id="btn-roster-div-${d.key.toLowerCase()}"
                      class="vh-news-filter-pill ${isDivActive ? 'is-active' : ''}"
                      onclick="window.VH.viewer.filterRosterDivision('${d.key}')"
                      aria-pressed="${isDivActive ? 'true' : 'false'}"
                    >
                      ${d.label}
                    </button>
                  `;
                }).join('')}
              </div>

              <!-- Discipline Pills & Search Bar -->
              <div class="vh-shop-banner-divider">
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    class="vh-news-filter-pill ${activeRosterCategory === 'ALL' ? 'is-active' : ''}"
                    onclick="window.VH.viewer.filterRoster('ALL')"
                    aria-pressed="${activeRosterCategory === 'ALL' ? 'true' : 'false'}"
                  >
                    All Disciplines (${filtered.length})
                  </button>
                  ${uniqueSportFilters.map(s => {
                    const isSportActive = activeRosterCategory === s.key || activeRosterCategory === s.cat.id;
                    return `
                      <button
                        type="button"
                        class="vh-news-filter-pill ${isSportActive ? 'is-active' : ''}"
                        onclick="window.VH.viewer.filterRoster('${s.key}')"
                        aria-pressed="${isSportActive ? 'true' : 'false'}"
                      >
                        ${window.VH.utils.escapeHTML(s.label)}
                      </button>
                    `;
                  }).join('')}
                </div>

                <div class="vh-shop-banner-search-wrap">
                  <span class="vh-shop-banner-search-icon" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                  </span>
                  <input
                    type="text"
                    id="roster-search-input"
                    class="vh-shop-banner-search"
                    placeholder="Search athlete or jersey #..."
                    value="${window.VH.utils.escapeHTML(activeRosterSearch)}"
                  >
                </div>
              </div>
            </div>
          </section>

          <!-- Athletes Grid: 3 columns on standard view matching Celtic design -->
          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-viewer-contained space-y-8">
          ${(() => {
            const coaches = (window.VH.records.coaches && typeof window.VH.records.coaches.list === 'function')
              ? window.VH.records.coaches.list(c => c.active !== false)
              : [];
            const activeCats = activeRosterCategory === 'ALL'
              ? uniqueSportFilters.map(u => u.cat)
              : categories.filter(c => c.id === activeRosterCategory || String(c.name || '').trim().toLowerCase() === activeRosterCategory);
            const targetDivs = activeRosterDivision === 'MEN'
              ? ["Men's"]
              : (activeRosterDivision === 'WOMEN' ? ["Women's"] : (activeRosterDivision === 'COED' ? ['Co-Ed'] : ["Men's", "Women's"]));
            const coverageRows = [];
            activeCats.forEach(c => {
              const catDivStr = String(c.genderDivision || c.gender || '');
              const divsForCat = activeRosterDivision !== 'ALL'
                ? targetDivs
                : ((/\bmen'?s?\b/i.test(catDivStr) && /\bwomen'?s?\b/i.test(catDivStr)) || /co-?ed/i.test(catDivStr)
                  ? ["Men's", "Women's"]
                  : [/\bwomen'?s?\b/i.test(catDivStr) ? "Women's" : "Men's"]);
              divsForCat.forEach(divLbl => {
                const matchedCoaches = coaches.filter(ch => {
                  if (ch.categoryId !== c.id) return false;
                  const chDiv = ch.division || ch.genderDivision || '';
                  if (!chDiv || /co-?ed/i.test(chDiv) || chDiv === 'All') return true;
                  return String(chDiv).toLowerCase() === divLbl.toLowerCase();
                });
                coverageRows.push({
                  sportName: c.name,
                  division: divLbl,
                  coachNames: matchedCoaches.map(m => m.name)
                });
              });
            });
            return `
              <div class="bg-white border border-[#E2E6E3] rounded-2xl p-5 mb-6" id="vh-roster-coach-coverage">
                <div class="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-3">Coaching Staff by Sport &amp; Division</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  ${coverageRows.map(row => `
                    <div class="flex items-center justify-between gap-2 px-3 py-2 border border-[#E2E6E3] bg-[#F8FAFC] text-xs">
                      <span class="font-bold text-[#1E2E26]">${window.VH.utils.escapeHTML(row.sportName)} (${window.VH.utils.escapeHTML(row.division)})</span>
                      ${row.coachNames.length > 0
                        ? `<span class="font-semibold text-[#14532D]">${window.VH.utils.escapeHTML(row.coachNames.join(', '))}</span>`
                        : `<span class="font-semibold text-gray-500">No coach assigned</span>`}
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          })()}
          <div class="vh-roster-grid">
            ${filtered.length === 0 ? `
              <div class="col-span-full bg-white border border-[#E5E7EB] rounded-2xl p-12 text-center text-gray-500 text-sm">
                No student-athletes found matching the selected discipline and search criteria.
              </div>
            ` : filtered.map(a => {
              const cat = categories.find(c => c.id === a.categoryId) || { name: a.categoryId };
              const age = getAthleteAge(a.dateOfBirth);
              const expText = getAthleteExp(a.yearLevel);
              const heightFtIn = formatHeightFtIn(a.heightCm);
              const weightLbs = formatWeightLbs(a.weightKg);
              const hasPhoto = Boolean(a.photo && a.photo.trim());
              const firstName = window.VH.utils.escapeHTML((a.firstName || '').toUpperCase());
              const lastName = window.VH.utils.escapeHTML((a.lastName || '').toUpperCase());
              const position = window.VH.utils.escapeHTML((a.position || 'Student-Athlete').toUpperCase());

              return `
                <!-- Boston Celtics Roster Card Style -->
                <div class="vh-celtic-card group" data-athlete-id="${a.id}">
                  
                  <!-- Upper Section: Left Rail + Photo Slot -->
                  <div class="vh-celtic-upper">
                    
                    <!-- Left Rail: Jersey Badge + Vertical Stats Stack -->
                    <div class="vh-celtic-rail">
                      <!-- Green Jersey Number Badge in Top-Left Corner -->
                      <div class="vh-celtic-jersey">
                        ${a.jerseyNo !== undefined ? a.jerseyNo : '00'}
                      </div>

                      <!-- Vertical Stats Stack: AGE, EXP, HT, WT -->
                      <div class="vh-celtic-stats-stack">
                        <div class="vh-celtic-stat">
                          <span class="vh-celtic-stat-lbl">AGE</span>
                          <span class="vh-celtic-stat-val">${age}</span>
                        </div>
                        <div class="vh-celtic-stat">
                          <span class="vh-celtic-stat-lbl">EXP</span>
                          <span class="vh-celtic-stat-val">${expText}</span>
                        </div>
                        <div class="vh-celtic-stat">
                          <span class="vh-celtic-stat-lbl">HT</span>
                          <span class="vh-celtic-stat-val">${heightFtIn}</span>
                        </div>
                        <div class="vh-celtic-stat">
                          <span class="vh-celtic-stat-lbl">WT</span>
                          <span class="vh-celtic-stat-val">${weightLbs}</span>
                        </div>
                      </div>
                    </div>

                    <!-- Right Section: Photo Slot (Default Athletic Silhouette Slot; or Custom Photo if set via Admin) -->
                    <div class="vh-celtic-photo-slot vh-player-avatar">
                      ${hasPhoto ? (() => {
                        const fit = a.photoFit || { mode: 'contain', zoom: 1, posX: 50, posY: 100 };
                        const fitMode = fit.mode === 'cover' ? 'cover' : 'contain';
                        const zoomVal = Number(fit.zoom) || 1;
                        const posX = fit.posX !== undefined ? fit.posX : 50;
                        const posY = fit.posY !== undefined ? fit.posY : (fitMode === 'cover' ? 20 : 100);
                        const inlineStyle = `object-fit:${fitMode}; object-position:${posX}% ${posY}%; transform:scale(${zoomVal}); transform-origin:${posX}% ${posY}%;`;
                        return `
                          <img 
                            src="${a.photo}" 
                            alt="${firstName} ${lastName}" 
                            class="vh-celtic-photo-img" 
                            style="${inlineStyle}"
                            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                          >
                          <div class="vh-celtic-silhouette" style="display: none;">
                            ${silhouetteSvg}
                          </div>
                        `;
                      })() : `
                        <div class="vh-celtic-silhouette">
                          ${silhouetteSvg}
                        </div>
                      `}
                    </div>

                  </div>

                  <!-- Divider Line -->
                  <div class="vh-celtic-divider"></div>

                  <!-- Lower Section: Names & Position -->
                  <div class="vh-celtic-lower">
                    <div class="vh-celtic-first-name">${firstName}</div>
                    <div class="vh-celtic-last-name">${lastName}</div>
                    <div class="flex items-center justify-between gap-2 mt-1">
                      <div class="vh-celtic-position">${position}</div>
                      ${activeRosterCategory === 'ALL' ? `
                        <span class="text-[9px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-full">
                          ${window.VH.utils.escapeHTML(cat.name)}
                        </span>
                      ` : ''}
                    </div>
                  </div>

                </div>
              `;
            }).join('')}
          </div>
          </div>
          </section>
        </div>
      `;

      const searchInput = document.getElementById('roster-search-input');
      if (searchInput && typeof searchInput.addEventListener === 'function') {
        searchInput.addEventListener('input', (e) => {
          const val = e.target.value;
          const cursorPos = typeof e.target.selectionStart === 'number' ? e.target.selectionStart : null;
          activeRosterSearch = val;
          this.renderRostersView(mount);
          const newSearch = document.getElementById('roster-search-input');
          if (newSearch && typeof newSearch.focus === 'function') {
            newSearch.focus();
            if (cursorPos !== null && typeof newSearch.setSelectionRange === 'function') {
              newSearch.setSelectionRange(cursorPos, cursorPos);
            }
          }
        });
      }

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-rosters'), {
          before: 'Supporting',
          words: ['cleared', 'disciplined', 'championship'],
          after: 'varsity athletes across every squad.'
        });
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    filterRoster: function(catId) {
      activeRosterCategory = catId;
      window.location.hash = '#rosters';
      const mount = document.getElementById('viewer-main-mount');
      if (mount) this.renderRostersView(mount);
    },

    filterRosterDivision: function(divKey) {
      activeRosterDivision = divKey || 'ALL';
      window.location.hash = '#rosters';
      const mount = document.getElementById('viewer-main-mount');
      if (mount) this.renderRostersView(mount);
    },

    // =======================================================================
    // 5. SCHEDULES VIEW
    // =======================================================================
    renderSchedulesView: function(mount) {
      const categories = window.VH.records.categories.list();
      const games = window.VH.records.games.list();

      function resolveGameDivision(game) {
        if (game.division || game.divisionId) return String(game.division || game.divisionId);
        const cat = categories.find(c => c.id === game.categoryId);
        return String((cat && (cat.genderDivision || cat.gender)) || 'All');
      }

      let filtered = games;
      if (activeScheduleCategory !== 'ALL') {
        filtered = filtered.filter(g => g.categoryId === activeScheduleCategory);
      }
      if (activeScheduleDivision !== 'ALL') {
        filtered = filtered.filter(g => {
          const gDiv = resolveGameDivision(g).toLowerCase();
          if (activeScheduleDivision === 'MEN') return /\bmen'?s?\b/i.test(gDiv);
          if (activeScheduleDivision === 'WOMEN') return /\bwomen'?s?\b/i.test(gDiv);
          if (activeScheduleDivision === 'COED') return gDiv.includes('co-ed') || gDiv.includes('coed');
          return true;
        });
      }
      if (activeScheduleStatus !== 'ALL') {
        filtered = filtered.filter(g => g.status === activeScheduleStatus);
      }

      filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls} space-y-8">
          <!-- Redesigned Shopify Editorial Schedules Hero Banner with FlipWords -->
          <section class="vh-news-hero-banner" id="vh-schedules-hero-banner">
            <img src="assets/stadium-facility.jpg" alt="Varsity Matchday Venue" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">SEASON CALENDAR • OFFICIAL FIXTURES</span>
                </div>
                <span class="vh-news-hero-count">${filtered.length} ${filtered.length === 1 ? 'Match' : 'Matches'} Listed</span>
              </div>

              <div class="vh-shop-banner-head-row">
                <div>
                  <h1 id="vh-flip-schedules" class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                    Explore <span style="color:#C1FBD4; font-weight:500;">upcoming</span> game schedules.
                  </h1>
                  <p style="font-size:14px; color:rgba(255,255,255,0.78); max-width:38rem; line-height:1.55; margin:0;">
                    Official varsity game fixtures labeled by Men's and Women's divisions across all sports.
                  </p>
                </div>

                <div class="vh-shop-banner-controls">
                  <select id="schedule-division-filter" class="vh-shop-banner-select" onchange="window.VH.viewer.filterScheduleDivision(this.value)">
                    <option value="ALL" ${activeScheduleDivision === 'ALL' ? 'selected' : ''}>All Divisions</option>
                    <option value="MEN" ${activeScheduleDivision === 'MEN' ? 'selected' : ''}>Men's Division</option>
                    <option value="WOMEN" ${activeScheduleDivision === 'WOMEN' ? 'selected' : ''}>Women's Division</option>
                    <option value="COED" ${activeScheduleDivision === 'COED' ? 'selected' : ''}>Co-Ed Division</option>
                  </select>
                  <select id="schedule-status-filter" class="vh-shop-banner-select" onchange="window.VH.viewer.filterScheduleStatus(this.value)">
                    <option value="ALL" ${activeScheduleStatus === 'ALL' ? 'selected' : ''}>All Match Statuses</option>
                    <option value="Scheduled" ${activeScheduleStatus === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
                    <option value="Live" ${activeScheduleStatus === 'Live' ? 'selected' : ''}>Live In-Progress</option>
                    <option value="Completed" ${activeScheduleStatus === 'Completed' ? 'selected' : ''}>Completed (Final)</option>
                  </select>
                </div>
              </div>

              <!-- Sport Filter Pills (strict 9999px pill geometry) -->
              <div class="vh-news-filter-row" role="tablist" aria-label="Filter schedules by sport">
                <button
                  type="button"
                  class="vh-news-filter-pill ${activeScheduleCategory === 'ALL' ? 'is-active' : ''}"
                  onclick="window.VH.viewer.filterScheduleCategory('ALL')"
                  aria-pressed="${activeScheduleCategory === 'ALL' ? 'true' : 'false'}"
                >
                  All Sports (${games.length})
                </button>
                ${categories.map(c => `
                  <button
                    type="button"
                    class="vh-news-filter-pill ${activeScheduleCategory === c.id ? 'is-active' : ''}"
                    onclick="window.VH.viewer.filterScheduleCategory('${c.id}')"
                    aria-pressed="${activeScheduleCategory === c.id ? 'true' : 'false'}"
                  >
                    ${window.VH.utils.escapeHTML(c.name)}
                  </button>
                `).join('')}
              </div>
            </div>
          </section>

          <!-- Fixture Cards List (Wide Broadcast Panoramic Layout matching media_1795324920683_50ec4894.jpg) -->
          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-viewer-contained">
          <div class="space-y-6">
            ${filtered.length === 0 ? `
              <div class="bg-white border border-[#E4E4E7] rounded-[20px] p-12 text-center text-gray-500 text-sm">
                <div class="font-bold text-[#0B1410] text-base mb-1">No fixtures</div>
                <div>${games.length === 0 ? 'There are currently no scheduled or completed fixtures.' : 'No fixtures match the chosen sport, division, or status filter.'}</div>
              </div>
            ` : filtered.map(g => window.VH.utils.renderMatchCard(g, { showAction: false })).join('')}
          </div>
          </div>
          </section>
        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-schedules'), {
          before: 'Explore',
          words: ['upcoming', 'division', 'conference'],
          after: 'game schedules.'
        });
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    filterScheduleCategory: function(catId) {
      activeScheduleCategory = catId;
      window.location.hash = '#schedules';
      const mount = document.getElementById('viewer-main-mount');
      if (mount) this.renderSchedulesView(mount);
    },

    filterScheduleDivision: function(divKey) {
      activeScheduleDivision = divKey || 'ALL';
      const mount = document.getElementById('viewer-main-mount');
      if (mount) this.renderSchedulesView(mount);
    },

    filterScheduleStatus: function(status) {
      activeScheduleStatus = status;
      const mount = document.getElementById('viewer-main-mount');
      if (mount) this.renderSchedulesView(mount);
    },

    // =======================================================================
    // 6. STANDINGS VIEW
    // =======================================================================
    renderStandingsView: function(mount) {
      const categories = window.VH.records.categories.list();
      const currentCat = categories.find(c => c.id === activeStandingsCategory) || categories[0];
      const categoryId = currentCat ? currentCat.id : 'cat_basketball';

      const allGames = window.VH.records.games.list();
      const customTeams = (window.VH.records.teams && typeof window.VH.records.teams.list === 'function')
        ? window.VH.records.teams.list(t => t.categoryId === categoryId)
        : [];
      let standingsRecord = window.VH.records.standings.get(categoryId) || {};
      const byDiv = (window.VH.services.standings && typeof window.VH.services.standings.calculateByDivision === 'function')
        ? window.VH.services.standings.calculateByDivision(allGames, categoryId, (currentCat && currentCat.teamName) || 'APEX', standingsRecord.overrides, customTeams)
        : { mens: [], womens: [] };

      const mensTeams = byDiv.mens || [];
      const womensTeams = byDiv.womens || [];

      const renderStandingsTableCard = (divisionName, isWomen, divTeams, cardId) => `
        <div class="vh-standings-card" id="${cardId}">
          <div class="vh-standings-card-head">
            <div>
              <span class="vh-standings-div-pill ${isWomen ? 'is-women' : ''}">${divisionName}</span>
              <h3 class="text-xl sm:text-2xl font-semibold text-[#000000] mt-2" style="margin-bottom:0;">
                ${window.VH.utils.escapeHTML(currentCat ? currentCat.name : 'Varsity')} — ${divisionName} Standings
              </h3>
            </div>
            <span class="px-3.5 py-1 rounded-full text-xs font-semibold" style="background:#FBFBF5; border:1px solid #E4E4E7; color:#0B1410;">
              ${divTeams.length} ${divTeams.length === 1 ? 'Team' : 'Teams'}
            </span>
          </div>

          ${divTeams.length === 0 ? `
            <div class="vh-standings-empty">
              No record yet for ${window.VH.utils.escapeHTML(currentCat ? currentCat.name : 'this sport')} (${divisionName}).
            </div>
          ` : `
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-sm">
                <thead>
                  <tr class="border-b border-[#E2E6E3] text-xs uppercase font-bold tracking-wider text-gray-400">
                    <th class="py-3 px-4">Rank</th>
                    <th class="py-3 px-4">Team</th>
                    <th class="py-3 px-3 text-center">Played</th>
                    <th class="py-3 px-3 text-center">Won</th>
                    <th class="py-3 px-3 text-center">Lost</th>
                    <th class="py-3 px-3 text-center">Drawn</th>
                    <th class="py-3 px-3 text-center">PF</th>
                    <th class="py-3 px-3 text-center">PA</th>
                    <th class="py-3 px-3 text-center">Diff</th>
                    <th class="py-3 px-4 text-center font-bold text-[#1E2E26]">Points</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#E2E6E3]">
                  ${divTeams.map((t, idx) => `
                    <tr class="hover:bg-[#F9FAF9] transition-colors ${t.isHomeTeam ? 'bg-[#F0FDF4] font-bold' : ''}">
                      <td class="py-4 px-4 font-bold text-[#1E2E26]">
                        #${t.rank || idx + 1}
                      </td>
                      <td class="py-4 px-4">
                        <div class="flex items-center gap-3">
                          <span style="display:inline-flex; background:#16211B; padding:3px; border-radius:3px; flex-shrink:0;">
                            ${window.VH.utils.getTeamBadge(t.team, 30)}
                          </span>
                          <span class="text-[#1E2E26] font-semibold">${window.VH.utils.escapeHTML(t.team)}</span>
                          ${t.isHomeTeam ? '<span class="px-2 py-0.5 rounded-full text-[10px] bg-[#1E2E26] text-white font-bold">HOME</span>' : ''}
                        </div>
                      </td>
                      <td class="py-4 px-3 text-center text-xs">${t.played}</td>
                      <td class="py-4 px-3 text-center text-xs font-semibold text-[#15803D]">${t.won}</td>
                      <td class="py-4 px-3 text-center text-xs text-[#B91C1C]">${t.lost}</td>
                      <td class="py-4 px-3 text-center text-xs text-gray-400">${t.drawn}</td>
                      <td class="py-4 px-3 text-center text-xs">${t.pointsFor}</td>
                      <td class="py-4 px-3 text-center text-xs">${t.pointsAgainst}</td>
                      <td class="py-4 px-3 text-center text-xs font-semibold ${t.diff >= 0 ? 'text-[#1E2E26]' : 'text-[#B91C1C]'}">
                        ${t.diff > 0 ? '+' + t.diff : t.diff}
                      </td>
                      <td class="py-4 px-4 text-center font-bold text-base text-[#1E2E26]">
                        ${t.pts}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}

          <div class="pt-4 border-t border-[#E4E4E7] text-xs text-gray-400 flex flex-wrap justify-between items-center gap-2">
            <span>Points System: Win = 3 PTS • Draw = 1 PT • Loss = 0 PTS</span>
            <span>Tiebreakers: Wins → Point Differential → Points For</span>
          </div>
        </div>
      `;

      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls} space-y-8">
          <!-- Redesigned Shopify Editorial Standings Hero Banner with FlipWords -->
          <section class="vh-news-hero-banner" id="vh-standings-hero-banner">
            <img src="assets/sports-football.jpg" alt="Varsity League Standings" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">LEAGUE STANDINGS • CONFERENCE TABLES</span>
                </div>
                <span class="vh-news-hero-count">
                  Updated: ${standingsRecord.lastUpdated ? window.VH.utils.formatDate(standingsRecord.lastUpdated) : 'Current Season'}
                </span>
              </div>

              <div>
                <h1 id="vh-flip-standings" class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                  Conference <span style="color:#C1FBD4; font-weight:500;">verified</span> team standings.
                </h1>
                <p style="font-size:14px; color:rgba(255,255,255,0.78); max-width:38rem; line-height:1.55; margin:0;">
                  Official collegiate conference tables separated by Men's and Women's divisions across all sports.
                </p>
              </div>

              <!-- Category Selector Pills (strict 9999px pill geometry) -->
              <div class="vh-news-filter-row" role="tablist" aria-label="Select sport standings table">
                ${categories.map(c => `
                  <button
                    type="button"
                    class="vh-news-filter-pill ${c.id === categoryId ? 'is-active' : ''}"
                    onclick="window.VH.viewer.switchStandingsCategory('${c.id}')"
                    aria-pressed="${c.id === categoryId ? 'true' : 'false'}"
                  >
                    ${window.VH.utils.escapeHTML(c.name)} (${c.code})
                  </button>
                `).join('')}
              </div>
            </div>
          </section>

          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
          <div class="vh-viewer-contained vh-standings-stack">
            ${renderStandingsTableCard("Men's Division", false, mensTeams, 'vh-standings-mens-card')}
            ${renderStandingsTableCard("Women's Division", true, womensTeams, 'vh-standings-womens-card')}
          </div>
          </section>
        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-standings'), {
          before: 'Conference',
          words: ['verified', 'official', 'updated'],
          after: 'team standings.'
        });
      }
      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    switchStandingsCategory: function(catId) {
      activeStandingsCategory = catId;
      window.location.hash = '#standings';
      const mount = document.getElementById('viewer-main-mount');
      if (mount) this.renderStandingsView(mount);
    },

    filterNews: function(category) {
      activeNewsCategory = category || 'ALL';
      const mount = document.getElementById('viewer-main-mount');
      if (mount && currentView === 'news') {
        this.renderNewsView(mount);
      }
    },

    openNewsArticle: function(articleId) {
      const article = window.VH.records.news.get(articleId);
      if (!article) return;

      const modalId = 'vh-news-article-modal';
      let modal = document.getElementById(modalId);
      if (modal) modal.remove();

      modal = document.createElement('div');
      modal.id = modalId;
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = `
        <div class="bg-white rounded-[28px] border border-[#E2E6E3] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative p-6 sm:p-8">
          <div class="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden mb-6 bg-[#16211B]">
            <img 
              src="${article.image || 'assets/news-basketball.jpg'}" 
              alt="${window.VH.utils.escapeHTML(article.title)}" 
              class="w-full h-full object-cover filter grayscale contrast-110"
              decoding="async"
              onerror="this.onerror=null; this.src='assets/news-basketball.jpg'"
            >
            <div class="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 text-white text-[11px] font-bold backdrop-blur-sm">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span>${window.VH.utils.formatDate(article.date || article.publishedAt)}</span>
            </div>
            <div class="absolute top-4 right-4 inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#14281E] text-[#4ADE80] border border-[#4ADE80]/30 text-[10px] font-extrabold tracking-widest uppercase">
              ${window.VH.utils.escapeHTML(article.category || 'VARSITY')}
            </div>
          </div>

          <div class="flex items-center gap-2.5 mb-4">
            <div class="w-8 h-8 rounded-full bg-[#1E2E26] text-white font-serif font-bold text-xs flex items-center justify-center flex-shrink-0">
              A
            </div>
            <div>
              <div class="text-xs font-bold text-[#1E2E26]">Author: ${window.VH.utils.escapeHTML(article.author || 'Athletics Information Desk')}</div>
              <div class="text-[11px] text-gray-400">APEX State University Athletics Department</div>
            </div>
          </div>

          <h2 class="text-2xl sm:text-3xl font-serif font-bold text-[#1E2E26] leading-snug mb-4">
            ${window.VH.utils.escapeHTML(article.title)}
          </h2>

          <div class="text-sm text-gray-700 leading-relaxed font-normal space-y-4 mb-8">
            <p class="font-medium text-base text-[#1E2E26]">${window.VH.utils.escapeHTML(article.excerpt || '')}</p>
            <p>${window.VH.utils.escapeHTML(article.content || '')}</p>
          </div>

          <div class="pt-6 border-t border-[#EEF2EF] flex justify-end">
            <button 
              type="button" 
              onclick="document.getElementById('${modalId}').remove()" 
              class="vh-pill-btn bg-[#1E2E26] text-white hover:bg-[#283C32] px-6 py-2.5 text-xs font-bold"
            >
              Close Article
            </button>
          </div>
        </div>
      `;

      const closeHandler = function(e) {
        if (e.key === 'Escape') {
          if (modal && modal.parentNode) modal.remove();
          window.removeEventListener('keydown', closeHandler);
        }
      };
      window.addEventListener('keydown', closeHandler);

      modal.addEventListener('click', function(e) {
        if (e.target === modal) {
          modal.remove();
          window.removeEventListener('keydown', closeHandler);
        }
      });

      document.body.appendChild(modal);
    },

    /**
     * Opens Interactive Season Highlights Video Modal
     */
    openHighlightsModal: function() {
      const modalId = 'vh-highlights-modal';
      let modal = document.getElementById(modalId);
      if (modal) modal.remove();

      modal = document.createElement('div');
      modal.id = modalId;
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = `
        <div class="vh-card bg-[#111A15] border border-white/20 text-white rounded-bento p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative">
          <div class="flex justify-between items-start mb-4 pb-4 border-b border-white/10">
            <div>
              <div class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-[#52C872]/40 bg-[#52C872]/10 text-[#52C872] mb-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-[#52C872]"></span>
                <span>FEATURED HIGHLIGHTS REEL</span>
              </div>
              <h3 class="text-xl sm:text-2xl font-serif font-bold text-white">Apex State Season Premiere</h3>
              <p class="text-xs text-white/60">Intercollegiate Athletics 2026–2027 Season</p>
            </div>
            <button type="button" class="w-8 h-8 rounded-full border border-white/20 hover:border-white/60 flex items-center justify-center text-white/70 hover:text-white transition-colors" id="btn-close-highlights">
              ✕
            </button>
          </div>

          <!-- Video / Cinematic Reel Placeholder -->
          <div class="relative w-full aspect-video rounded-2xl overflow-hidden bg-black mb-5 border border-white/10 flex items-center justify-center group">
            <img src="assets/stadium-night.jpg" alt="Stadium Atmosphere" class="absolute inset-0 w-full h-full object-cover opacity-60">
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
            <div class="relative z-10 text-center p-6">
              <div class="w-16 h-16 rounded-full bg-[#52C872] text-[#0B130E] flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#52C872]/30 cursor-pointer transform hover:scale-105 transition-transform">
                <svg class="w-6 h-6 fill-current translate-x-0.5" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </div>
              <div class="text-sm font-bold text-white tracking-wide">Apex Titans vs Summit Timberwolves</div>
              <div class="text-xs text-[#52C872] font-semibold mt-0.5">Recap: 84 - 79 | Fieldhouse Arena</div>
            </div>
            <div class="absolute bottom-3 left-4 right-4 flex justify-between items-center text-[11px] text-white/70">
              <span>02:45 / 03:12</span>
              <span>1080p 60fps HD</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p class="text-xs text-white/60">Broadcast coverage provided by Varsity Press Media.</p>
            <div class="flex items-center gap-2">
              <button type="button" class="vh-pill-btn vh-pill-btn--outline text-xs text-white border-white/20 hover:bg-white/10" id="btn-close-highlights-sub">
                Close
              </button>
              <a href="#schedules" class="vh-pill-btn text-xs bg-white text-[#0B130E] hover:bg-[#E5E9E7] inline-flex items-center gap-2" onclick="document.getElementById('${modalId}').remove()">
                <span>View All Schedules</span>
                ${window.VH.utils.arrowIcon('right')}
              </a>
            </div>
          </div>
        </div>
      `;

      function cleanup() {
        if (modal && typeof modal.remove === 'function') {
          modal.remove();
        } else if (modal && modal.parentNode) {
          modal.parentNode.removeChild(modal);
        }
        document.removeEventListener('keydown', handleKey);
      }

      function handleKey(e) {
        if (e.key === 'Escape') cleanup();
      }

      document.addEventListener('keydown', handleKey);
      modal.addEventListener('click', function(e) {
        if (e.target === modal) cleanup();
      });

      document.body.appendChild(modal);
      const btnClose = modal.querySelector('#btn-close-highlights');
      const btnCloseSub = modal.querySelector('#btn-close-highlights-sub');
      if (btnClose) btnClose.onclick = cleanup;
      if (btnCloseSub) btnCloseSub.onclick = cleanup;
    },

    /**
     * Returns an SVG icon corresponding to a sport/category
     */
    getSportIconSvg: function(catId) {
      const id = (catId || '').toLowerCase();
      if (id.includes('basket')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M4.93 4.93l4.24 4.24"/><path d="M14.83 14.83l4.24 4.24"/><path d="M14.83 9.17l4.24-4.24"/><path d="M4.93 19.07l4.24-4.24"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>`;
      }
      if (id.includes('volley')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m18.36 5.64-1.95 2.73a4 4 0 0 0 0 4.63l1.95 2.73"/><path d="m5.64 18.36 2.73-1.95a4 4 0 0 0 4.63 0l2.73 1.95"/><path d="m13.09 3.09-.78 3.25a4 4 0 0 1-2.31 2.31l-3.25.78"/></svg>`;
      }
      if (id.includes('football')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-45 12 12)"/><path d="m15.5 8.5-7 7"/><path d="m10.5 7.5 2 2"/><path d="m13.5 10.5 2 2"/><path d="m11.5 14.5 2 2"/></svg>`;
      }
      if (id.includes('socc') || id.includes('foot')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m12 7-3 3 1 4h4l1-4-3-3Z"/><path d="m9 10-4-1"/><path d="m15 10 4-1"/><path d="m10 14-2 4"/><path d="m14 14 2 4"/><path d="m12 7V2"/></svg>`;
      }
      if (id.includes('swim') || id.includes('aqua')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c1.5 1.5 3 1.5 4.5 0s3-1.5 4.5 0 3 1.5 4.5 0 3-1.5 4.5 0"/><path d="M2 17c1.5 1.5 3 1.5 4.5 0s3-1.5 4.5 0 3 1.5 4.5 0 3-1.5 4.5 0"/><circle cx="18" cy="6" r="2"/><path d="m9 8 5-2 3 3"/></svg>`;
      }
      if (id.includes('track') || id.includes('run')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-2.38C4 11.5 6.5 9 9.5 9h4c1.8 0 3.3.9 4.2 2.3l2.3 3.7"/><path d="M4 16h16"/><path d="m7 9-3-5"/><path d="m10 9-2-5"/><path d="m13 9-1-5"/><circle cx="17.5" cy="18.5" r="1.5"/><circle cx="6.5" cy="18.5" r="1.5"/></svg>`;
      }
      if (id.includes('tenn') || id.includes('racq')) {
        return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="m7 14 5 7"/><path d="m12 14-5 7"/><circle cx="19" cy="5" r="2"/></svg>`;
      }
      return `<svg class="w-6 h-6 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1c0 .55.45 1 1 1h8c.55 0 1-.45 1-1v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34"/><path d="M6 4h12v7a6 6 0 0 1-12 0V4Z"/></svg>`;
    },

    /**
     * Opens Modal displaying All Athletic Categories (Manageable in Admin)
     */
    openAllCategoriesModal: function() {
      const modalId = 'vh-all-categories-modal';
      let modal = document.getElementById(modalId);
      if (modal && typeof modal.remove === 'function') {
        modal.remove();
      } else if (modal && modal.parentNode) {
        modal.parentNode.removeChild(modal);
      }

      const categories = (window.VH.records && window.VH.records.categories) 
        ? window.VH.records.categories.list() 
        : [];
      const athletes = (window.VH.records && window.VH.records.athletes) 
        ? window.VH.records.athletes.list() 
        : [];
      const coaches = (window.VH.records && window.VH.records.coaches) 
        ? window.VH.records.coaches.list() 
        : [];

      modal = document.createElement('div');
      modal.id = modalId;
      modal.className = 'vh-cat-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'All Varsity Categories');
      modal.innerHTML = `
        <div class="vh-cat-modal-dialog">
          <!-- Shopify-Minimal Modal Header -->
          <div class="vh-cat-modal-header">
            <div>
              <span class="inline-block px-3 py-1 rounded-full text-[11px] font-medium uppercase tracking-[0.72px] bg-[#D4F9E0] text-black mb-3">
                SANCTIONED ATHLETIC DISCIPLINES
              </span>
              <h2 class="text-2xl sm:text-3xl font-light text-black tracking-tight" style="font-weight:330;">All Varsity Categories (${categories.length})</h2>
              <p class="text-sm text-[#52525B] mt-1 font-normal">
                Select a discipline below to view its official varsity roster and coaching assignments.
              </p>
            </div>
            <button 
              type="button" 
              class="vh-cat-modal-close" 
              id="btn-close-categories-modal"
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>

          <!-- Minimal Shopify.design.md Transactional Cards Grid -->
          <div class="vh-cat-modal-grid">
            ${categories.map(cat => {
              const catAthletes = athletes.filter(a => a.categoryId === cat.id);
              const coach = coaches.find(c => c.categoryId === cat.id);
              const codeLabel = cat.code || cat.id.replace('cat_', '').toUpperCase();
              const divisionLabel = cat.gender || cat.genderDivision || 'Varsity';
              const metaRight = coach
                ? 'Coach ' + window.VH.utils.escapeHTML(coach.name.split(' ').pop())
                : window.VH.utils.escapeHTML(divisionLabel);

              return `
                <button
                  type="button"
                  class="vh-modal-sport-card"
                  onclick="window.VH.viewer.filterRoster('${cat.id}'); document.getElementById('${modalId}').remove();"
                  aria-label="View ${window.VH.utils.escapeHTML(cat.name)} Roster (${catAthletes.length} Athletes)"
                >
                  <div class="vh-modal-sport-inner">
                    <div>
                      <div class="vh-modal-sport-top">
                        <span class="vh-modal-sport-code">${window.VH.utils.escapeHTML(codeLabel)}</span>
                        <span class="vh-modal-sport-division">${metaRight}</span>
                      </div>

                      <div class="mt-4">
                        <h3 class="vh-modal-sport-title">${window.VH.utils.escapeHTML(cat.name)}</h3>
                        <div class="vh-modal-sport-team">${window.VH.utils.escapeHTML(cat.teamName || 'Apex Varsity')}</div>
                      </div>

                      <p class="vh-modal-sport-desc">
                        ${window.VH.utils.escapeHTML(cat.description || 'Official collegiate program competing in Division 1.')}
                      </p>
                    </div>

                    <div class="vh-modal-sport-footer">
                      <div class="vh-modal-sport-meta">
                        <strong>${catAthletes.length}</strong> ${catAthletes.length === 1 ? 'Athlete' : 'Athletes'}
                      </div>
                      <span class="vh-modal-sport-cta">
                        <span>View Roster</span>
                        ${window.VH.utils.arrowIcon('right')}
                      </span>
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          <!-- Footer Info & Pill Actions -->
          <div class="vh-cat-modal-footer">
            <div class="text-[#71717A]">
              Manage disciplines &amp; stats inside the <strong class="text-black font-medium">Admin Console</strong>.
            </div>
            <div class="flex items-center gap-2.5">
              <a 
                href="admin-login.html" 
                class="px-5 py-2 rounded-full text-xs font-medium border border-[#E4E4E7] bg-white text-black hover:border-black transition-colors"
              >
                <span>Manage in Admin</span>
              </a>
              <button 
                type="button" 
                class="px-5 py-2 rounded-full text-xs font-medium bg-black text-white hover:bg-[#3F3F46] transition-colors cursor-pointer" 
                id="btn-close-categories-modal-sub"
              >
                <span>Close</span>
              </button>
            </div>
          </div>
        </div>
      `;

      function cleanup() {
        if (modal && typeof modal.remove === 'function') {
          modal.remove();
        } else if (modal && modal.parentNode) {
          modal.parentNode.removeChild(modal);
        }
        window.removeEventListener('keydown', handleKey);
      }

      function handleKey(e) {
        if (e.key === 'Escape') cleanup();
      }

      window.addEventListener('keydown', handleKey);
      modal.addEventListener('click', function(e) {
        if (e.target === modal) cleanup();
      });

      document.body.appendChild(modal);
      const btnClose = modal.querySelector('#btn-close-categories-modal');
      const btnCloseSub = modal.querySelector('#btn-close-categories-modal-sub');
      if (btnClose) btnClose.onclick = cleanup;
      if (btnCloseSub) btnCloseSub.onclick = cleanup;
    },

    openMerchModal: function() {
      const items = [
        { code: 'APPAREL', tag: 'Varsity Line', name: 'Heavyweight Varsity Jacket', title: 'Heavyweight Varsity Jacket', sub: 'Forest Green Wool & Leather Trim', meta: '$118.00', src: 'assets/merch-apparel.jpg' },
        { code: 'JERSEY', tag: 'Game Day #24', name: 'Apex Game-Day Jersey', title: 'Apex Game-Day Jersey', sub: 'Men’s & Women’s Divisions • Breathable Mesh', meta: '$74.00', src: 'assets/merch-jersey.jpg' },
        { code: 'FLEECE', tag: 'Campus Exclusive', name: 'Apex Varsity Fleece Hoodie', title: 'Apex Varsity Fleece Hoodie', sub: '480gsm Combed Cotton • Embroidered Crest', meta: '$86.00', src: 'assets/merch-hoodie.jpg' },
        { code: 'HEADWEAR', tag: 'Limited Edition', name: 'Collegiate Crown Cap', title: 'Collegiate Crown Cap', sub: 'Structured Obsidian Twill & Mint Stitch', meta: '$32.00', src: 'assets/merch-cap.jpg' },
        { code: 'EQUIPMENT', tag: 'Varsity Travel', name: 'Varsity Pro Duffel Bag', title: 'Varsity Pro Duffel Bag', sub: 'Ballistic Nylon • Sideline Issue', meta: '$94.00', src: 'assets/merch-duffel.jpg' }
      ];

      let existing = document.getElementById('vh-merch-modal');
      if (existing && typeof existing.remove === 'function') existing.remove();

      const modal = document.createElement('div');
      modal.id = 'vh-merch-modal';
      modal.className = 'vh-cat-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'University Sport Merch');
      modal.innerHTML = `
        <div class="vh-cat-modal-dialog vh-merch-modal-dialog">
          <div class="vh-cat-modal-header">
            <div>
              <span class="inline-block px-3 py-1 rounded-full text-[11px] font-medium uppercase tracking-[0.72px] bg-[#D4F9E0] text-black mb-3">OFFICIAL UNIVERSITY STORE</span>
              <h2 class="text-2xl sm:text-3xl font-light text-black tracking-tight" style="font-weight:330;">University Sport Merch</h2>
              <p class="text-sm text-[#52525B] mt-1 font-normal">Drag, click side cards, or use arrow keys to browse Apex State collegiate gear.</p>
            </div>
            <button type="button" class="vh-cat-modal-close" data-modal-close aria-label="Close modal">✕</button>
          </div>

          <div id="vh-merch-tilt-mount"></div>

          <div class="vh-tc-caption-bar">
            <div>
              <div id="vh-tc-active-tag" class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#14532D]">${window.VH.utils.escapeHTML(items[0].code)} • ${window.VH.utils.escapeHTML(items[0].tag)}</div>
              <div id="vh-tc-active-title" class="text-lg sm:text-xl font-medium text-black mt-0.5">${window.VH.utils.escapeHTML(items[0].title)}</div>
              <div id="vh-tc-active-sub" class="text-xs text-[#52525B] mt-0.5">${window.VH.utils.escapeHTML(items[0].sub)}</div>
            </div>
            <div id="vh-tc-active-price" class="px-4 py-1.5 rounded-full bg-white border border-[#E4E4E7] text-sm font-semibold text-black">${window.VH.utils.escapeHTML(items[0].meta)}</div>
          </div>

          <div class="vh-cat-modal-footer">
            <div class="text-[#71717A]">Apex State Campus Outfitter • Official 2026–2027 Collection</div>
            <button type="button" class="px-5 py-2 rounded-full text-xs font-medium bg-black text-white hover:bg-[#3F3F46] transition-colors cursor-pointer" data-modal-close>Close</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      let tcHandle = null;
      const mountEl = modal.querySelector('#vh-merch-tilt-mount');
      if (mountEl && window.VH.motion && typeof window.VH.motion.TiltCarousel === 'function') {
        tcHandle = window.VH.motion.TiltCarousel(mountEl, {
          items: items,
          ariaLabel: 'Apex State Merch Gallery',
          onActiveChange: function(active) {
            const tagEl = modal.querySelector('#vh-tc-active-tag');
            const titleEl = modal.querySelector('#vh-tc-active-title');
            const subEl = modal.querySelector('#vh-tc-active-sub');
            const priceEl = modal.querySelector('#vh-tc-active-price');
            if (tagEl) tagEl.textContent = active.code + ' • ' + active.tag;
            if (titleEl) titleEl.textContent = active.title;
            if (subEl) subEl.textContent = active.sub;
            if (priceEl) priceEl.textContent = active.meta;
          }
        });
      }

      function cleanup() {
        if (tcHandle && typeof tcHandle.destroy === 'function') tcHandle.destroy();
        if (modal && typeof modal.remove === 'function') modal.remove();
        window.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') cleanup(); }
      window.addEventListener('keydown', onKey);
      modal.addEventListener('click', function(e) { if (e.target === modal) cleanup(); });
      modal.querySelectorAll('[data-modal-close]').forEach(function(btn) { btn.onclick = cleanup; });
    },

    openVenuesModal: function() {
      const venues = [
        {
          id: 'fieldhouse',
          title: 'Apex Main Fieldhouse',
          category: 'Basketball & Volleyball',
          year: 'Cap. 4,200 • 2026',
          image: 'assets/venue-fieldhouse.jpg',
          route: 'schedules'
        },
        {
          id: 'dome',
          title: 'Apex State Dome & Turf',
          category: 'Football & Night Rivalry',
          year: 'Cap. 11,500 • 2026',
          image: 'assets/stadium-night.jpg',
          route: 'schedules'
        },
        {
          id: 'arena',
          title: 'Collegiate Athletic Arena',
          category: 'Main Complex & Medical',
          year: 'North Campus • 2026',
          image: 'assets/stadium-facility.jpg',
          route: 'about'
        },
        {
          id: 'track',
          title: 'Apex Track & Field Oval',
          category: 'Varsity Track & Relays',
          year: '8-Lane Oval • 2026',
          image: 'assets/venue-track.jpg',
          route: 'schedules'
        }
      ];

      let existing = document.getElementById('vh-venues-modal');
      if (existing && typeof existing.remove === 'function') existing.remove();

      const modal = document.createElement('div');
      modal.id = 'vh-venues-modal';
      modal.className = 'vh-cat-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Home Venues for Home games');
      modal.innerHTML = `
        <div class="vh-cat-modal-dialog vh-venues-modal-dialog">
          <div class="vh-cat-modal-header">
            <div>
              <span class="inline-block px-3 py-1 rounded-full text-[11px] font-medium uppercase tracking-[0.72px] bg-[#D4F9E0] text-black mb-3">HOME VENUES FOR HOME GAMES</span>
              <h2 class="text-2xl sm:text-3xl font-light text-black tracking-tight" style="font-weight:330;">Campus Venues &amp; Facilities</h2>
              <p class="text-sm text-[#52525B] mt-1 font-normal">Hover or select any venue to preview home grounds and open match fixtures.</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap justify-end">
              <div class="flex items-center gap-1" role="group" aria-label="Transition effect">
                <button type="button" class="vh-pi-mode-pill is-active" data-pi-mode="mirror">Mirror</button>
                <button type="button" class="vh-pi-mode-pill" data-pi-mode="grain">Grain</button>
                <button type="button" class="vh-pi-mode-pill" data-pi-mode="gradient">Gradient</button>
                <button type="button" class="vh-pi-mode-pill" data-pi-mode="pixel">Pixel</button>
              </div>
              <button type="button" class="vh-cat-modal-close" data-modal-close aria-label="Close modal">✕</button>
            </div>
          </div>

          <div id="vh-venues-project-index"></div>

          <div class="vh-cat-modal-footer">
            <div class="text-[#71717A]">Click any venue row or the round launch button to view fixtures.</div>
            <button type="button" class="px-5 py-2 rounded-full text-xs font-medium bg-black text-white hover:bg-[#3F3F46] transition-colors cursor-pointer" data-modal-close>Close</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      let piHandle = null;
      function cleanup() {
        if (piHandle && typeof piHandle.destroy === 'function') piHandle.destroy();
        if (modal && typeof modal.remove === 'function') modal.remove();
        window.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') cleanup(); }
      window.addEventListener('keydown', onKey);
      modal.addEventListener('click', function(e) { if (e.target === modal) cleanup(); });
      modal.querySelectorAll('[data-modal-close]').forEach(function(btn) { btn.onclick = cleanup; });

      const piMount = modal.querySelector('#vh-venues-project-index');
      if (piMount && window.VH.motion && typeof window.VH.motion.ProjectIndex === 'function') {
        piHandle = window.VH.motion.ProjectIndex(piMount, {
          heading: 'Home venues',
          counterLabel: 'Venue',
          countNoun: 'venues',
          projects: venues,
          transition: 'mirror',
          intensity: 0.72,
          mode: 'hover',
          onOpen: function(venue) {
            cleanup();
            window.VH.viewer.navigate((venue && venue.route) || 'schedules');
          }
        });
      }

      modal.querySelectorAll('[data-pi-mode]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          modal.querySelectorAll('[data-pi-mode]').forEach(function(b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          if (piHandle && typeof piHandle.setTransition === 'function') {
            piHandle.setTransition(btn.getAttribute('data-pi-mode'));
          }
        });
      });
    },

    openDevelopersModal: function() {
      let existing = document.getElementById('vh-developers-modal');
      if (existing && typeof existing.remove === 'function') existing.remove();

      const modal = document.createElement('div');
      modal.id = 'vh-developers-modal';
      modal.className = 'vh-cat-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'VarsityHub Developers');
      modal.innerHTML = `
        <div class="vh-cat-modal-dialog" style="max-width:740px;">
          <div class="vh-cat-modal-header" style="margin-bottom:18px; padding-bottom:16px;">
            <div>
              <span class="inline-block px-3 py-1 rounded-full text-[11px] font-medium uppercase tracking-[0.72px] bg-[#D4F9E0] text-black mb-2">ENGINEERING COLLECTIVE</span>
              <h2 class="text-xl sm:text-2xl font-light text-black tracking-tight" style="font-weight:330;">VarsityHub Student Developers</h2>
            </div>
            <button type="button" class="vh-cat-modal-close" data-modal-close aria-label="Close modal">✕</button>
          </div>

          <div id="vh-dev-orbit-modal-mount"></div>
        </div>
      `;

      document.body.appendChild(modal);

      let orbitHandle = null;
      function cleanup() {
        if (orbitHandle && typeof orbitHandle.destroy === 'function') orbitHandle.destroy();
        if (modal && typeof modal.remove === 'function') modal.remove();
        window.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') cleanup(); }
      window.addEventListener('keydown', onKey);
      modal.addEventListener('click', function(e) { if (e.target === modal) cleanup(); });
      modal.querySelectorAll('[data-modal-close]').forEach(function(btn) { btn.onclick = cleanup; });

      const orbitMount = modal.querySelector('#vh-dev-orbit-modal-mount');
      if (orbitMount && window.VH.motion && typeof window.VH.motion.OrbitCard === 'function') {
        orbitHandle = window.VH.motion.OrbitCard(orbitMount, {
          count: DEV_TEAM_MEMBERS.length,
          label: 'student developers',
          body: 'Systems analysis, UI/UX craft, frontend architecture, JS engineering, QA testing, and technical documentation.',
          cta: 'Navigate to Dev Page',
          href: '#developers',
          members: DEV_TEAM_MEMBERS,
          onAction: function() {
            cleanup();
            window.location.hash = '#developers';
            window.VH.viewer.navigate('developers');
          }
        });
      }
    },

    // =======================================================================
    // 7. DEDICATED DEVELOPERS TEAM PAGE (#developers)
    // =======================================================================
    renderDevelopersView: function(mount) {
      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls}">
          <section class="vh-news-hero-banner" id="vh-developers-hero-banner">
            <img src="assets/venue-fieldhouse.jpg" alt="VarsityHub Engineering" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">ENGINEERING TEAM • VARSITYHUB</span>
                </div>
                <span class="vh-news-hero-count">${DEV_TEAM_MEMBERS.length} Student Developers</span>
              </div>

              <div>
                <h1 id="vh-flip-developers" class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                  Meet the <span style="color:#C1FBD4; font-weight:500;">student</span> team building VarsityHub.
                </h1>
                <p style="font-size:14px; color:rgba(255,255,255,0.78); max-width:44rem; line-height:1.58; margin:0;">
                  Project leadership, system analysis, UI/UX design, frontend &amp; JavaScript development, quality assurance, and documentation.
                </p>
              </div>

              <div class="vh-news-filter-row">
                <a href="#home" class="vh-news-filter-pill" style="text-decoration:none;">← Back to Home</a>
                <button type="button" onclick="window.VH.viewer.openReportBugModal()" class="vh-news-filter-pill is-active">
                  Report a Bug
                </button>
              </div>
            </div>
          </section>

          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
            <div class="vh-viewer-contained space-y-10">
              <div id="vh-dev-page-orbit" data-vh-scroll-reveal></div>

              <div>
                <div class="mb-5 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div class="vh-shop-eyebrow" style="color:#14532D; margin-bottom:4px;">CORE CONTRIBUTORS</div>
                    <h2 class="text-2xl sm:text-3xl font-semibold text-[#0B1410]" data-vh-blur-reveal data-vh-blur="13">Project Builders &amp; Roles</h2>
                  </div>
                  <span class="text-xs text-[#71717A]">Hover or tap any card to reveal role notes, Batangas time, and channels</span>
                </div>

                <div class="vh-dev-page-grid">
                  ${DEV_TEAM_MEMBERS.map(d => `<div id="vh-dev-card-${d.id}" data-dev-name="${window.VH.utils.escapeHTML(d.name)}">${window.VH.utils.escapeHTML(d.name)} • ${window.VH.utils.escapeHTML(d.role)}</div>`).join('')}
                </div>
              </div>
            </div>
          </section>
        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.OrbitCard === 'function') {
        const pageOrbitEl = document.getElementById('vh-dev-page-orbit');
        if (pageOrbitEl) {
          window.VH.motion.OrbitCard(pageOrbitEl, {
            count: DEV_TEAM_MEMBERS.length,
            label: 'student builders',
            body: 'Drag the concentric rings or hover over a pixel-art developer portrait in orbit.',
            cta: 'Send Mock Bug Report',
            href: '#developers',
            members: DEV_TEAM_MEMBERS,
            onAction: function() {
              window.VH.viewer.openReportBugModal();
            }
          });
        }
      }

      if (window.VH.motion && typeof window.VH.motion.TeamMemberCard === 'function') {
        DEV_TEAM_MEMBERS.forEach(function(dev) {
          const slot = document.getElementById('vh-dev-card-' + dev.id);
          if (slot) window.VH.motion.TeamMemberCard(slot, dev);
        });
      }

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-developers'), {
          before: 'Meet the',
          words: ['student', 'engineering', 'design'],
          after: 'team building VarsityHub.'
        });
      }

      if (window.VH.motion && typeof window.VH.motion.mountPixelBlasts === 'function') {
        window.VH.motion.mountPixelBlasts(mount);
      }
    },

    openReportBugModal: function() {
      let existing = document.getElementById('vh-report-bug-modal');
      if (existing && typeof existing.remove === 'function') existing.remove();

      const modal = document.createElement('div');
      modal.id = 'vh-report-bug-modal';
      modal.className = 'vh-cat-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Report a Bug');
      modal.innerHTML = `
        <div class="vh-cat-modal-dialog" style="max-width:680px;">
          <div class="vh-cat-modal-header">
            <div>
              <span class="inline-block px-3 py-1 rounded-full text-[11px] font-medium uppercase tracking-[0.72px] bg-[#D4F9E0] text-black mb-3">DEVELOPER DIAGNOSTICS</span>
              <h2 class="text-2xl sm:text-3xl font-light text-black tracking-tight" style="font-weight:330;">Report a Bug</h2>
              <p class="text-sm text-[#52525B] mt-1 font-normal">Send a mock problem report through our step-by-step verification pipeline.</p>
            </div>
            <button type="button" class="vh-cat-modal-close" data-modal-close aria-label="Close modal">✕</button>
          </div>

          <div id="vh-bug-verify-flow"></div>

          <div class="vh-cat-modal-footer">
            <div class="text-[#71717A]">Simulated VerifyFlow pipeline • Safe sandbox submission</div>
            <button type="button" class="px-5 py-2 rounded-full text-xs font-medium bg-black text-white hover:bg-[#3F3F46] transition-colors cursor-pointer" data-modal-close>Close</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      let vfHandle = null;
      function cleanup() {
        if (vfHandle && typeof vfHandle.destroy === 'function') vfHandle.destroy();
        if (modal && typeof modal.remove === 'function') modal.remove();
        window.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') cleanup(); }
      window.addEventListener('keydown', onKey);
      modal.addEventListener('click', function(e) { if (e.target === modal) cleanup(); });
      modal.querySelectorAll('[data-modal-close]').forEach(function(btn) { btn.onclick = cleanup; });

      const vfMount = modal.querySelector('#vh-bug-verify-flow');
      if (vfMount && window.VH.motion && typeof window.VH.motion.VerifyFlow === 'function') {
        vfHandle = window.VH.motion.VerifyFlow(vfMount, {
          title: 'Send Mock Problem Report',
          provider: 'GitHub',
          destination: 'VarsityHub',
          showBugForm: true,
          signInLabel: 'Verify & Send Mock Issue',
          continueLabel: 'Done',
          onSignIn: function(payload) {
            if (window.VH.storage && typeof window.VH.storage.get === 'function') {
              try {
                const list = window.VH.storage.get('vh_mock_bug_reports') || [];
                list.unshift(payload);
                window.VH.storage.set('vh_mock_bug_reports', list.slice(0, 20));
              } catch (_) {}
            }
          },
          onContinue: function() {
            cleanup();
          }
        });
      }
    },

    /**
     * Featured Players Carousel Controllers
     * Smooth hardware-accelerated card sliding motion without page flashing/blinking
     */
    switchFeaturedCarousel: function(index) {
      const items = (window.VH.records && window.VH.records.featuredPlayers)
        ? window.VH.records.featuredPlayers.listResolved()
        : [];
      if (items.length === 0) return;
      activeFeaturedCarouselIndex = ((index % items.length) + items.length) % items.length;

      const stage = document.getElementById('vh-featured-stage');
      if (stage) {
        // Update DOM attributes on existing card wrappers to trigger 60fps CSS transitions
        const wrappers = stage.querySelectorAll('.vh-featured-card-wrapper');
        const N = items.length;
        wrappers.forEach(card => {
          const cardIdx = parseInt(card.getAttribute('data-feat-index'), 10);
          if (isNaN(cardIdx)) return;
          
          let diff = cardIdx - activeFeaturedCarouselIndex;
          while (diff > N / 2) diff -= N;
          while (diff < -N / 2) diff += N;
          
          let pos = 'center';
          if (N > 1) {
            if (diff === 0) pos = 'center';
            else if (diff === -1) pos = 'left';
            else if (diff === 1) pos = 'right';
            else pos = diff < 0 ? 'far-left' : 'far-right';
          }
          
          card.setAttribute('data-pos', pos);
          if (pos === 'center') {
            card.classList.add('active');
            card.classList.remove('side');
          } else {
            card.classList.remove('active');
            card.classList.add('side');
          }
        });

        // Update dot indicators
        const dotsContainer = document.querySelector('.vh-carousel-dots');
        if (dotsContainer) {
          const dots = dotsContainer.querySelectorAll('.vh-carousel-dot');
          dots.forEach((dot, dotIdx) => {
            if (dotIdx === activeFeaturedCarouselIndex) {
              dot.classList.add('active');
            } else {
              dot.classList.remove('active');
            }
          });
        }
      } else {
        const mount = document.getElementById('viewer-main-mount');
        if (mount && (!window.location.hash || window.location.hash === '#home')) {
          this.renderHomeView(mount);
        }
      }
    },

    renderPrivacyView: function(mount) {
      const slideStageCls = shouldAnimateSlide ? ('vh-page-stage vh-page-enter-' + slideDirection) : 'vh-page-stage';
      shouldAnimateSlide = false;

      mount.innerHTML = `
        <div class="${slideStageCls}">
          <section class="vh-news-hero-banner" id="vh-privacy-hero-banner">
            <img src="assets/stadium-facility.jpg" alt="Apex State Athletics Facility" class="vh-news-hero-bg" onerror="this.style.display='none'">
            <div class="vh-news-hero-scrim" aria-hidden="true"></div>

            <div class="vh-news-hero-inner">
              <div class="vh-news-hero-top">
                <div class="flex items-center gap-2.5">
                  <span class="vh-accent-bar" style="background:#52C872;"></span>
                  <span class="vh-shop-eyebrow" style="color:#D4F9E0;">GOVERNANCE &amp; COMPLIANCE • PRIVACY POLICY</span>
                </div>
                <span class="vh-news-hero-count">Effective: November 2026</span>
              </div>

              <div>
                <h1 id="vh-flip-privacy" class="vh-shop-display text-white text-3xl sm:text-5xl" style="font-weight:300; color:#FFFFFF; margin:0 0 10px 0;">
                  Transparent <span style="color:#C1FBD4; font-weight:500;">privacy</span> &amp; data protection.
                </h1>
                <p style="font-size:14px; color:rgba(255,255,255,0.78); max-width:44rem; line-height:1.58; margin:0;">
                  How VarsityHub (Apex State University Athletics) handles public athletic information, portal records, medical clearance documents, and local browser storage.
                </p>
              </div>

              <div class="vh-news-filter-row">
                <a href="#home" class="vh-news-filter-pill" style="text-decoration:none;">← Back to Home</a>
                <a href="#about" class="vh-news-filter-pill is-active" style="text-decoration:none;">About Athletics</a>
              </div>
            </div>
          </section>

          <section class="vh-light-page-band" data-vh-pixel-blast data-pb-cell-size="12" data-pb-speed="0.5" data-pb-coverage="1.3">
            <div class="vh-viewer-contained vh-privacy-stack">
              <div class="vh-privacy-summary" data-vh-scroll-reveal>
                <div style="max-width:46rem;">
                  <span class="vh-privacy-badge" style="margin-bottom:10px;">PRIVACY SUMMARY</span>
                  <h2 class="vh-privacy-title" style="font-size:22px; margin-bottom:6px;">Local-First Athletic Platform Without Third-Party Ad Tracking</h2>
                  <p class="vh-privacy-text">
                    VarsityHub stores operational roster, fixture, standings, and portal clearance records locally in your browser. Public viewer pages display only athletic competition information and never expose confidential medical scans or portal credentials.
                  </p>
                </div>
                <a href="#home" class="vh-pill-btn vh-pill-btn--outline text-xs" style="white-space:nowrap;">Return Home</a>
              </div>

              <div class="vh-privacy-grid" data-vh-scroll-reveal style="--vh-sr-delay:60ms;">
                <article class="vh-privacy-card">
                  <span class="vh-privacy-badge">01 · PUBLIC DATA</span>
                  <h3 class="vh-privacy-title">Public Athletic &amp; Team Information</h3>
                  <ul class="vh-privacy-list">
                    <li>Public viewer routes (Home, News, Rosters, Schedules, Standings, About, Developers) display varsity team names, sport &amp; division assignments, jersey numbers, match results, coaching directory contacts, and press notices.</li>
                    <li>No visitor registration or personal profile tracking is required to browse public schedules, rosters, or division standings.</li>
                  </ul>
                </article>

                <article class="vh-privacy-card">
                  <span class="vh-privacy-badge">02 · PORTAL RECORDS</span>
                  <h3 class="vh-privacy-title">Student-Athlete &amp; Coaching Portal Data</h3>
                  <ul class="vh-privacy-list">
                    <li>Authenticated Athlete, Coach, and Admin portals manage student-athlete records including eligibility status, clearance validity dates (365-day cycle), physical measurements (height, weight, BMI), training attendance, and digital credential IDs.</li>
                    <li>Coaching staff views are scoped strictly to each coach's Admin-assigned sport category and division (Men's or Women's).</li>
                  </ul>
                </article>

                <article class="vh-privacy-card">
                  <span class="vh-privacy-badge">03 · CONFIDENTIAL FILES</span>
                  <h3 class="vh-privacy-title">Medical Clearance Documents &amp; Uploads</h3>
                  <ul class="vh-privacy-list">
                    <li>Physician-signed clearance uploads (<code>VH-MED-NEW-2026</code> and <code>VH-MED-INJURY-2026</code>, image or PDF up to 500 KB) submitted through the Athlete Portal are accessible only for Admin Mailbox clearance review.</li>
                    <li>Uploaded documents and clinical review remarks are never published on public viewer pages or athlete public rosters.</li>
                  </ul>
                </article>

                <article class="vh-privacy-card">
                  <span class="vh-privacy-badge">04 · STORAGE &amp; COOKIES</span>
                  <h3 class="vh-privacy-title">Client-Side Browser Storage &amp; Zero Trackers</h3>
                  <ul class="vh-privacy-list">
                    <li>VarsityHub operates as a static client-side application storing portal state in browser <code>localStorage</code> and <code>sessionStorage</code> so data persists cleanly across visits without external server resale.</li>
                    <li>We do not run third-party advertising cookies, cross-site behavioral trackers, or data-broker telemetry scripts.</li>
                  </ul>
                </article>

                <article class="vh-privacy-card">
                  <span class="vh-privacy-badge">05 · ACCESS &amp; RETENTION</span>
                  <h3 class="vh-privacy-title">Data Retention, Updates &amp; Removal</h3>
                  <ul class="vh-privacy-list">
                    <li>Records remain stored in browser storage until updated or deleted by an authorized Administrator, or cleared by clearing your browser's site data for this domain.</li>
                    <li>Student-athletes and staff may request roster updates, profile corrections, or clearance document reviews through the Athletics Administration Office.</li>
                  </ul>
                </article>

                <article class="vh-privacy-card">
                  <span class="vh-privacy-badge">06 · CONTACT &amp; LINKS</span>
                  <h3 class="vh-privacy-title">External Links &amp; Athletics Contact</h3>
                  <ul class="vh-privacy-list">
                    <li>External links (such as GitHub, LinkedIn, X/Twitter, or email/telephone actions) leave the VarsityHub site and are subject to those providers' respective privacy policies.</li>
                    <li>For privacy questions or record requests, contact <strong>athletics@apexstate.edu</strong> or call <strong>(555) 234-8900</strong>.</li>
                  </ul>
                </article>
              </div>
            </div>
          </section>
        </div>
      `;

      if (window.VH.motion && typeof window.VH.motion.FlipWords === 'function') {
        window.VH.motion.FlipWords(document.getElementById('vh-flip-privacy'), {
          before: 'Transparent',
          words: ['privacy', 'clearance', 'record'],
          after: '& data protection.'
        });
      }
    },

    nextFeatured: function() {
      this.switchFeaturedCarousel(activeFeaturedCarouselIndex + 1);
    },

    prevFeatured: function() {
      this.switchFeaturedCarousel(activeFeaturedCarouselIndex - 1);
    }
  };

})(window);
