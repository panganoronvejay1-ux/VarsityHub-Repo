/**
 * VarsityHub - Category-Driven Dynamic Stats Service (stats.js)
 * Generates stat requirements dynamically based on category schema (PPG, Kills, Goals, Times, etc.)
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.services = window.VH.services || {};

  window.VH.services.stats = {
    /**
     * Retrieves the stat definition schema for a given category ID or category object
     * @param {string|Object} categoryOrId 
     * @returns {Array<Object>}
     */
    getSchema: function(categoryOrId) {
      if (!categoryOrId) return [];

      let catId = '';
      if (typeof categoryOrId === 'string') {
        catId = categoryOrId;
      } else if (categoryOrId && categoryOrId.id) {
        if (Array.isArray(categoryOrId.statSchema) && categoryOrId.statSchema.length > 0) {
          return categoryOrId.statSchema;
        }
        catId = categoryOrId.id;
      }

      // Check persisted admin-configured category schemas first
      if (window.VH && window.VH.records && window.VH.records.categories && typeof window.VH.records.categories.list === 'function') {
        const storedCat = window.VH.records.categories.list().find(function(c) {
          return c.id === catId ||
            (c.name && c.name.toLowerCase() === catId.toLowerCase()) ||
            (c.code && c.code.toLowerCase() === catId.toLowerCase());
        });
        if (storedCat && Array.isArray(storedCat.statSchema) && storedCat.statSchema.length > 0) {
          return storedCat.statSchema;
        }
      }

      // Check config defaults
      const defaults = window.VH.CONFIG ? window.VH.CONFIG.DEFAULT_CATEGORIES : [];
      const matched = defaults.find(function(c) {
        return c.id === catId || c.name.toLowerCase() === catId.toLowerCase() || c.code.toLowerCase() === catId.toLowerCase();
      });

      if (matched && Array.isArray(matched.statSchema)) {
        return matched.statSchema;
      }

      // Fallback universal metrics
      return [
        { key: 'gamesPlayed', label: 'Games Played', short: 'GP', unit: '', type: 'number', step: 1, min: 0, max: 100 },
        { key: 'performanceScore', label: 'Performance Rating', short: 'RATING', unit: '/100', type: 'number', step: 0.1, min: 0, max: 100 }
      ];
    },

    /**
     * Formats a specific metric value with units and decimal precision
     * @param {string} categoryId 
     * @param {string} statKey 
     * @param {number|string} value 
     * @returns {string}
     */
    formatStat: function(categoryId, statKey, value) {
      if (value === null || value === undefined || value === '') return '—';

      const schema = this.getSchema(categoryId);
      const field = schema.find(function(f) { return f.key === statKey; });

      const num = parseFloat(value);
      if (isNaN(num)) return String(value);

      if (field) {
        let decimals = 0;
        if (field.step !== undefined && field.step !== null) {
          if (field.step <= 0.01) {
            decimals = 2;
          } else if (field.step < 1) {
            decimals = 1;
          }
        }
        const formattedNum = num.toFixed(decimals);
        return field.unit ? formattedNum + ' ' + field.unit : formattedNum;
      }

      return String(value);
    },

    /**
     * Validates input stats against a category schema
     * @param {string} categoryId 
     * @param {Object} statsObj 
     * @returns {Object} { valid, errors }
     */
    validateStats: function(categoryId, statsObj) {
      const errors = [];
      const schema = this.getSchema(categoryId);

      if (!statsObj || typeof statsObj !== 'object') {
        return { valid: true, errors: [] };
      }

      schema.forEach(function(field) {
        const val = statsObj[field.key];
        if (val !== undefined && val !== null && val !== '') {
          const num = Number(val);
          if (isNaN(num)) {
            errors.push(field.label + ' must be a valid number.');
          } else {
            if (field.min !== undefined && num < field.min) {
              errors.push(field.label + ' cannot be less than ' + field.min + '.');
            }
            if (field.max !== undefined && num > field.max) {
              errors.push(field.label + ' cannot exceed ' + field.max + '.');
            }
          }
        }
      });

      return {
        valid: errors.length === 0,
        errors: errors
      };
    },

    /**
     * Aggregates team leaders and metric averages for a category
     * Supports both (athletes, categoryId) and (categoryId, athletes) signatures
     * @param {Array<Object>|string} arg1 
     * @param {string|Array<Object>} arg2 
     * @returns {Object} { totalAthletes, leaders, averages, metrics }
     */
    aggregateCategoryStats: function(arg1, arg2) {
      const athletes = Array.isArray(arg1) ? arg1 : (Array.isArray(arg2) ? arg2 : []);
      const categoryId = typeof arg1 === 'string' ? arg1 : (typeof arg2 === 'string' ? arg2 : '');

      const list = athletes.filter(function(a) {
        return a.categoryId === categoryId;
      });

      const schema = this.getSchema(categoryId);
      const leaders = {};
      const averages = {};
      const metrics = {};

      schema.forEach(function(field) {
        let maxVal = -Infinity;
        let bestAthlete = null;
        let sum = 0;
        let count = 0;

        // Note: For sprint/swim times, lower is better
        const isTimeTrial = field.unit === 's';
        if (isTimeTrial) maxVal = Infinity;

        list.forEach(function(a) {
          const stats = a.stats || a.topStats || {};
          const val = parseFloat(stats[field.key]);

          if (!isNaN(val)) {
            sum += val;
            count++;

            if (isTimeTrial) {
              if (val < maxVal) {
                maxVal = val;
                bestAthlete = a;
              }
            } else {
              if (val > maxVal) {
                maxVal = val;
                bestAthlete = a;
              }
            }
          }
        });

        const hasLeader = bestAthlete && ((isTimeTrial && maxVal < Infinity) || (!isTimeTrial && maxVal > -Infinity));
        if (hasLeader) {
          leaders[field.key] = {
            athleteId: bestAthlete.id,
            athleteName: bestAthlete.firstName + ' ' + bestAthlete.lastName,
            value: maxVal,
            formatted: window.VH.services.stats.formatStat(categoryId, field.key, maxVal),
            label: field.label,
            short: field.short
          };
        }

        const avg = count > 0 ? (sum / count) : 0;
        averages[field.key] = avg;

        metrics[field.key] = {
          average: avg,
          max: hasLeader ? maxVal : 0,
          topAthlete: hasLeader ? {
            id: bestAthlete.id,
            name: bestAthlete.firstName + ' ' + bestAthlete.lastName,
            jerseyNo: bestAthlete.jerseyNo,
            value: maxVal
          } : null
        };
      });

      return {
        totalAthletes: list.length,
        leaders: leaders,
        averages: averages,
        metrics: metrics
      };
    }
  };

})(window);
