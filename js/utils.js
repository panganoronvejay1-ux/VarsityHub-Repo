/**
 * VarsityHub - Shared Utilities (utils.js)
 * Clean, stateless helper functions attached to window.VH.utils
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  window.VH.utils = {
    /**
     * Escapes HTML characters to prevent XSS attacks
     * @param {*} input 
     * @returns {string}
     */
    escapeHTML: function(input) {
      if (input === null || input === undefined) return '';
      return String(input)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    /**
     * Thick rounded-stroke chevron SVG matching uploaded circle-chevron icon
     * @param {string} dir - 'right' | 'left'
     * @returns {string}
     */
    chevronSvg: function(dir) {
      const pts = dir === 'left' ? '14.5 7 9.5 12 14.5 17' : '9.5 7 14.5 12 9.5 17';
      return '<svg class="vh-btn-chevron-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="' + pts + '"/></svg>';
    },

    /**
     * Blended circular chevron badge for CTA and link buttons
     * @param {string} dir - 'right' | 'left'
     * @returns {string}
     */
    arrowIcon: function(dir) {
      return '<span class="vh-btn-arrow-badge" aria-hidden="true">' + this.chevronSvg(dir) + '</span>';
    },

    /**
     * Generates a unique, prefixed random identifier
     * @param {string} prefix 
     * @returns {string}
     */
    generateId: function(prefix) {
      const p = prefix ? String(prefix).trim() + '_' : 'id_';
      const timestamp = Date.now().toString(36);
      const randomPart = Math.random().toString(36).substring(2, 8);
      return p + timestamp + '_' + randomPart;
    },

    /**
     * Deep clone an object or array via JSON serialization
     * @param {*} obj 
     * @returns {*}
     */
    deepClone: function(obj) {
      if (obj === null || typeof obj !== 'object') return obj;
      try {
        return JSON.parse(JSON.stringify(obj));
      } catch (err) {
        console.error('[VH.utils.deepClone] Failed to clone:', err);
        return Object.assign({}, obj);
      }
    },

    /**
     * Format ISO date string into human-readable format
     * @param {string|Date} dateInput 
     * @param {string} style - 'short' | 'medium' | 'long' | 'relative'
     * @returns {string}
     */
    formatDate: function(dateInput, style) {
      if (!dateInput) return '—';
      const d = new Date(dateInput);
      if (isNaN(d.getTime())) return String(dateInput);

      if (style === 'relative') {
        const now = new Date();
        const diffMs = d.getTime() - now.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Tomorrow';
        if (diffDays === -1) return 'Yesterday';
        if (diffDays > 1 && diffDays <= 7) return 'In ' + diffDays + ' days';
        if (diffDays < -1 && diffDays >= -7) return Math.abs(diffDays) + ' days ago';
      }

      if (style === 'short') {
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }

      if (style === 'long') {
        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
      }

      return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' });
    },

    /**
     * Formats 24h time '15:30' into '3:30 PM'
     * @param {string} timeStr 
     * @returns {string}
     */
    formatTime: function(timeStr) {
      if (!timeStr) return '—';
      const parts = String(timeStr).split(':');
      if (parts.length < 2) return timeStr;

      let hours = parseInt(parts[0], 10);
      const minutes = parts[1].padStart(2, '0');
      if (isNaN(hours)) return timeStr;

      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // 0 hour is 12 AM
      return hours + ':' + minutes + ' ' + ampm;
    },

    /**
     * Calculates age in years from a date of birth
     * @param {string} dobString 
     * @returns {number|null}
     */
    calculateAge: function(dobString) {
      if (!dobString) return null;
      const dob = new Date(dobString);
      if (isNaN(dob.getTime())) return null;

      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      return age >= 0 ? age : null;
    },

    /**
     * Checks if a date string is a valid real date
     * @param {string} dateStr 
     * @returns {boolean}
     */
    isDateValid: function(dateStr) {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return !isNaN(d.getTime());
    },

    /**
     * Converts a string into a URL-friendly slug
     * @param {string} text 
     * @returns {string}
     */
    slugify: function(text) {
      if (!text) return '';
      return String(text)
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
    },

    /**
     * Debounces a function call
     * @param {Function} func 
     * @param {number} waitMs 
     * @returns {Function}
     */
    debounce: function(func, waitMs) {
      let timeout;
      return function() {
        const context = this;
        const args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(function() {
          func.apply(context, args);
        }, waitMs || 250);
      };
    },

    /**
     * Sanitizes all string values of an object recursively
     * @param {Object} obj 
     * @returns {Object}
     */
    sanitizeObject: function(obj) {
      if (!obj || typeof obj !== 'object') return obj;
      const cleaned = Array.isArray(obj) ? [] : {};
      for (const k in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, k)) {
          const val = obj[k];
          if (typeof val === 'string') {
            cleaned[k] = val.trim();
          } else if (val && typeof val === 'object') {
            cleaned[k] = window.VH.utils.sanitizeObject(val);
          } else {
            cleaned[k] = val;
          }
        }
      }
      return cleaned;
    },

    /**
     * Returns an SVG team crest badge matching the exact squircle badge in the design
     * @param {string} teamName 
     * @param {number} [size=68]
     * @returns {string} HTML SVG string
     */
    getTeamBadge: function(teamName, size) {
      size = size || 68;
      const name = String(teamName || '').toLowerCase();

      // Check custom admin-uploaded team logo first
      if (window.VH && window.VH.records && window.VH.records.teams && typeof window.VH.records.teams.findByName === 'function') {
        const customTeam = window.VH.records.teams.findByName(teamName);
        if (customTeam && customTeam.logo && customTeam.logo.trim()) {
          return `
            <div class="vh-team-badge" style="width:${size}px; height:${size}px; background:#FFFFFF; padding:4px; border:2px solid rgba(255,255,255,0.22); box-sizing:border-box;">
              <img src="${this.escapeHTML(customTeam.logo)}" alt="${this.escapeHTML(teamName)}" style="width:100%; height:100%; object-fit:contain; border-radius:14px;">
            </div>
          `;
        }
      }
      
      if (name.includes('apex') || name.includes('titan') || name.includes('spiker') || name.includes('striker') || name.includes('harrier') || name.includes('wave')) {
        // Exact match to Apex Titans logo in reference mockup (Faceted 3D 'A' + Mint Dot)
        return `<div class="vh-team-badge" style="width:${size}px; height:${size}px;" title="${this.escapeHTML(teamName)}">
          <svg viewBox="0 0 68 68" width="${size}" height="${size}" fill="none">
            <rect width="68" height="68" rx="20" fill="url(#apex-grad)" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <defs>
              <linearGradient id="apex-grad" x1="0" y1="0" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stop-color="#233E31"/>
                <stop offset="1" stop-color="#0E1B15"/>
              </linearGradient>
            </defs>
            <path d="M34 16L46 47H39.5L37.2 40.5H30.8L28.5 47H22L34 16Z" fill="#FFFFFF"/>
            <path d="M34 16L46 47H39.5L34 26V16Z" fill="#CBD5E1"/>
            <polygon points="32.5,35 35.5,35 34,29" fill="#16211B"/>
            <circle cx="34" cy="51" r="2.8" fill="#4ADE80"/>
          </svg>
        </div>`;
      } else if (name.includes('summit') || name.includes('timber')) {
        // Exact match to Summit Timberwolves logo in reference mockup (Geometric Mountain Delta 'Δ')
        return `<div class="vh-team-badge" style="width:${size}px; height:${size}px;" title="${this.escapeHTML(teamName)}">
          <svg viewBox="0 0 68 68" width="${size}" height="${size}" fill="none">
            <rect width="68" height="68" rx="20" fill="url(#summit-grad)" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <defs>
              <linearGradient id="summit-grad" x1="0" y1="0" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stop-color="#203B2E"/>
                <stop offset="1" stop-color="#0F1D16"/>
              </linearGradient>
            </defs>
            <path d="M34 18L50 48H18L34 18Z" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/>
            <polygon points="34,31 40,43 28,43" fill="#FFFFFF"/>
          </svg>
        </div>`;
      } else if (name.includes('mariner') || name.includes('coast')) {
        return `<div class="vh-team-badge" style="width:${size}px; height:${size}px;" title="${this.escapeHTML(teamName)}">
          <svg viewBox="0 0 68 68" width="${size}" height="${size}" fill="none">
            <rect width="68" height="68" rx="20" fill="url(#coast-grad)" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <defs>
              <linearGradient id="coast-grad" x1="0" y1="0" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stop-color="#143A48"/>
                <stop offset="1" stop-color="#0B1F27"/>
              </linearGradient>
            </defs>
            <path d="M34 16V46M34 46L24 36M34 46L44 36M22 26H46" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="34" cy="18" r="3.5" fill="#38BDF8"/>
          </svg>
        </div>`;
      } else if (name.includes('phoenix') || name.includes('valley')) {
        return `<div class="vh-team-badge" style="width:${size}px; height:${size}px;" title="${this.escapeHTML(teamName)}">
          <svg viewBox="0 0 68 68" width="${size}" height="${size}" fill="none">
            <rect width="68" height="68" rx="20" fill="url(#valley-grad)" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <defs>
              <linearGradient id="valley-grad" x1="0" y1="0" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stop-color="#4A2514"/>
                <stop offset="1" stop-color="#1E0E08"/>
              </linearGradient>
            </defs>
            <path d="M34 16C34 16 23 27 23 35C23 41 28 46 34 46C40 46 45 41 45 35C45 27 34 16 34 16Z" fill="#FFFFFF"/>
            <circle cx="34" cy="36" r="4.5" fill="#F97316"/>
          </svg>
        </div>`;
      } else if (name.includes('cougar') || name.includes('state')) {
        return `<div class="vh-team-badge" style="width:${size}px; height:${size}px;" title="${this.escapeHTML(teamName)}">
          <svg viewBox="0 0 68 68" width="${size}" height="${size}" fill="none">
            <rect width="68" height="68" rx="20" fill="url(#cougar-grad)" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <defs>
              <linearGradient id="cougar-grad" x1="0" y1="0" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stop-color="#1B2D4E"/>
                <stop offset="1" stop-color="#0E182A"/>
              </linearGradient>
            </defs>
            <text x="34" y="47" font-family="'Playfair Display', serif" font-weight="900" font-size="34" fill="#FFFFFF" text-anchor="middle">C</text>
          </svg>
        </div>`;
      } else {
        const words = String(teamName || 'Team').trim().split(/\s+/);
        const initials = words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : words[0].substring(0, 2).toUpperCase();
        return `<div class="vh-team-badge" style="width:${size}px; height:${size}px;" title="${this.escapeHTML(teamName)}">
          <svg viewBox="0 0 68 68" width="${size}" height="${size}" fill="none">
            <rect width="68" height="68" rx="20" fill="url(#gen-grad)" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <defs>
              <linearGradient id="gen-grad" x1="0" y1="0" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stop-color="#233E31"/>
                <stop offset="1" stop-color="#0E1B15"/>
              </linearGradient>
            </defs>
            <text x="34" y="44" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="22" fill="#FFFFFF" text-anchor="middle">${initials}</text>
          </svg>
        </div>`;
      }
    },

    /**
     * Formats match countdown or time remaining
     * @param {string} dateStr 
     * @param {string} timeStr 
     * @returns {string} e.g. "2d 06h:09m" or "11:13:23"
     */
    formatMatchCountdown: function(dateStr, timeStr) {
      if (!dateStr) return 'TBD';
      try {
        const timePart = timeStr ? (timeStr.length === 5 ? timeStr + ':00' : timeStr) : '19:00:00';
        const target = new Date(dateStr + 'T' + timePart).getTime();
        const diff = target - Date.now();
        
        if (diff <= 0) {
          return timeStr ? this.formatTime(timeStr) : 'Live';
        }
        
        const totalSec = Math.floor(diff / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const minutes = Math.floor((totalSec % 3600) / 60);
        const seconds = totalSec % 60;
        
        if (days > 0) {
          return `${days}d ${String(hours).padStart(2, '0')}h:${String(minutes).padStart(2, '0')}m`;
        }
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      } catch (e) {
        return timeStr ? this.formatTime(timeStr) : 'TBD';
      }
    },

    /**
     * Renders a match schedule card matching the uploaded design (1-to-1 clone of media_1795324920683_50ec4894.jpg)
     * @param {Object} game
     * @param {Object} [opts]
     * @returns {string} HTML markup
     */
    renderMatchCard: function(game, opts) {
      const showAction = !(opts && opts.showAction === false);
      const homeTeam = game.homeTeam || 'Apex Titans';
      const awayTeam = game.awayTeam || game.opponent || 'Opponent';
      const isCompleted = game.status === 'Completed';
      const isLive = game.status === 'Live';
      
      const categories = (window.VH.records && window.VH.records.categories) ? window.VH.records.categories.list() : [];
      const cat = categories.find(c => c.id === game.categoryId) || { name: game.categoryId || 'Intercollegiate' };

      const countdown = this.formatMatchCountdown(game.date, game.time);
      const timeFormatted = this.formatTime(game.time);
      const dateFormatted = this.formatDate(game.date, 'short');
      const venue = game.venue || 'Apex Fieldhouse Arena';
      const rawDiv = game.division || game.divisionId || cat.genderDivision || cat.gender || 'Varsity';
      const divDisplay = /women/i.test(rawDiv) && !/\bmen/i.test(rawDiv)
        ? "Women's Division"
        : (/\bmen/i.test(rawDiv) && !/women/i.test(rawDiv)
          ? "Men's Division"
          : (rawDiv.toLowerCase().includes('division') ? rawDiv : rawDiv + ' Division'));

      return `
        <div class="vh-match-schedule-card">
          <!-- Background Stadium Night Photo Overlay -->
          <div class="vh-match-card-bg-wrap">
            <img src="assets/stadium-night.jpg" alt="Stadium Atmosphere" class="vh-match-card-stadium">
            <div class="vh-match-card-vignette"></div>
          </div>

          <!-- Top Category Header Row -->
          <div class="relative z-10 flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div class="flex items-center gap-2.5 flex-wrap">
              <span class="vh-accent-bar" style="margin-right: 0;"></span>
              <span class="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-white font-sans">
                ${this.escapeHTML(cat.name)} • ${this.escapeHTML(divDisplay.toUpperCase())}
              </span>
              <span class="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-white/15 border border-white/25 text-[#C1FBD4]" style="border-radius:9999px;">
                ${this.escapeHTML(divDisplay)}
              </span>
            </div>
            <a href="#standings" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white/80 hover:text-white flex items-center justify-center transition-all" title="View Standings" aria-label="View Standings">
              ${this.chevronSvg('right')}
            </a>
          </div>

          <!-- Middle 3-Column Match Battle Row -->
          <div class="vh-match-battle">
            <!-- Home Team -->
            <div class="vh-match-team-col">
              ${this.getTeamBadge(homeTeam, 68)}
              <div class="font-extrabold text-sm sm:text-base text-white leading-tight mt-2.5" title="${this.escapeHTML(homeTeam)}">
                ${this.escapeHTML(homeTeam)}
              </div>
              <span class="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-white/50 mt-0.5">HOME</span>
            </div>

            <!-- Divider Left -->
            <div class="vh-match-divider hidden sm:block"></div>

            <!-- Center Countdown / Score Display -->
            <div class="vh-match-center-col">
              <span class="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-white/60">
                ${isCompleted ? 'FINAL SCORE' : (isLive ? 'LIVE IN PLAY' : 'MATCH STARTS IN')}
              </span>

              ${isCompleted ? `
                <div class="font-serif font-extrabold text-3xl sm:text-4xl text-white tracking-wider my-1">
                  ${game.homeScore} : ${game.awayScore}
                </div>
              ` : isLive ? `
                <div class="font-sans font-extrabold text-3xl sm:text-4xl text-[#F43F5E] tracking-wider my-1 animate-pulse">
                  ${game.homeScore} : ${game.awayScore}
                </div>
              ` : `
                <div class="font-sans font-extrabold text-2xl sm:text-4xl text-white tracking-tight my-1">
                  ${countdown}
                </div>
              `}

              <!-- Timing Pill Badge -->
              <div class="vh-match-time-pill">
                <span class="flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                  <span>${timeFormatted}</span>
                </span>
                <span class="opacity-30">|</span>
                <span class="flex items-center gap-1.5 uppercase">
                  <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  <span>${dateFormatted}</span>
                </span>
              </div>
            </div>

            <!-- Divider Right -->
            <div class="vh-match-divider hidden sm:block"></div>

            <!-- Away Team -->
            <div class="vh-match-team-col">
              ${this.getTeamBadge(awayTeam, 68)}
              <div class="font-extrabold text-sm sm:text-base text-white leading-tight mt-2.5" title="${this.escapeHTML(awayTeam)}">
                ${this.escapeHTML(awayTeam)}
              </div>
              <span class="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-white/50 mt-0.5">AWAY</span>
            </div>
          </div>

          <!-- Bottom Pill Strip -->
          <div class="vh-match-footer-strip">
            <div class="flex items-center gap-2.5 text-xs sm:text-sm text-white/90 font-medium truncate">
              <span class="w-6 h-6 rounded-full bg-[#4A7A5D]/20 border border-[#4A7A5D] text-[#C1FBD4] flex items-center justify-center flex-shrink-0" aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              </span>
              <span class="truncate">${this.escapeHTML(venue)} • ${dateFormatted}</span>
            </div>
            ${showAction ? `
              <a href="#schedules" class="vh-match-card-cta" title="Match Information" aria-label="Match Information">
                ${this.chevronSvg('right')}
              </a>
            ` : ''}
          </div>
        </div>
      `;
    }
  };

  // =========================================================================
  // TOAST NOTIFICATION SYSTEM (window.VH.toast)
  // Matching design context: Dark #0E1712, 4px left bar, icon, title, text, close
  // =========================================================================
  window.VH.toast = {
    /**
     * Spawns a floating toast banner
     * @param {Object|string} options
     * @param {string} [type='info'] - 'success' | 'error' | 'warning' | 'info'
     * @param {number} [duration=4000]
     */
    show: function(options, type, duration) {
      if (typeof document === 'undefined') return { dismiss: function() {} };
      let title = '';
      let message = '';
      let dur = typeof duration === 'number' ? duration : 4000;
      let toastType = type || 'info';

      if (typeof options === 'string') {
        message = options;
        title = toastType === 'success' ? 'Success!' :
                toastType === 'error' ? 'Error!' :
                toastType === 'warning' ? 'Warning!' : 'Heads up!';
      } else if (options && typeof options === 'object') {
        title = options.title || (toastType === 'success' ? 'Success!' :
                toastType === 'error' ? 'Error!' :
                toastType === 'warning' ? 'Warning!' : 'Heads up!');
        message = options.message || '';
        toastType = options.type || toastType;
        if (typeof options.duration === 'number') dur = options.duration;
      }

      let container = document.getElementById('vh-toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'vh-toast-container';
        container.className = 'vh-toast-container';
        if (document.body && typeof document.body.appendChild === 'function') {
          document.body.appendChild(container);
        }
      }

      const toast = document.createElement('div');
      toast.className = 'vh-toast vh-toast-' + toastType;
      if (typeof toast.setAttribute === 'function') {
        toast.setAttribute('role', 'alert');
      }

      let iconHtml = 'i';
      if (toastType === 'success') {
        iconHtml = '✓';
      } else if (toastType === 'error' || toastType === 'warning') {
        iconHtml = '!';
      }

      toast.innerHTML = `
        <div class="vh-toast-bar"></div>
        <div class="vh-toast-icon">${iconHtml}</div>
        <div class="vh-toast-content">
          <div class="vh-toast-title">${window.VH.utils.escapeHTML(title)}</div>
          <div class="vh-toast-message">${window.VH.utils.escapeHTML(message)}</div>
        </div>
        <button type="button" class="vh-toast-close" aria-label="Dismiss">✕</button>
      `;

      function dismiss() {
        if (!toast || !toast.parentNode) return;
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(24px) scale(0.96)';
        setTimeout(() => {
          if (toast && typeof toast.remove === 'function') {
            toast.remove();
          } else if (toast && toast.parentNode) {
            toast.parentNode.removeChild(toast);
          }
        }, 220);
      }

      if (typeof toast.querySelector === 'function') {
        const closeBtn = toast.querySelector('.vh-toast-close');
        if (closeBtn && typeof closeBtn.addEventListener === 'function') {
          closeBtn.addEventListener('click', dismiss);
        }
      }

      let timeoutId = (typeof setTimeout === 'function') ? setTimeout(dismiss, dur) : null;

      if (typeof toast.addEventListener === 'function') {
        toast.addEventListener('mouseenter', () => {
          if (typeof clearTimeout === 'function' && timeoutId) clearTimeout(timeoutId);
        });
        toast.addEventListener('mouseleave', () => {
          if (typeof setTimeout === 'function') {
            timeoutId = setTimeout(dismiss, 2000);
          }
        });
      }

      if (container && typeof container.appendChild === 'function') {
        container.appendChild(toast);
      }
      return { dismiss: dismiss };
    },

    success: function(titleOrMsg, message, duration) {
      if (arguments.length === 1) return this.show({ title: 'Success!', message: titleOrMsg }, 'success', duration);
      return this.show({ title: titleOrMsg, message: message }, 'success', duration);
    },

    error: function(titleOrMsg, message, duration) {
      if (arguments.length === 1) return this.show({ title: 'Error!', message: titleOrMsg }, 'error', duration);
      return this.show({ title: titleOrMsg, message: message }, 'error', duration);
    },

    warning: function(titleOrMsg, message, duration) {
      if (arguments.length === 1) return this.show({ title: 'Warning!', message: titleOrMsg }, 'warning', duration);
      return this.show({ title: titleOrMsg, message: message }, 'warning', duration);
    },

    info: function(titleOrMsg, message, duration) {
      if (arguments.length === 1) return this.show({ title: 'Heads up!', message: titleOrMsg }, 'info', duration);
      return this.show({ title: titleOrMsg, message: message }, 'info', duration);
    }
  };

  // =========================================================================
  // UNIVERSAL EXCEPTION & DIALOG SYSTEM (window.VH.dialog)
  // Athletic Corner Diagonal Stripes, Forest Background #0E1712, Solid Green Buttons
  // =========================================================================
  function getStripesSvg(position) {
    if (position === 'tl') {
      return `
        <svg class="vh-modal-stripes vh-modal-stripes-tl" width="96" height="96" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M-10 38L38 -10H52L-10 52Z" fill="#52C872" fill-opacity="0.32"/>
          <path d="M-5 60L60 -5H74L-5 74Z" fill="#52C872" fill-opacity="0.2"/>
          <path d="M0 82L82 0H96L0 96Z" fill="#52C872" fill-opacity="0.1"/>
        </svg>
      `;
    }
    return `
      <svg class="vh-modal-stripes vh-modal-stripes-br" width="96" height="96" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 96L96 14V0L0 96H14Z" fill="#52C872" fill-opacity="0.1"/>
        <path d="M36 96L96 36V22L22 96H36Z" fill="#52C872" fill-opacity="0.2"/>
        <path d="M58 96L96 58V44L44 96H58Z" fill="#52C872" fill-opacity="0.32"/>
      </svg>
    `;
  }

  window.VH.dialog = {
    /**
     * Closes all active dialog modals
     */
    closeAll: function() {
      if (typeof document === 'undefined') return;
      const backdrops = document.querySelectorAll('.vh-dialog-backdrop');
      if (backdrops && backdrops.length) {
        backdrops.forEach(b => {
          if (typeof b.remove === 'function') b.remove();
          else if (b.parentNode) b.parentNode.removeChild(b);
        });
      }
    },

    /**
     * 1. Exception Modal ("Something went wrong!")
     */
    error: function(options) {
      if (typeof document === 'undefined') return Promise.resolve('error');
      const opts = typeof options === 'string' ? { message: options } : (options || {});
      const title = opts.title || 'Something went wrong!';
      const message = opts.message || "We couldn't complete your request. Please try again later.";
      const retryText = opts.retryText || 'Try Again';
      const backText = opts.backText || 'Go Back';

      this.closeAll();

      return new Promise((resolve) => {
        const backdrop = document.createElement('div');
        backdrop.id = 'vh-dialog-error';
        backdrop.className = 'vh-dialog-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');

        backdrop.innerHTML = `
          <div class="vh-dialog-card">
            ${getStripesSvg('tl')}
            ${getStripesSvg('br')}
            <button type="button" class="vh-dialog-close" id="vh-dialog-close-btn" aria-label="Close">✕</button>

            <!-- Center APEX (A) Insignia -->
            <div class="vh-dialog-icon vh-dialog-icon-error">
              <span class="vh-dialog-apex-letter">A</span>
            </div>

            <div class="vh-dialog-title">${window.VH.utils.escapeHTML(title)}</div>
            <div class="vh-dialog-message">${window.VH.utils.escapeHTML(message)}</div>

            <div class="vh-dialog-actions">
              <button type="button" class="vh-dialog-btn-primary" id="vh-dialog-btn-retry">
                ${window.VH.utils.escapeHTML(retryText)}
              </button>
              <button type="button" class="vh-dialog-btn-outline" id="vh-dialog-btn-back">
                ${window.VH.utils.escapeHTML(backText)}
              </button>
            </div>
          </div>
        `;

        function close(action) {
          if (backdrop && typeof backdrop.remove === 'function') backdrop.remove();
          else if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
          if (action === 'retry' && typeof opts.onRetry === 'function') opts.onRetry();
          if (action === 'back' && typeof opts.onBack === 'function') opts.onBack();
          resolve(action);
        }

        document.body.appendChild(backdrop);

        const btnRetry = backdrop.querySelector('#vh-dialog-btn-retry');
        const btnBack = backdrop.querySelector('#vh-dialog-btn-back');
        const btnClose = backdrop.querySelector('#vh-dialog-close-btn');

        if (btnRetry && btnRetry.addEventListener) btnRetry.addEventListener('click', () => close('retry'));
        if (btnBack && btnBack.addEventListener) btnBack.addEventListener('click', () => close('back'));
        if (btnClose && btnClose.addEventListener) btnClose.addEventListener('click', () => close('back'));
      });
    },

    /**
     * 2. Confirmation Modal ("Are you sure?")
     */
    confirm: function(options) {
      if (typeof document === 'undefined') return Promise.resolve(false);
      const opts = typeof options === 'string' ? { message: options } : (options || {});
      const title = opts.title || 'Are you sure?';
      const message = opts.message || "This action can't be undone.";
      const cancelText = opts.cancelText || 'Cancel';
      const confirmText = opts.confirmText || 'Confirm';

      this.closeAll();

      return new Promise((resolve) => {
        const backdrop = document.createElement('div');
        backdrop.id = 'vh-dialog-confirm';
        backdrop.className = 'vh-dialog-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');

        backdrop.innerHTML = `
          <div class="vh-dialog-card">
            ${getStripesSvg('tl')}
            ${getStripesSvg('br')}
            <button type="button" class="vh-dialog-close" id="vh-dialog-close-btn" aria-label="Close">✕</button>

            <!-- Center Question Mark Icon -->
            <div class="vh-dialog-icon vh-dialog-icon-confirm">
              <span>?</span>
            </div>

            <div class="vh-dialog-title">${window.VH.utils.escapeHTML(title)}</div>
            <div class="vh-dialog-message">${window.VH.utils.escapeHTML(message)}</div>

            <div class="vh-dialog-actions">
              <button type="button" class="vh-dialog-btn-outline" id="vh-dialog-btn-cancel">
                ${window.VH.utils.escapeHTML(cancelText)}
              </button>
              <button type="button" class="vh-dialog-btn-primary" id="vh-dialog-btn-confirm">
                ${window.VH.utils.escapeHTML(confirmText)}
              </button>
            </div>
          </div>
        `;

        function close(confirmed) {
          if (backdrop && typeof backdrop.remove === 'function') backdrop.remove();
          else if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
          if (confirmed && typeof opts.onConfirm === 'function') opts.onConfirm();
          if (!confirmed && typeof opts.onCancel === 'function') opts.onCancel();
          resolve(confirmed);
        }

        document.body.appendChild(backdrop);

        const btnConfirm = backdrop.querySelector('#vh-dialog-btn-confirm');
        const btnCancel = backdrop.querySelector('#vh-dialog-btn-cancel');
        const btnClose = backdrop.querySelector('#vh-dialog-close-btn');

        if (btnConfirm && btnConfirm.addEventListener) btnConfirm.addEventListener('click', () => close(true));
        if (btnCancel && btnCancel.addEventListener) btnCancel.addEventListener('click', () => close(false));
        if (btnClose && btnClose.addEventListener) btnClose.addEventListener('click', () => close(false));
      });
    },

    /**
     * 3. Network Exception Modal ("No Internet Connection")
     */
    offline: function(options) {
      if (typeof document === 'undefined') return;
      const opts = options || {};
      const title = opts.title || 'No Internet Connection';
      const message = opts.message || 'Check your connection and try again.';
      const retryText = opts.retryText || 'Retry';

      const existing = document.getElementById('vh-dialog-offline');
      if (existing) {
        if (typeof existing.remove === 'function') existing.remove();
        else if (existing.parentNode) existing.parentNode.removeChild(existing);
      }

      const backdrop = document.createElement('div');
      backdrop.id = 'vh-dialog-offline';
      backdrop.className = 'vh-dialog-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      backdrop.innerHTML = `
        <div class="vh-dialog-card">
          ${getStripesSvg('tl')}
          ${getStripesSvg('br')}
          <button type="button" class="vh-dialog-close" id="vh-dialog-close-btn" aria-label="Close">✕</button>

          <!-- Center Wi-Fi with Disconnect Badge -->
          <div class="vh-dialog-icon vh-dialog-icon-offline">
            <div class="relative flex items-center justify-center w-full h-full">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12.55a11 11 0 0 1 14.08 0"/>
                <path d="M1.42 9a16 16 0 0 1 21.16 0"/>
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
                <line x1="12" y1="20" x2="12.01" y2="20"/>
              </svg>
              <div class="vh-offline-red-badge">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="vh-dialog-title">${window.VH.utils.escapeHTML(title)}</div>
          <div class="vh-dialog-message">${window.VH.utils.escapeHTML(message)}</div>

          <div class="vh-dialog-actions">
            <button type="button" class="vh-dialog-btn-primary w-full" id="vh-dialog-btn-retry">
              ${window.VH.utils.escapeHTML(retryText)}
            </button>
          </div>
        </div>
      `;

      function close() {
        if (backdrop && typeof backdrop.remove === 'function') backdrop.remove();
        else if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      }

      document.body.appendChild(backdrop);

      const btnRetry = backdrop.querySelector('#vh-dialog-btn-retry');
      const btnClose = backdrop.querySelector('#vh-dialog-close-btn');

      if (btnRetry && btnRetry.addEventListener) {
        btnRetry.addEventListener('click', function() {
          if (typeof opts.onRetry === 'function') {
            opts.onRetry();
          } else if (typeof navigator !== 'undefined' && navigator.onLine) {
            close();
            window.VH.toast.success('Back Online!', 'Your network connection has been verified.');
          } else {
            window.VH.toast.error('Still Offline', 'Please verify your internet connection.');
          }
        });
      }
      if (btnClose && btnClose.addEventListener) {
        btnClose.addEventListener('click', close);
      }

      return { close: close };
    },

    /**
     * 4. Loading Spinner Modal ("Loading... Please wait a moment.")
     */
    loading: function(options) {
      if (typeof document === 'undefined') return { close: function() {}, update: function() {} };
      const opts = typeof options === 'string' ? { title: options } : (options || {});
      const title = opts.title || 'Loading...';
      const message = opts.message || 'Please wait a moment.';

      this.closeAll();

      const backdrop = document.createElement('div');
      backdrop.id = 'vh-dialog-loading';
      backdrop.className = 'vh-dialog-backdrop';

      backdrop.innerHTML = `
        <div class="vh-dialog-card">
          ${getStripesSvg('tl')}
          ${getStripesSvg('br')}
          
          <div class="vh-dialog-spinner"></div>
          <div class="vh-dialog-title" id="vh-dialog-loading-title">${window.VH.utils.escapeHTML(title)}</div>
          <div class="vh-dialog-message mb-0" id="vh-dialog-loading-msg">${window.VH.utils.escapeHTML(message)}</div>
        </div>
      `;

      document.body.appendChild(backdrop);

      return {
        close: function() {
          if (backdrop && typeof backdrop.remove === 'function') backdrop.remove();
          else if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
        },
        update: function(newTitle, newMsg) {
          const t = backdrop.querySelector('#vh-dialog-loading-title');
          const m = backdrop.querySelector('#vh-dialog-loading-msg');
          if (t && newTitle) t.textContent = newTitle;
          if (m && newMsg) m.textContent = newMsg;
        }
      };
    },

    /**
     * 5. Inline/Floating Loading Progress Capsule ("(A) Loading game data...")
     */
    progress: function(options) {
      if (typeof document === 'undefined') return { close: function() {}, setProgress: function() {} };
      const opts = typeof options === 'string' ? { title: options } : (options || {});
      let title = opts.title || 'Loading game data...';
      let pct = typeof opts.percent === 'number' ? Math.min(100, Math.max(0, opts.percent)) : 35;

      const capsuleWrap = document.createElement('div');
      capsuleWrap.id = 'vh-dialog-progress-capsule';
      capsuleWrap.className = 'fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50';

      capsuleWrap.innerHTML = `
        <div class="vh-progress-capsule">
          <div class="vh-progress-avatar">A</div>
          <div class="vh-progress-body">
            <div class="vh-progress-label" id="vh-progress-label">${window.VH.utils.escapeHTML(title)}</div>
            <div class="vh-progress-track">
              <div class="vh-progress-fill" id="vh-progress-fill" style="width: ${pct}%;"></div>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(capsuleWrap);

      return {
        close: function() {
          if (capsuleWrap && typeof capsuleWrap.remove === 'function') capsuleWrap.remove();
          else if (capsuleWrap && capsuleWrap.parentNode) capsuleWrap.parentNode.removeChild(capsuleWrap);
        },
        setProgress: function(newPct, newTitle) {
          pct = Math.min(100, Math.max(0, newPct));
          const fill = capsuleWrap.querySelector('#vh-progress-fill');
          const lbl = capsuleWrap.querySelector('#vh-progress-label');
          if (fill) fill.style.width = pct + '%';
          if (lbl && newTitle) lbl.textContent = newTitle;
        }
      };
    }
  };

  // =========================================================================
  // GLOBAL EXCEPTION & NETWORK EVENT LISTENERS
  // Covers all activities across Viewer, Admin, and Athlete portals
  // =========================================================================
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    // Unhandled JS Errors
    window.addEventListener('error', function(event) {
      if (!event) return;
      const msg = event.message || (event.error && event.error.message);
      // Suppress benign cross-origin or test mocks
      if (!msg || msg.includes('ResizeObserver') || msg.includes('Script error')) return;

      console.error('[VarsityHub Exception]', event.error || msg);
      if (window.VH && window.VH.dialog && typeof window.VH.dialog.error === 'function') {
        window.VH.dialog.error({
          title: 'Something went wrong!',
          message: msg || "We couldn't complete your request. Please try again later.",
          onRetry: function() {
            if (typeof window.location.reload === 'function') window.location.reload();
          }
        });
      }
    });

    // Unhandled Promise Rejections
    window.addEventListener('unhandledrejection', function(event) {
      if (!event) return;
      const reasonMsg = event.reason && (event.reason.message || String(event.reason));
      console.error('[VarsityHub Unhandled Rejection]', event.reason);
      if (window.VH && window.VH.dialog && typeof window.VH.dialog.error === 'function') {
        window.VH.dialog.error({
          title: 'Something went wrong!',
          message: reasonMsg || "We couldn't complete your request. Please try again later.",
          onRetry: function() {
            if (typeof window.location.reload === 'function') window.location.reload();
          }
        });
      }
    });

    // Network Disconnect (Offline)
    window.addEventListener('offline', function() {
      if (window.VH && window.VH.dialog && typeof window.VH.dialog.offline === 'function') {
        window.VH.dialog.offline();
      }
    });

    // Network Restored (Online)
    window.addEventListener('online', function() {
      const offlineModal = document.getElementById('vh-dialog-offline');
      if (offlineModal) {
        if (typeof offlineModal.remove === 'function') offlineModal.remove();
        else if (offlineModal.parentNode) offlineModal.parentNode.removeChild(offlineModal);
      }
      if (window.VH && window.VH.toast && typeof window.VH.toast.success === 'function') {
        window.VH.toast.success('Back Online!', 'Your network connection has been restored.');
      }
    });
  }
  
})(window);
