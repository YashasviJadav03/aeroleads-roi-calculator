/**
 * B2B Prospecting ROI Calculator - Core Calculation & Validation Module
 *
 * Pure, deterministic functions with zero DOM dependencies so they can be
 * unit-tested directly in Node.js and imported as an ES module in the browser.
 */

export const DEFAULT_INPUTS = Object.freeze({
  prospectingVolume: 500,
  manualTimeMinutes: 12,
  automationTimeMinutes: 2,
  hourlyCost: 35,
  subscriptionCost: 49,
  usabilityRate: 85,
});

export const INPUT_CONSTRAINTS = Object.freeze({
  prospectingVolume: { min: 0, max: 1_000_000, step: 10, label: 'Monthly prospecting volume' },
  manualTimeMinutes: { min: 0, max: 480, step: 0.5, label: 'Manual research time per prospect' },
  automationTimeMinutes: { min: 0, max: 480, step: 0.5, label: 'Automated research time per prospect' },
  hourlyCost: { min: 0, max: 1000, step: 1, label: 'Hourly employee cost' },
  subscriptionCost: { min: 0, max: 100_000, step: 1, label: 'Monthly subscription cost' },
  usabilityRate: { min: 0, max: 100, step: 1, label: 'Contact usability rate' },
});

/**
 * Validates and normalizes raw calculator inputs.
 * @param {Record<string, unknown>} rawInputs
 * @returns {{ valid: boolean, errors: Record<string, string>, values: typeof DEFAULT_INPUTS }}
 */
export function validateInputs(rawInputs = {}) {
  const errors = {};
  const values = { ...DEFAULT_INPUTS };

  for (const [key, constraint] of Object.entries(INPUT_CONSTRAINTS)) {
    const raw = rawInputs[key];
    const num = typeof raw === 'string' && raw.trim() === '' ? NaN : Number(raw);

    if (!Number.isFinite(num)) {
      errors[key] = `${constraint.label} must be a valid number.`;
      values[key] = 0;
      continue;
    }

    if (num < constraint.min) {
      errors[key] = `${constraint.label} cannot be less than ${constraint.min}.`;
      values[key] = constraint.min;
      continue;
    }

    if (num > constraint.max) {
      errors[key] = `${constraint.label} cannot exceed ${constraint.max.toLocaleString('en-US')}.`;
      values[key] = constraint.max;
      continue;
    }

    values[key] = num;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values,
  };
}

/**
 * Calculates B2B prospecting ROI metrics and intermediate breakdown values.
 *
 * Formulas:
 * - manualHours = (prospectingVolume * manualTimeMinutes) / 60
 * - automatedHours = (prospectingVolume * automationTimeMinutes) / 60
 * - monthlyTimeSavingsHours = manualHours - automatedHours
 * - grossLaborSavings = monthlyTimeSavingsHours * hourlyCost
 * - netMonthlySavings = grossLaborSavings - subscriptionCost
 * - roiPercent = subscriptionCost > 0 ? (netMonthlySavings / subscriptionCost) * 100 : null
 * - usableContacts = prospectingVolume * (usabilityRate / 100)
 * - totalAutomatedCost = (automatedHours * hourlyCost) + subscriptionCost
 * - costPerUsableContact = usableContacts > 0 ? totalAutomatedCost / usableContacts : null
 *
 * @param {Record<string, unknown>} rawInputs
 */
