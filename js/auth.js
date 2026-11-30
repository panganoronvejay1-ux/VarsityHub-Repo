/**
 * VarsityHub - Authentication & Session Service (auth.js)
 * Stateless auth relying strictly on sessionStorage under 'vh.v1.auth_session'
 * Architecture: Attached to window.VH.auth
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const SESSION_KEY = window.VH.CONFIG ? (window.VH.CONFIG.STORAGE_KEYS.AUTH || 'vh.v1.auth_session') : 'vh.v1.auth_session';

  // Legacy demo administrator fallback (shared coach login retired in favor of VH.rbac personal accounts)
  const DEMO_ACCOUNTS = [
    {
      id: 'usr_admin_01',
      username: 'admin',
      passwordHash: 'apex2026',
      fullName: 'Dean Arthur Vance',
      email: 'a.vance@apex.edu',
      role: 'admin',
      department: 'Office of the Dean of Athletics',
      permissions: ['all']
    }
  ];

  window.VH.auth = {
    /**
     * Authenticates a user with username/email and password
     * @param {string} username 
     * @param {string} password 
     * @returns {Object} { success: boolean, error?: string, user?: Object }
     */
    login: function(username, password) {
      let match = null;
      if (window.VH.rbac && typeof window.VH.rbac.authenticate === 'function') {
        const res = window.VH.rbac.authenticate(username, password);
        if (!res.success) return res;
        match = {
          userId: res.user.id,
          coachRecordId: res.user.coachRecordId || null,
          username: res.user.username,
          fullName: res.user.name,
          email: res.user.email,
          role: res.user.role,
          coachRank: res.user.coachRank || null,
          department: res.user.role === 'admin' ? 'Office of the Dean of Athletics' : 'Varsity Coaching Staff',
          permissions: res.user.role === 'admin' ? ['all'] : ['coach']
        };
      } else {
        const u = String(username || '').trim().toLowerCase();
        const p = String(password || '').trim();
        if (!u || !p) {
          return { success: false, error: 'Please enter both your institutional username and password.' };
        }
        const found = DEMO_ACCOUNTS.find(function(acc) {
          return (acc.username.toLowerCase() === u || acc.email.toLowerCase() === u) && acc.passwordHash === p;
        });
        if (!found) {
          return { success: false, error: 'Invalid credentials. Please verify your staff username and password.' };
        }
        match = {
          userId: found.id,
          username: found.username,
          fullName: found.fullName,
          email: found.email,
          role: found.role,
          department: found.department,
          permissions: found.permissions
        };
      }

      // Create session object
      const session = {
        token: 'vh_tok_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
        userId: match.userId,
        coachRecordId: match.coachRecordId || null,
        username: match.username,
        fullName: match.fullName,
        email: match.email,
        role: match.role,
        coachRank: match.coachRank || null,
        department: match.department,
        permissions: match.permissions,
        loginTime: new Date().toISOString()
      };

      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } catch (err) {
        console.warn('[VH.auth] sessionStorage blocked. In-memory session activated.', err);
        window._vh_auth_mem_session = session;
      }

      return {
        success: true,
        user: session
      };
    },

    /**
     * Terminate active session
     * @param {string} [redirectUrl] 
     */
    logout: function(redirectUrl) {
      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {
        // ignore
      }
      delete window._vh_auth_mem_session;

      if (!window.location) return;

      if (redirectUrl) {
        window.location.href = redirectUrl;
      } else {
        // Compute relative path to login
        const path = (window.location && window.location.pathname) ? window.location.pathname : '';
        const inPages = path.indexOf('/pages/') !== -1 || path.indexOf('\\pages\\') !== -1;
        window.location.href = inPages ? 'admin-login.html' : 'pages/admin-login.html';
      }
    },

    /**
     * Retrieves currently active session
     * @returns {Object|null}
     */
    getSession: function() {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          return JSON.parse(raw);
        }
      } catch (err) {
        if (window._vh_auth_mem_session) {
          return window._vh_auth_mem_session;
        }
      }
      return null;
    },

    /**
     * Checks if current user is logged in
     * @returns {boolean}
     */
    isAuthenticated: function() {
      return this.getSession() !== null;
    },

    /**
     * Guard function: enforces authentication or redirects
     * @param {string} [loginUrl] 
     * @returns {boolean}
     */
    requireAuth: function(loginUrl) {
      if (!this.isAuthenticated()) {
        if (!window.location) return false;
        const path = (window.location && window.location.pathname) ? window.location.pathname : '';
        const inPages = path.indexOf('/pages/') !== -1 || path.indexOf('\\pages\\') !== -1;
        const target = loginUrl || (inPages ? 'admin-login.html' : 'pages/admin-login.html');
        window.location.href = target;
        return false;
      }
      return true;
    },

    /**
     * Returns active user object or null
     * @returns {Object|null}
     */
    getUser: function() {
      const sess = this.getSession();
      return sess ? Object.assign({}, sess) : null;
    }
  };

})(window);
