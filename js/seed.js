/**
 * VarsityHub - System Initializer (seed.js)
 * Initializes clean institutional sports categories and empty collections ready for live demo/CSV import.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const CLEAN_DEMO_KEY = 'vh.v1.clean_demo_v2';

  const LEGACY_KEYS_TO_CLEAR = [
    'vh.v1.athletes',
    'vh.v1.coaches',
    'vh.v1.games',
    'vh.v1.news',
    'vh.v1.standings',
    'vh.v1.featured_players',
    'vh.v1.teams',
    'vh.v1.users',
    'vh.v1.coach_assignments',
    'vh.v1.coach_invites',
    'vh.v1.audit_log',
    'vh.v1.auth_lockouts',
    'vh.v1.rbac_legacy_migrated',
    'vh.v1.schedules',
    'vh.v1.schedule_deliveries',
    'vh.v1.athlete_availability',
    'vh.v1.availability_history',
    'vh.v1.coach_messages',
    'vh.v1.announcements',
    'vh.v1.announcement_receipts',
    'vh.v1.coach_reports',
    'vh.v1.clearance_requests'
  ];

  window.VH.seed = {
    /**
     * Initializes clean system collections in localStorage without pre-populated mock records.
     * Performs a one-time cleanup of legacy mock seeds if clean_demo_v2 has not been applied yet.
     * @param {boolean} forceReset
     */
    init: function(forceReset) {
      const storage = window.VH.storage;
      const cfg = window.VH.CONFIG;
      if (!storage || !cfg) return false;

      const isCleanInitialized = Boolean(storage.get(CLEAN_DEMO_KEY, false));
      const isSeeded = Boolean(storage.get(cfg.STORAGE_KEYS.SEEDED, false));

      if (isSeeded && isCleanInitialized && !forceReset) {
        return false;
      }

      // Clear any leftover legacy mock dataset once (or on explicit reset)
      if (!isCleanInitialized || forceReset) {
        LEGACY_KEYS_TO_CLEAR.forEach(function(k) {
          try {
            if (typeof window.localStorage !== 'undefined') {
              window.localStorage.removeItem(k);
            }
          } catch (e) {}
        });
      }

      // Initialize base institutional sport categories (zero mock athletes/coaches/games/news/featured)
      const categories = (cfg.DEFAULT_CATEGORIES || []).map(function(c) { return Object.assign({}, c); });
      storage.set(cfg.STORAGE_KEYS.CATEGORIES, categories);
      storage.set(cfg.STORAGE_KEYS.COACHES, []);
      storage.set(cfg.STORAGE_KEYS.ATHLETES, []);
      storage.set(cfg.STORAGE_KEYS.GAMES, []);
      storage.set(cfg.STORAGE_KEYS.NEWS, []);
      storage.set(cfg.STORAGE_KEYS.STANDINGS, {});
      storage.set(cfg.STORAGE_KEYS.FEATURED_PLAYERS || 'vh.v1.featured_players', []);
      storage.set('vh.v1.teams', []);

      if (window.VH.rbac && typeof window.VH.rbac.ensureSeededUsers === 'function') {
        window.VH.rbac.ensureSeededUsers();
      }

      storage.set(cfg.STORAGE_KEYS.SEEDED, true);
      storage.set(CLEAN_DEMO_KEY, true);
      console.log('[VarsityHub] Initialized clean system schema (zero mock records).');
      return true;
    },

    /**
     * Explicitly clears all operational records back to a clean empty demo slate.
     */
    resetToCleanState: function() {
      return this.init(true);
    }
  };

})(window);
