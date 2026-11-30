/**
 * VarsityHub - Data Validators (validators.js)
 * Stateless validation suite returning clear error messages
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  window.VH.validators = {
    /**
     * Checks if a value is non-empty
     */
    required: function(value, fieldLabel) {
      const label = fieldLabel || 'Field';
      if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
        return { valid: false, error: label + ' is required.' };
      }
      return { valid: true };
    },

    /**
     * Checks email format
     */
    email: function(value) {
      if (!value) return { valid: false, error: 'Email address is required.' };
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(String(value).trim())) {
        return { valid: false, error: 'Please enter a valid email address (e.g., coach@apex.edu).' };
      }
      return { valid: true };
    },

    /**
     * Validates numeric range
     */
    numberRange: function(value, min, max, fieldLabel) {
      const label = fieldLabel || 'Value';
      const num = Number(value);
      if (isNaN(num)) {
        return { valid: false, error: label + ' must be a valid number.' };
      }
      if (min !== undefined && num < min) {
        return { valid: false, error: label + ' cannot be less than ' + min + '.' };
      }
      if (max !== undefined && num > max) {
        return { valid: false, error: label + ' cannot exceed ' + max + '.' };
      }
      return { valid: true };
    },

    /**
     * Validates valid calendar date
     */
    date: function(value, fieldLabel) {
      const label = fieldLabel || 'Date';
      if (!value) return { valid: false, error: label + ' is required.' };
      const d = new Date(value);
      if (isNaN(d.getTime())) {
        return { valid: false, error: label + ' must be a valid date format (YYYY-MM-DD).' };
      }
      return { valid: true };
    },

    /**
     * Comprehensive Athlete Profile Form Validator
     */
    athlete: function(data) {
      const errors = [];
      if (!data || typeof data !== 'object') {
        return { valid: false, errors: ['Invalid athlete data provided.'] };
      }

      // First & Last Name
      const fn = this.required(data.firstName, 'First Name');
      if (!fn.valid) errors.push(fn.error);

      const ln = this.required(data.lastName, 'Last Name');
      if (!ln.valid) errors.push(ln.error);

      // Category
      const cat = this.required(data.categoryId, 'Sports Category');
      if (!cat.valid) errors.push(cat.error);

      // Jersey number
      const jn = this.numberRange(data.jerseyNo, 0, 99, 'Jersey Number');
      if (!jn.valid) errors.push(jn.error);

      // Height (100 - 250 cm)
      const ht = this.numberRange(data.heightCm, 100, 250, 'Height (cm)');
      if (!ht.valid) errors.push(ht.error);

      // Weight (30 - 250 kg)
      const wt = this.numberRange(data.weightKg, 30, 250, 'Weight (kg)');
      if (!wt.valid) errors.push(wt.error);

      // Date of Birth
      const dob = this.date(data.dateOfBirth, 'Date of Birth');
      if (!dob.valid) {
        errors.push(dob.error);
      } else {
        const d = new Date(data.dateOfBirth);
        const age = (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
        if (age < 15 || age > 40) {
          errors.push('Athlete age must be between 15 and 40 years old for collegiate eligibility.');
        }
      }

      return {
        valid: errors.length === 0,
        errors: errors
      };
    },

    /**
     * Game Schedule Form Validator
     */
    game: function(data) {
      const errors = [];
      if (!data || typeof data !== 'object') {
        return { valid: false, errors: ['Invalid game data provided.'] };
      }

      const opp = this.required(data.opponent, 'Opponent School/Team');
      if (!opp.valid) errors.push(opp.error);

      const cat = this.required(data.categoryId, 'Sports Category');
      if (!cat.valid) errors.push(cat.error);

      const dt = this.date(data.date, 'Game Date');
      if (!dt.valid) errors.push(dt.error);

      const ven = this.required(data.venue, 'Venue / Facility');
      if (!ven.valid) errors.push(ven.error);

      if (data.status === 'Completed') {
        const hScore = this.numberRange(data.homeScore, 0, 999, 'Home Score');
        const aScore = this.numberRange(data.awayScore, 0, 999, 'Away Score');
        if (!hScore.valid) errors.push(hScore.error);
        if (!aScore.valid) errors.push(aScore.error);
      }

      return {
        valid: errors.length === 0,
        errors: errors
      };
    }
  };

})(window);
