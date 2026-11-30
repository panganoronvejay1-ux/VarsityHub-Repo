/**
 * VarsityHub - LocalStorage Abstraction & Fallback Layer (storage.js)
 * Strict adherence to 'vh.v1.<entity>' schema with fallback to in-memory store
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const memoryStore = {};
  let storageAvailable = true;
  const listeners = {};

  // Probe localStorage availability
  try {
    const testKey = '__vh_test_storage__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
  } catch (e) {
    storageAvailable = false;
    console.warn('[VarsityHub Storage] localStorage unavailable or blocked. Using in-memory fallback.');
  }

  window.VH.storage = {
    /**
     * Checks if localStorage is functional
     * @returns {boolean}
     */
    isAvailable: function() {
      return storageAvailable;
    },

    /**
     * Retrieve a parsed JSON item from storage
     * @param {string} key 
     * @param {*} defaultValue 
     * @returns {*}
     */
    get: function(key, defaultValue) {
      if (!key) return defaultValue !== undefined ? defaultValue : null;

      try {
        if (storageAvailable) {
          const raw = window.localStorage.getItem(key);
          if (raw === null || raw === undefined) {
            return defaultValue !== undefined ? defaultValue : null;
          }
          return JSON.parse(raw);
        } else {
          return memoryStore[key] !== undefined ? memoryStore[key] : (defaultValue !== undefined ? defaultValue : null);
        }
      } catch (err) {
        console.error('[VH.storage.get] Error reading key "' + key + '":', err);
        return defaultValue !== undefined ? defaultValue : null;
      }
    },

    /**
     * Save an item as JSON in storage
     * @param {string} key 
     * @param {*} value 
     * @returns {boolean}
     */
    set: function(key, value) {
      if (!key) return false;

      try {
        if (storageAvailable) {
          const serialized = JSON.stringify(value);
          window.localStorage.setItem(key, serialized);
        } else {
          memoryStore[key] = window.VH.utils ? window.VH.utils.deepClone(value) : JSON.parse(JSON.stringify(value));
        }

        // Trigger internal reactive listeners
        this.emit('change', { key: key, value: value });
        this.emit('change:' + key, value);
        return true;
      } catch (err) {
        console.error('[VH.storage.set] Error saving key "' + key + '":', err);
        // Fallback to memory
        memoryStore[key] = value;
        return false;
      }
    },

    /**
     * Remove an item from storage
     * @param {string} key 
     * @returns {boolean}
     */
    remove: function(key) {
      if (!key) return false;

      try {
        if (storageAvailable) {
          window.localStorage.removeItem(key);
        }
        delete memoryStore[key];
        this.emit('change', { key: key, value: null });
        this.emit('change:' + key, null);
        return true;
      } catch (err) {
        console.error('[VH.storage.remove] Error removing key "' + key + '":', err);
        return false;
      }
    },

    /**
     * Check if a key exists
     * @param {string} key 
     * @returns {boolean}
     */
    has: function(key) {
      if (!key) return false;
      if (storageAvailable) {
        return window.localStorage.getItem(key) !== null;
      }
      return Object.prototype.hasOwnProperty.call(memoryStore, key);
    },

    /**
     * Clears all VarsityHub (vh.v1.*) storage entries
     * @returns {boolean}
     */
    clearAll: function() {
      try {
        if (storageAvailable) {
          const toRemove = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && k.indexOf('vh.v1.') === 0) {
              toRemove.push(k);
            }
          }
          toRemove.forEach(function(k) {
            window.localStorage.removeItem(k);
          });
        }

        for (const k in memoryStore) {
          if (k.indexOf('vh.v1.') === 0) {
            delete memoryStore[k];
          }
        }

        this.emit('change', { key: '*', value: null });
        return true;
      } catch (err) {
        console.error('[VH.storage.clearAll] Failed:', err);
        return false;
      }
    },

    /**
     * Register a listener for storage mutations
     * @param {string} event 
     * @param {Function} callback 
     */
    on: function(event, callback) {
      if (!listeners[event]) {
        listeners[event] = [];
      }
      listeners[event].push(callback);
    },

    /**
     * Remove a registered listener
     * @param {string} event 
     * @param {Function} callback 
     */
    off: function(event, callback) {
      if (!listeners[event]) return;
      listeners[event] = listeners[event].filter(function(cb) {
        return cb !== callback;
      });
    },

    /**
     * Emit an internal event
     * @param {string} event 
     * @param {*} data 
     */
    emit: function(event, data) {
      if (!listeners[event]) return;
      listeners[event].forEach(function(cb) {
        try {
          cb(data);
        } catch (e) {
          console.error('[VH.storage.emit] Error in listener callback:', e);
        }
      });
    }
  };

  // Cross-tab synchronization via native storage event
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('storage', function(e) {
      if (e.key && e.key.indexOf('vh.v1.') === 0) {
        let parsedVal = null;
        try {
          parsedVal = e.newValue ? JSON.parse(e.newValue) : null;
        } catch (err) {
          parsedVal = e.newValue;
        }
        window.VH.storage.emit('change', { key: e.key, value: parsedVal });
        window.VH.storage.emit('change:' + e.key, parsedVal);
      }
    });
  }

})(window);
