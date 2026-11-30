/**
 * VarsityHub - Body Mass Index (BMI) Calculation Service (bmi.js)
 * Live calculation: weight / (height/100)^2 with clinical athletic categorization
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};
  window.VH.services = window.VH.services || {};

  window.VH.services.bmi = {
    /**
     * Calculates BMI value rounded to 1 decimal place
     * Formula: weightKg / (heightCm / 100)^2
     * @param {number|string} weightKg 
     * @param {number|string} heightCm 
     * @returns {number|null}
     */
    calculate: function(weightKg, heightCm) {
      const weight = parseFloat(weightKg);
      const height = parseFloat(heightCm);

      if (isNaN(weight) || isNaN(height) || weight <= 0 || height <= 0) {
        return null;
      }

      const heightM = height / 100;
      const bmi = weight / (heightM * heightM);

      // Return rounded to 1 decimal place
      return Math.round(bmi * 10) / 10;
    },

    /**
     * Categorizes a numeric BMI into clinical weight status
     * @param {number} bmiValue 
     * @returns {string}
     */
    categorize: function(bmiValue) {
      if (bmiValue === null || bmiValue === undefined || isNaN(bmiValue)) {
        return 'Unknown';
      }

      if (bmiValue < 18.5) {
        return 'Underweight';
      } else if (bmiValue < 25.0) {
        return 'Normal';
      } else if (bmiValue < 30.0) {
        return 'Overweight';
      } else {
        return 'Obese';
      }
    },

    /**
     * Full evaluation returning value, category, health flag, and recommendation
     * @param {number|string} weightKg 
     * @param {number|string} heightCm 
     * @returns {Object}
     */
    evaluate: function(weightKg, heightCm) {
      const bmi = this.calculate(weightKg, heightCm);

      if (bmi === null) {
        return {
          bmi: null,
          category: 'Invalid Data',
          isEligible: false,
          recommendation: 'Enter valid non-zero height (cm) and weight (kg).'
        };
      }

      const category = this.categorize(bmi);
      let isEligible = true;
      let recommendation = 'Metrics are within the normal competitive athletic range.';

      if (category === 'Underweight') {
        recommendation = 'Athlete may require sports nutrition review for muscle retention.';
      } else if (category === 'Overweight') {
        recommendation = 'Cardiovascular assessment and sport conditioning monitored.';
      } else if (category === 'Obese') {
        isEligible = false;
        recommendation = 'Requires sports medicine consultation prior to competitive clearance.';
      }

      return {
        bmi: bmi,
        category: category,
        isEligible: isEligible,
        recommendation: recommendation
      };
    }
  };

})(window);
