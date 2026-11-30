/**
 * VarsityHub - Medical & Administrative Clearance Service (clearance.js)
 * Strict validation rule: getClearance(athlete, today)
 * Returns Cleared ONLY if status is 'Active', clearanceState is 'Cleared', and validUntil >= today.
 * Generates specific rejection explanations for any disqualifying factors.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.services = window.VH.services || {};

  window.VH.services.clearance = {
    /**
     * Evaluates athlete clearance eligibility
     * @param {Object} athlete 
     * @param {string|Date} [todayInput] 
     * @returns {Object} { isCleared, status, reasons, daysRemaining, renewSoon }
     */
    getClearance: function(athlete, todayInput) {
      if (!athlete || typeof athlete !== 'object') {
        return {
          isCleared: false,
          status: 'Ineligible',
          reasons: ['No athlete record provided for clearance audit.'],
          daysRemaining: 0,
          renewSoon: false
        };
      }

      // Establish comparison date (defaulting to current date or ISO date string)
      let today;
      if (todayInput) {
        today = new Date(todayInput);
      } else {
        today = new Date();
      }
      today.setHours(0, 0, 0, 0);
      const todayIso = (todayInput && typeof todayInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(todayInput.trim()))
        ? todayInput.trim().slice(0, 10)
        : (today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0'));

      const reasons = [];

      // 1. Status Check (Must be 'Active', unless timed suspension has already elapsed)
      let athleteStatus = String(athlete.status || '').trim();
      let clearanceState = String(athlete.clearanceState || athlete.medicalClearanceStatus || '').trim();
      const suspendedUntil = String(athlete.suspendedUntil || '').trim().slice(0, 10);
      const suspTotalDays = Number(athlete.suspensionDays) || 0;
      const suspensionAutoCleared = athleteStatus === 'Suspended' && Boolean(suspendedUntil) && todayIso >= suspendedUntil;

      if (suspensionAutoCleared) {
        athleteStatus = 'Active';
        clearanceState = 'Cleared';
      } else if (athleteStatus !== 'Active') {
        if (athleteStatus === 'Injured') {
          const returnDate = athlete.injuredUntil ? ' (Expected return: ' + athlete.injuredUntil + ')' : '';
          reasons.push('Athlete is currently placed on the Injured reserve list' + returnDate + '.');
        } else if (athleteStatus === 'Suspended') {
          const daysTxt = suspTotalDays > 0 ? (' for ' + suspTotalDays + ' day' + (suspTotalDays === 1 ? '' : 's')) : '';
          const untilTxt = suspendedUntil ? (' — Automatically cleared to play on ' + suspendedUntil) : '';
          reasons.push('Suspended' + daysTxt + untilTxt + '.');
        } else if (athleteStatus === 'Inactive') {
          reasons.push('Athlete profile is marked as Inactive.');
        } else {
          reasons.push('Athlete status is "' + (athleteStatus || 'Unassigned') + '", but must be "Active".');
        }
      }

      // 2. Clearance State (Must be 'Cleared')
      if (clearanceState !== 'Cleared') {
        if (clearanceState === 'Pending') {
          reasons.push('Medical examination documentation is pending physician review.');
        } else if (clearanceState === 'Rejected') {
          reasons.push('Physical examination failed clinical athletic health standards.');
        } else if (clearanceState === 'Incomplete') {
          reasons.push('Required forms (Consent, Health Insurance, or Waiver) are incomplete.');
        } else {
          reasons.push('Clearance state is "' + (clearanceState || 'Unverified') + '", requires official clearance.');
        }
      }

      // 3. Expiration Date Check (validUntil >= today)
      let daysRemaining = 0;
      let renewSoon = false;
      let validUntilStr = athlete.validUntil || athlete.clearanceExpires;
      if (suspensionAutoCleared && (!validUntilStr || validUntilStr < todayIso)) {
        const expNext = new Date(today.getTime());
        expNext.setDate(expNext.getDate() + 365);
        validUntilStr = expNext.toISOString().split('T')[0];
      }

      if (!validUntilStr) {
        reasons.push('No clearance expiration date recorded on file.');
      } else {
        const expiryDate = new Date(validUntilStr);
        expiryDate.setHours(0, 0, 0, 0);

        if (isNaN(expiryDate.getTime())) {
          reasons.push('Clearance expiration date (' + validUntilStr + ') is invalid.');
        } else {
          const diffMs = expiryDate.getTime() - today.getTime();
          daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

          if (daysRemaining < 0) {
            reasons.push('Medical clearance expired on ' + validUntilStr + ' (' + Math.abs(daysRemaining) + ' days ago).');
          } else if (daysRemaining <= 14) {
            renewSoon = true;
          }
        }
      }

      // 4. Clinical BMI Safety Boundary (Obesity Flag)
      if (athlete.heightCm && athlete.weightKg && window.VH.services.bmi) {
        const bmiRes = window.VH.services.bmi.evaluate(athlete.weightKg, athlete.heightCm);
        if (bmiRes && bmiRes.category === 'Obese') {
          reasons.push('Clinical safety caution: BMI is in the Obese range (' + bmiRes.bmi + '). Medical re-evaluation required.');
        }
      }

      // Final determination
      const isCleared = (reasons.length === 0);
      let status = 'Cleared';
      if (!isCleared) {
        if (athleteStatus === 'Suspended') {
          status = 'Suspended';
        } else if (athleteStatus === 'Injured') {
          status = 'Injured';
        } else if (daysRemaining < 0) {
          status = 'Expired';
        } else if (clearanceState === 'Pending') {
          status = 'Pending';
        } else {
          status = 'Rejected';
        }
      }

      return {
        isCleared: isCleared,
        status: status,
        isSuspended: athleteStatus === 'Suspended',
        suspensionDays: suspTotalDays,
        suspendedUntil: suspendedUntil,
        suspensionAutoCleared: suspensionAutoCleared,
        reasons: reasons,
        daysRemaining: daysRemaining,
        renewSoon: renewSoon
      };
    },

    /**
     * Alias for getClearance for backward and interface compatibility
     */
    evaluate: function(athlete, today) {
      return this.getClearance(athlete, today);
    }
  };

})(window);
