import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INPUTS,
  buildUtmUrl,
  calculateProspectingRoi,
  formatCurrency,
  formatHours,
  formatRoi,
  validateInputs,
} from '../src/calculator.js';

function assertApprox(actual, expected, tolerance = 1e-4) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

test('standard positive ROI scenario matches exact formulas', () => {
  const result = calculateProspectingRoi(DEFAULT_INPUTS);
  const { metrics, flags, validation } = result;

  assert.equal(validation.valid, true);
  assert.equal(flags.hasNegativeSavings, false);
  assert.equal(flags.hasZeroSubscription, false);

  // 500 * 12 / 60 = 100 hrs manual; 500 * 2 / 60 = 16.6667 hrs auto
  assertApprox(metrics.manualHours, 100);
  assertApprox(metrics.automatedHours, 16.666667);
  assertApprox(metrics.monthlyTimeSavingsHours, 83.333333);

  // Gross labor savings = 83.333333 * 35 = 2916.6667; Net = 2916.6667 - 49 = 2867.6667
  assertApprox(metrics.grossLaborSavings, 2916.666667);
  assertApprox(metrics.netMonthlySavings, 2867.666667);

  // ROI = (2867.6667 / 49) * 100 = 5852.38%
  assertApprox(metrics.roiPercent, 5852.380952);
  assert.equal(metrics.roiStatus, 'positive');

  // Usable contacts = 500 * 0.85 = 425
  // Total automated cost = (16.6667 * 35) + 49 = 632.3333
  // Cost per usable = 632.3333 / 425 = 1.4878
  assert.equal(metrics.usableContacts, 425);
  assertApprox(metrics.costPerUsableContact, 1.487843);
});

test('zero subscription cost avoids division by zero and reports unlimited positive ROI', () => {
  const result = calculateProspectingRoi({
    ...DEFAULT_INPUTS,
    subscriptionCost: 0,
  });

  assert.equal(result.flags.hasZeroSubscription, true);
  assert.equal(result.metrics.roiPercent, null);
  assert.equal(result.metrics.roiStatus, 'zero_subscription_positive');
  assert.equal(formatRoi(result.metrics.roiPercent, result.metrics.roiStatus), 'Unlimited (No sub cost)');
  assertApprox(result.metrics.netMonthlySavings, 2916.666667);
});

test('negative savings when subscription cost exceeds labor savings', () => {
  const result = calculateProspectingRoi({
    prospectingVolume: 20,
    manualTimeMinutes: 10,
    automationTimeMinutes: 4,
    hourlyCost: 30,
    subscriptionCost: 150,
    usabilityRate: 80,
  });

  // Time saved = 20 * 6 / 60 = 2 hrs -> $60 labor savings -> $60 - $150 = -$90 net
  assertApprox(result.metrics.monthlyTimeSavingsHours, 2);
  assertApprox(result.metrics.netMonthlySavings, -90);
  assertApprox(result.metrics.roiPercent, -60);
  assert.equal(result.metrics.roiStatus, 'negative');
  assert.equal(result.flags.hasNegativeSavings, true);
  assert.equal(result.flags.hasNegativeTimeSavings, false);
  assert.equal(formatCurrency(result.metrics.netMonthlySavings), '-$90.00');
  assert.equal(formatRoi(result.metrics.roiPercent, result.metrics.roiStatus), '-60%');
});

test('negative time savings when automation is slower than manual research', () => {
  const result = calculateProspectingRoi({
    prospectingVolume: 60,
    manualTimeMinutes: 5,
    automationTimeMinutes: 10,
    hourlyCost: 40,
    subscriptionCost: 0,
    usabilityRate: 100,
  });

  // Time saved = -5 hrs; Net savings = -200
  assertApprox(result.metrics.monthlyTimeSavingsHours, -5);
  assertApprox(result.metrics.netMonthlySavings, -200);
  assert.equal(result.flags.hasNegativeTimeSavings, true);
  assert.equal(result.flags.hasNegativeSavings, true);
  assert.equal(result.metrics.roiStatus, 'zero_subscription_negative');
  assert.equal(formatHours(result.metrics.monthlyTimeSavingsHours), '-5.0 hrs');
});

test('zero prospecting volume and zero usability rate handle cost per usable contact cleanly', () => {
  const zeroVol = calculateProspectingRoi({
    ...DEFAULT_INPUTS,
    prospectingVolume: 0,
  });
  assert.equal(zeroVol.flags.hasZeroUsableContacts, true);
  assert.equal(zeroVol.metrics.costPerUsableContact, null);
  assert.equal(formatCurrency(zeroVol.metrics.costPerUsableContact), 'N/A');
  assertApprox(zeroVol.metrics.netMonthlySavings, -49);

  const zeroUsability = calculateProspectingRoi({
    ...DEFAULT_INPUTS,
    usabilityRate: 0,
  });
  assert.equal(zeroUsability.flags.hasZeroUsableContacts, true);
  assert.equal(zeroUsability.metrics.costPerUsableContact, null);
});

test('validateInputs rejects negative, non-numeric, and out-of-range values', () => {
  const validation = validateInputs({
    prospectingVolume: -10,
    manualTimeMinutes: 'abc',
    automationTimeMinutes: '',
    hourlyCost: 5000,
    subscriptionCost: 49,
    usabilityRate: 120,
  });

  assert.equal(validation.valid, false);
  assert.ok(validation.errors.prospectingVolume);
  assert.ok(validation.errors.manualTimeMinutes);
  assert.ok(validation.errors.automationTimeMinutes);
  assert.ok(validation.errors.hourlyCost);
  assert.equal(validation.errors.subscriptionCost, undefined);
  assert.ok(validation.errors.usabilityRate);

  // Clamped/safe fallback values
  assert.equal(validation.values.prospectingVolume, 0);
  assert.equal(validation.values.hourlyCost, 1000);
  assert.equal(validation.values.usabilityRate, 100);
});

test('buildUtmUrl appends standardized UTM parameters without clobbering base URL', () => {
  const url = buildUtmUrl('https://aeroleads.com/signup', {
    utm_content: 'hero_cta',
  });
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://aeroleads.com');
  assert.equal(parsed.pathname, '/signup');
  assert.equal(parsed.searchParams.get('utm_source'), 'roi_calculator');
  assert.equal(parsed.searchParams.get('utm_medium'), 'free_tool');
  assert.equal(parsed.searchParams.get('utm_campaign'), 'b2b_prospecting_roi');
  assert.equal(parsed.searchParams.get('utm_content'), 'hero_cta');
});
