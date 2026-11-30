/**
 * VarsityHub - Standings Auto-Calculation & Manual Override Service (standings.js)
 * Computes W/L/D, points, and goal differences from completed games, with manual override support.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.services = window.VH.services || {};

  window.VH.services.standings = {
    /**
     * Auto-calculates team standings strictly from completed game records
     * @param {Array<Object>} games - Array of game records
     * @param {string} categoryId - Sports Category ID
     * @param {string} [homeTeamName] - Name of host university team (e.g. Apex Titans)
     * @returns {Array<Object>} Ranked standings list
     */
    calculateFromGames: function(games, categoryId, homeTeamName) {
      const defaultHome = homeTeamName || 'Apex State';
      const categoryGames = (games || []).filter(function(g) {
        return g.categoryId === categoryId && g.status === 'Completed';
      });

      const teamMap = {};

      // Helper to ensure team entry exists
      function getTeam(name) {
        const key = String(name || '').trim();
        if (!teamMap[key]) {
          teamMap[key] = {
            team: key,
            played: 0,
            won: 0,
            lost: 0,
            drawn: 0,
            pointsFor: 0,
            pointsAgainst: 0,
            diff: 0,
            pts: 0,
            isHomeTeam: key.toLowerCase().indexOf('apex') !== -1
          };
        }
        return teamMap[key];
      }

      // Always ensure the home team is represented
      getTeam(defaultHome);

      // Process each completed game
      categoryGames.forEach(function(g) {
        const home = getTeam(g.homeTeam || defaultHome);
        const away = getTeam(g.awayTeam || g.opponent);

        const hScore = parseInt(g.homeScore, 10);
        const aScore = parseInt(g.awayScore, 10);

        if (!isNaN(hScore) && !isNaN(aScore)) {
          home.played++;
          away.played++;

          home.pointsFor += hScore;
          home.pointsAgainst += aScore;
          away.pointsFor += aScore;
          away.pointsAgainst += hScore;

          if (hScore > aScore) {
            home.won++;
            home.pts += 3;
            away.lost++;
          } else if (aScore > hScore) {
            away.won++;
            away.pts += 3;
            home.lost++;
          } else {
            home.drawn++;
            away.drawn++;
            home.pts += 1;
            away.pts += 1;
          }
        }
      });

      // Calculate differentials
      const standingsList = Object.values(teamMap).map(function(t) {
        t.diff = t.pointsFor - t.pointsAgainst;
        return t;
      });

      // Strict ranking sort: Points (desc) -> Wins (desc) -> Goal Diff (desc) -> Points For (desc)
      standingsList.sort(function(a, b) {
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.won !== a.won) return b.won - a.won;
        if (b.diff !== a.diff) return b.diff - a.diff;
        return b.pointsFor - a.pointsFor;
      });

      // Assign position rank
      standingsList.forEach(function(item, index) {
        item.rank = index + 1;
      });

      return standingsList;
    },

    /**
     * Merges calculated standings with administrator manual overrides
     * @param {Array<Object>} calculatedStandings 
     * @param {Object} overrides - Object keyed by team name with overridden fields
     * @returns {Array<Object>}
     */
    applyOverrides: function(calculatedStandings, overrides) {
      if (!overrides || typeof overrides !== 'object') {
        return calculatedStandings;
      }

      const merged = (calculatedStandings || []).map(function(item) {
        const copy = Object.assign({}, item);
        const ovr = overrides[item.team];

        if (ovr) {
          copy.isOverridden = true;
          if (ovr.pts !== undefined) copy.pts = Number(ovr.pts);
          if (ovr.won !== undefined) copy.won = Number(ovr.won);
          if (ovr.lost !== undefined) copy.lost = Number(ovr.lost);
          if (ovr.drawn !== undefined) copy.drawn = Number(ovr.drawn);
          if (ovr.diff !== undefined) copy.diff = Number(ovr.diff);
          if (ovr.played !== undefined) copy.played = Number(ovr.played);
          if (ovr.overrideReason) copy.overrideReason = String(ovr.overrideReason);
        }
        return copy;
      });

      // Re-sort after potential points override
      merged.sort(function(a, b) {
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.won !== a.won) return b.won - a.won;
        if (b.diff !== a.diff) return b.diff - a.diff;
        return b.pointsFor - a.pointsFor;
      });

      merged.forEach(function(item, index) {
        item.rank = index + 1;
      });

      return merged;
    }
  };

})(window);
