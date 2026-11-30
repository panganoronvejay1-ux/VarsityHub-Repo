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
          const seededDivById = {
            ath_bb_01: { division: "Men's", gender: 'Male' },
            ath_bb_02: { division: "Men's", gender: 'Male' },
            ath_bb_03: { division: "Men's", gender: 'Male' },
            ath_bb_04: { division: "Men's", gender: 'Male' },
            ath_vb_01: { division: "Women's", gender: 'Female' },
            ath_vb_02: { division: "Women's", gender: 'Female' },
            ath_vb_03: { division: "Women's", gender: 'Female' },
            ath_vb_04: { division: "Women's", gender: 'Female' },
            ath_soc_01: { division: "Men's", gender: 'Male' },
            ath_soc_02: { division: "Men's", gender: 'Male' },
            ath_soc_03: { division: "Men's", gender: 'Male' },
            ath_soc_04: { division: "Men's", gender: 'Male' },
            ath_swm_01: { division: "Women's", gender: 'Female' },
            ath_swm_02: { division: "Men's", gender: 'Male' },
            ath_swm_03: { division: "Women's", gender: 'Female' },
            ath_swm_04: { division: "Men's", gender: 'Male' },
            ath_trk_01: { division: "Men's", gender: 'Male' },
            ath_trk_02: { division: "Women's", gender: 'Female' },
            ath_trk_03: { division: "Men's", gender: 'Male' },
            ath_trk_04: { division: "Women's", gender: 'Female' },
            ath_ten_01: { division: "Men's", gender: 'Male' },
            ath_ten_02: { division: "Women's", gender: 'Female' },
            ath_ten_03: { division: "Men's", gender: 'Male' },
            ath_ten_04: { division: "Women's", gender: 'Female' }
          };
          items = items.map(ath => {
            let next = ath;
            if (ath.photo === 'assets/news-basketball.jpg' || ath.photo === 'assets/hero-athletes.jpg' || ath.photo === 'assets/news-volleyball.jpg') {
              modifiedAth = true;
              next = Object.assign({}, next, { photo: '' });
            }
            const def = seededDivById[ath.id];
            if (def && (!next.division || !next.gender)) {
              modifiedAth = true;
              next = Object.assign({}, next, {
                division: next.division || def.division,
                gender: next.gender || def.gender
              });
            }
            return next;
          });
          if (modifiedAth) {
            window.VH.storage.set(storageKey, items);
          }
        }
        if (storageKey === (KEYS.FEATURED_PLAYERS || 'vh.v1.featured_players')) {
          if (!items || items.length === 0) {
            items = [
              {
                id: 'feat_01',
                athleteId: 'ath_bb_01',
                categoryId: 'cat_basketball',
                performanceTitle: 'Conference Scoring & Playmaking Leader',
                performanceHighlight: '24.5 PPG • 7.8 APG • 48.6% FG',
                performanceStats: [
                  { label: 'PPG', value: '24.5' },
                  { label: 'APG', value: '7.8' },
                  { label: 'RPG', value: '5.2' },
                  { label: 'FG%', value: '48.6%' }
                ],
                quoteOrNotes: 'Recorded 34 points and 8 assists against Metro State with 3 clutch fourth-quarter steals.',
                order: 1,
                active: true
              },
              {
                id: 'feat_02',
                athleteId: 'ath_vb_01',
                categoryId: 'cat_volleyball',
                performanceTitle: 'Regional Spike Leader & Defense Anchor',
                performanceHighlight: '18.4 Kills • 14.2 Digs • .342 Hit%',
                performanceStats: [
                  { label: 'Kills', value: '18.4' },
                  { label: 'Digs', value: '14.2' },
                  { label: 'Aces', value: '2.8' },
                  { label: 'Hit%', value: '.342' }
                ],
                quoteOrNotes: 'Dominant showing in the 5-set victory over Valley Phoenix with 22 kills and 4 service aces.',
                order: 2,
                active: true
              },
              {
                id: 'feat_03',
                athleteId: 'ath_soc_01',
                categoryId: 'cat_soccer',
                performanceTitle: 'Golden Boot Contender & Playmaker',
                performanceHighlight: '12 Goals • 9 Assists • 3 Game Winners',
                performanceStats: [
                  { label: 'Goals', value: '12' },
                  { label: 'Assists', value: '9' },
                  { label: 'Shots', value: '46' },
                  { label: 'Shot%', value: '26.1%' }
                ],
                quoteOrNotes: 'Notched a hat-trick and assisted the stoppage-time decider against Coastal FC.',
                order: 3,
                active: true
              }
            ];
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
        return list.map(item => this.resolve(item));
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
