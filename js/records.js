/**
 * VarsityHub - Repository Layer (records.js)
 * Clean CRUD abstractions over localStorage following strict 'vh.v1.<entity>' schema
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const KEYS = window.VH.CONFIG ? window.VH.CONFIG.STORAGE_KEYS : {
    SITE: 'vh.v1.site',
    CATEGORIES: 'vh.v1.categories',
    ATHLETES: 'vh.v1.athletes',
    COACHES: 'vh.v1.coaches',
    GAMES: 'vh.v1.games',
    STANDINGS: 'vh.v1.standings',
    TEAMS: 'vh.v1.teams',
    NEWS: 'vh.v1.news',
    SETTINGS: 'vh.v1.settings'
  };

  /**
   * Helper factory to build a standard collection repository
   */
  function createCollectionRepo(storageKey, idPrefix) {
    return {
      list: function(filterFn) {
        let items = window.VH.storage.get(storageKey, []);
        if (storageKey === (KEYS.CATEGORIES || 'vh.v1.categories')) {
          let modified = false;
          const defaultCats = (window.VH.CONFIG && window.VH.CONFIG.DEFAULT_CATEGORIES) || [];
          items = items.map(cat => {
            const def = defaultCats.find(d => d.id === cat.id);
            if ((!cat.image || !cat.gradient) && def) {
              modified = true;
              return Object.assign({}, cat, {
                image: cat.image || def.image,
                gradient: cat.gradient || def.gradient
              });
            }
            return cat;
          });
          if (defaultCats.some(d => d.id === 'cat_football') && !items.some(c => c.id === 'cat_football')) {
            const fb = defaultCats.find(d => d.id === 'cat_football');
            if (fb) {
              items.push(fb);
              modified = true;
            }
          }
          if (modified) {
            window.VH.storage.set(storageKey, items);
          }
        }
        if (storageKey === (KEYS.ATHLETES || 'vh.v1.athletes')) {
          let modifiedAth = false;
          items = items.map(ath => {
            let next = ath;
            if (!next.division && next.gender) {
              const gLow = String(next.gender).toLowerCase();
              const inferredDiv = gLow === 'female' ? "Women's" : (gLow === 'male' ? "Men's" : '');
              if (inferredDiv) {
                modifiedAth = true;
                next = Object.assign({}, next, { division: inferredDiv });
              }
            }
            return next;
          });
          if (modifiedAth) {
            window.VH.storage.set(storageKey, items);
          }
        }
        if (typeof filterFn === 'function') {
          return items.filter(filterFn);
        }
        return items;
      },

      get: function(id) {
        if (!id) return null;
        const items = this.list();
        return items.find(function(item) {
          return String(item.id) === String(id);
        }) || null;
      },

      create: function(data) {
        if (!data || typeof data !== 'object') return null;
        const items = this.list();
        const newItem = Object.assign({}, data);

        if (!newItem.id) {
          newItem.id = window.VH.utils.generateId(idPrefix || 'rec');
        }
        newItem.createdAt = new Date().toISOString();
        newItem.updatedAt = newItem.createdAt;

        items.push(newItem);
        window.VH.storage.set(storageKey, items);
        return newItem;
      },

      update: function(id, data) {
        if (!id || !data) return null;
        const items = this.list();
        const index = items.findIndex(function(item) {
          return String(item.id) === String(id);
        });

        if (index === -1) return null;

        const updated = Object.assign({}, items[index], data, {
          updatedAt: new Date().toISOString()
        });

        items[index] = updated;
        window.VH.storage.set(storageKey, items);
        return updated;
      },

      remove: function(id) {
        if (!id) return false;
        const items = this.list();
        const initialLen = items.length;
        const filtered = items.filter(function(item) {
          return String(item.id) !== String(id);
        });

        if (filtered.length !== initialLen) {
          window.VH.storage.set(storageKey, filtered);
          return true;
        }
        return false;
      },

      delete: function(id) {
        return this.remove(id);
      }
    };
  }

  window.VH.records = {
    // 1. Athletes Repository
    athletes: Object.assign(createCollectionRepo(KEYS.ATHLETES, 'ath'), {
      getByCategory: function(categoryId) {
        return this.list(function(a) {
          return a.categoryId === categoryId;
        });
      },
      getByJersey: function(categoryId, jerseyNo) {
        return this.list(function(a) {
          return a.categoryId === categoryId && String(a.jerseyNo) === String(jerseyNo);
        })[0] || null;
      }
    }),

    // 2. Categories Repository
    categories: Object.assign(createCollectionRepo(KEYS.CATEGORIES, 'cat'), {
      getByCode: function(code) {
        if (!code) return null;
        return this.list().find(function(c) {
          return String(c.code).toUpperCase() === String(code).toUpperCase();
        }) || null;
      }
    }),

    // 3. Coaches Repository
    coaches: Object.assign(createCollectionRepo(KEYS.COACHES, 'coach'), {
      getByCategory: function(categoryId) {
        return this.list(function(c) {
          return c.categoryId === categoryId;
        });
      }
    }),

    // 4. Games & Schedules Repository
    games: Object.assign(createCollectionRepo(KEYS.GAMES, 'game'), {
      getUpcoming: function(limit) {
        const upcoming = this.list(function(g) {
          return g.status === 'Scheduled' || g.status === 'Live';
        });
        upcoming.sort(function(a, b) {
          return new Date(a.date) - new Date(b.date);
        });
        return limit ? upcoming.slice(0, limit) : upcoming;
      },
      getPast: function(limit) {
        const past = this.list(function(g) {
          return g.status === 'Completed';
        });
        past.sort(function(a, b) {
          return new Date(b.date) - new Date(a.date);
        });
        return limit ? past.slice(0, limit) : past;
      }
    }),

    // 5. Standings Repository (Stores manual overrides & calculated snapshots)
    standings: {
      get: function(categoryId) {
        const allStandings = window.VH.storage.get(KEYS.STANDINGS, {});
        return allStandings[categoryId] || null;
      },
      save: function(categoryId, standingsData) {
        if (!categoryId) return false;
        const allStandings = window.VH.storage.get(KEYS.STANDINGS, {});
        allStandings[categoryId] = standingsData;
        return window.VH.storage.set(KEYS.STANDINGS, allStandings);
      },
      saveOverride: function(categoryId, teamName, overrideData) {
        if (!categoryId || !teamName) return false;
        const allStandings = window.VH.storage.get(KEYS.STANDINGS, {});
        if (!allStandings[categoryId]) allStandings[categoryId] = { overrides: {} };
        if (!allStandings[categoryId].overrides) allStandings[categoryId].overrides = {};

        allStandings[categoryId].overrides[teamName] = overrideData;
        return window.VH.storage.set(KEYS.STANDINGS, allStandings);
      }
    },

    // 6. News Repository
    news: createCollectionRepo(KEYS.NEWS, 'news'),

    // 6b. Teams & Logos Repository
    teams: (function() {
      const repo = createCollectionRepo(KEYS.TEAMS || 'vh.v1.teams', 'team');
      repo.findByName = function(teamName) {
        const q = String(teamName || '').trim().toLowerCase();
        if (!q) return null;
        return this.list().find(t => String(t.name || '').trim().toLowerCase() === q) || null;
      };
      return repo;
    })(),

    // 7. Featured Players Repository
    featuredPlayers: (function() {
      const repo = createCollectionRepo(KEYS.FEATURED_PLAYERS || 'vh.v1.featured_players', 'feat');
      repo.resolve = function(item) {
        if (!item) return null;
        const athlete = (window.VH.records && window.VH.records.athletes) 
          ? window.VH.records.athletes.get(item.athleteId) 
          : null;
        const catId = item.categoryId || (athlete ? athlete.categoryId : null);
        const category = (window.VH.records && window.VH.records.categories && catId)
          ? window.VH.records.categories.get(catId)
          : null;
        return Object.assign({}, item, { athlete: athlete, category: category });
      };
      repo.listResolved = function(filterFn) {
        const list = this.list(filterFn);
        return list.map(item => this.resolve(item)).filter(resolved => Boolean(resolved && resolved.athlete));
      };
      return repo;
    })(),

    // 8. Site & Institutional Branding Configuration
    site: {
      get: function() {
        return window.VH.storage.get(KEYS.SITE, {
          universityName: 'Apex State University',
          departmentName: 'Varsity Athletics Department',
          logoText: 'APEX',
          primarySportColor: '#1E2E26',
          heroHeadline: 'Pursuit of Athletic Excellence',
          heroSub: 'Empowering student-athletes through competitive spirit, discipline, and distinction across campus and national arenas.',
          season: '2026-2027 Season'
        });
      },
      update: function(patch) {
        const current = this.get();
        const updated = Object.assign({}, current, patch);
        window.VH.storage.set(KEYS.SITE, updated);
        return updated;
      }
    }
  };

})(window);