export function calculateProspectingRoi(rawInputs = DEFAULT_INPUTS) {
  const validation = validateInputs(rawInputs);
  const {
    prospectingVolume,
    manualTimeMinutes,
    automationTimeMinutes,
    hourlyCost,
    subscriptionCost,
    usabilityRate,
  } = validation.values;

  const manualHours = (prospectingVolume * manualTimeMinutes) / 60;
  const automatedHours = (prospectingVolume * automationTimeMinutes) / 60;
  const monthlyTimeSavingsHours = manualHours - automatedHours;

  const manualLaborCost = manualHours * hourlyCost;
  const automatedLaborCost = automatedHours * hourlyCost;
  const grossLaborSavings = monthlyTimeSavingsHours * hourlyCost;
  const netMonthlySavings = grossLaborSavings - subscriptionCost;

  let roiPercent = null;
  let roiStatus = 'standard';

  if (subscriptionCost === 0) {
    if (netMonthlySavings > 0) {
      roiStatus = 'zero_subscription_positive';
    } else if (netMonthlySavings < 0) {
      roiStatus = 'zero_subscription_negative';
    } else {
      roiStatus = 'zero_subscription_neutral';
    }
  } else {
    roiPercent = (netMonthlySavings / subscriptionCost) * 100;
    if (roiPercent > 0) {
      roiStatus = 'positive';
    } else if (roiPercent < 0) {
      roiStatus = 'negative';
    } else {
      roiStatus = 'breakeven';
    }
  }

  const usableContacts = prospectingVolume * (usabilityRate / 100);
  const totalAutomatedCost = automatedLaborCost + subscriptionCost;

  const costPerUsableContact =
    usableContacts > 0 ? totalAutomatedCost / usableContacts : null;
  const manualCostPerUsableContact =
    usableContacts > 0 ? manualLaborCost / usableContacts : null;

  return {
    inputs: validation.values,
    validation,
    metrics: {
      manualHours,
      automatedHours,
      monthlyTimeSavingsHours,
      manualLaborCost,
      automatedLaborCost,
      grossLaborSavings,
      netMonthlySavings,
      annualNetSavings: netMonthlySavings * 12,
      roiPercent,
      roiStatus,
      usableContacts,
      totalAutomatedCost,
      costPerUsableContact,
      manualCostPerUsableContact,
    },
    flags: {
      hasNegativeSavings: netMonthlySavings < 0,
      hasNegativeTimeSavings: monthlyTimeSavingsHours < 0,
      hasZeroSubscription: subscriptionCost === 0,
      hasZeroUsableContacts: usableContacts === 0,
    },
  };
}

/**
 * Formats a numeric currency value, preserving negative signs cleanly (-$120.00).
 * @param {number | null} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatCurrency(value, decimals = 2) {
  if (value === null || !Number.isFinite(value)) {
    return 'N/A';
  }
  const absFormatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

/**
 * Formats hours/month cleanly.
 * @param {number | null} value
 * @returns {string}
 */
export function formatHours(value) {
  if (value === null || !Number.isFinite(value)) {
    return 'N/A';
  }
  const rounded = Math.round(value * 10) / 10;
  const absFormatted = Math.abs(rounded).toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return rounded < 0 ? `-${absFormatted} hrs` : `${absFormatted} hrs`;
}

/**
 * Formats ROI percentage with explicit handling for zero-subscription edge cases.
 * @param {number | null} roiPercent
 * @param {string} roiStatus
 * @returns {string}
 */
export function formatRoi(roiPercent, roiStatus) {
  if (roiPercent === null) {
    if (roiStatus === 'zero_subscription_positive') {
      return 'Unlimited (No sub cost)';
    }
    if (roiStatus === 'zero_subscription_negative') {
      return 'Negative (No sub cost)';
    }
    return '0% (No sub cost)';
  }
  const rounded = Math.round(roiPercent);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `-${absFormatted}%` : `${absFormatted}%`;
}

/**
 * Builds an AeroLeads CTA URL with standardized UTM tracking parameters.
 * @param {string} baseUrl
 * @param {Record<string, string>} utmParams
 * @returns {string}
 */
export function buildUtmUrl(baseUrl, utmParams = {}) {
  const url = new URL(baseUrl);
  const defaults = {
    utm_source: 'roi_calculator',
    utm_medium: 'free_tool',
    utm_campaign: 'b2b_prospecting_roi',
    utm_content: 'calculator_cta',
  };
  const merged = { ...defaults, ...utmParams };
  for (const [key, val] of Object.entries(merged)) {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      url.searchParams.set(key, String(val).trim());
    }
  }
  return url.toString();
}
