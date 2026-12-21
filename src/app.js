import {
  DEFAULT_INPUTS,
  INPUT_CONSTRAINTS,
  buildUtmUrl,
  calculateProspectingRoi,
  formatCurrency,
  formatHours,
  formatRoi,
} from './calculator.js';

const FIELD_KEYS = Object.keys(INPUT_CONSTRAINTS);

const QUERY_PARAM_MAP = {
  prospectingVolume: 'vol',
  manualTimeMinutes: 'manual',
  automationTimeMinutes: 'auto',
  hourlyCost: 'rate',
  subscriptionCost: 'sub',
  usabilityRate: 'usable',
};

function emitAnalyticsEvent(eventName, payload = {}) {
  const eventPayload = {
    event: eventName,
    tool: 'b2b_prospecting_roi_calculator',
    ...payload,
  };
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(eventPayload);
    window.dispatchEvent(new CustomEvent('aeroleads:roi_event', { detail: eventPayload }));
  }
}

function getInitialInputsFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const initial = { ...DEFAULT_INPUTS };
  for (const [key, param] of Object.entries(QUERY_PARAM_MAP)) {
    if (params.has(param)) {
      initial[key] = params.get(param);
    }
  }
  return initial;
}

function readFormInputs() {
  const raw = {};
  for (const key of FIELD_KEYS) {
    const input = document.getElementById(key);
    raw[key] = input ? input.value : DEFAULT_INPUTS[key];
  }
  return raw;
}

function setFormInputs(values) {
  for (const key of FIELD_KEYS) {
    const input = document.getElementById(key);
    const range = document.getElementById(`${key}Range`);
    if (input) input.value = String(values[key]);
    if (range) {
      const clampedForSlider = Math.min(
        Number(range.max),
        Math.max(Number(range.min), Number(values[key]) || 0)
      );
      range.value = String(clampedForSlider);
    }
  }
}

function renderValidationErrors(errors) {
  for (const key of FIELD_KEYS) {
    const input = document.getElementById(key);
    const errorEl = document.getElementById(`${key}-error`);
    const message = errors[key] || '';
    if (errorEl) errorEl.textContent = message;
    if (input) {
      if (message) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.classList.remove('is-invalid');
        input.removeAttribute('aria-invalid');
      }
    }
  }
}

function setCardState(cardEl, state) {
  if (!cardEl) return;
  cardEl.classList.remove('is-positive', 'is-negative');
  if (state === 'positive') cardEl.classList.add('is-positive');
  if (state === 'negative') cardEl.classList.add('is-negative');
}

function renderResults(result) {
  const { inputs, validation, metrics, flags } = result;
  renderValidationErrors(validation.errors);

  // Status alert for key edge cases
  const alertEl = document.getElementById('status-alert');
  if (alertEl) {
    alertEl.className = 'status-alert';
    if (flags.hasNegativeTimeSavings) {
      alertEl.hidden = false;
      alertEl.classList.add('is-negative');
      alertEl.textContent =
        'Automated time per prospect exceeds manual time, resulting in negative time and cost savings.';
    } else if (flags.hasNegativeSavings) {
      alertEl.hidden = false;
      alertEl.classList.add('is-negative');
      alertEl.textContent =
        'Net monthly savings are negative because monthly subscription cost exceeds labor savings at this volume.';
    } else if (flags.hasZeroSubscription) {
      alertEl.hidden = false;
      alertEl.classList.add('is-warning');
      alertEl.textContent =
        'Subscription cost is $0. ROI percentage is reported as Unlimited when net savings are positive.';
    } else if (flags.hasZeroUsableContacts) {
      alertEl.hidden = false;
      alertEl.classList.add('is-warning');
      alertEl.textContent =
        'Usable contacts are 0 (volume or usability rate is 0), so cost per usable contact is N/A.';
    } else {
      alertEl.hidden = true;
      alertEl.textContent = '';
    }
  }

  // KPI 1: Time Savings
  document.getElementById('out-time-savings').textContent = formatHours(
    metrics.monthlyTimeSavingsHours
  );
  document.getElementById('out-time-sub').textContent = `${formatHours(
    metrics.manualHours
  )} manual → ${formatHours(metrics.automatedHours)} automated`;
  setCardState(
    document.getElementById('kpi-time'),
    metrics.monthlyTimeSavingsHours > 0
      ? 'positive'
      : metrics.monthlyTimeSavingsHours < 0
      ? 'negative'
      : 'neutral'
  );

  // KPI 2: Net Monthly Savings
  document.getElementById('out-net-savings').textContent = formatCurrency(
    metrics.netMonthlySavings
  );
  document.getElementById('out-annual-savings').textContent = `${formatCurrency(
    metrics.annualNetSavings
  )} / year projected`;
  setCardState(
    document.getElementById('kpi-net'),
    metrics.netMonthlySavings > 0
      ? 'positive'
      : metrics.netMonthlySavings < 0
      ? 'negative'
      : 'neutral'
  );

  // KPI 3: ROI
  document.getElementById('out-roi').textContent = formatRoi(
    metrics.roiPercent,
    metrics.roiStatus
  );
  document.getElementById('out-roi-sub').textContent = flags.hasZeroSubscription
    ? 'No monthly subscription cost entered'
    : 'Net savings ÷ subscription cost';
  setCardState(
    document.getElementById('kpi-roi'),
    metrics.netMonthlySavings > 0
      ? 'positive'
      : metrics.netMonthlySavings < 0
      ? 'negative'
      : 'neutral'
  );

  // KPI 4: Cost per Usable Contact
  document.getElementById('out-cost-per-usable').textContent = formatCurrency(
    metrics.costPerUsableContact
  );
  const usableRounded = Math.round(metrics.usableContacts).toLocaleString('en-US');
  document.getElementById('out-cpu-sub').textContent =
    metrics.costPerUsableContact === null
      ? 'Requires > 0 usable contacts'
      : `vs. ${formatCurrency(metrics.manualCostPerUsableContact)} manual (${usableRounded} usable contacts)`;

  // Comparison bars
  document.getElementById('out-manual-cost').textContent = formatCurrency(
    metrics.manualLaborCost
  );
  document.getElementById('out-auto-cost').textContent = formatCurrency(
    metrics.totalAutomatedCost
  );
  const maxCost = Math.max(metrics.manualLaborCost, metrics.totalAutomatedCost, 1);
  document.getElementById('bar-manual').style.width = `${Math.round(
    (metrics.manualLaborCost / maxCost) * 100
  )}%`;
  document.getElementById('bar-auto').style.width = `${Math.round(
    (metrics.totalAutomatedCost / maxCost) * 100
  )}%`;

  // Live methodology traces
  document.getElementById('trace-time').textContent = `Current: (${inputs.prospectingVolume.toLocaleString(
    'en-US'
  )} × (${inputs.manualTimeMinutes} − ${inputs.automationTimeMinutes})) ÷ 60 = ${formatHours(
    metrics.monthlyTimeSavingsHours
  )}`;
  document.getElementById('trace-net').textContent = `Current: (${metrics.monthlyTimeSavingsHours.toFixed(
    1
  )} hrs × ${formatCurrency(inputs.hourlyCost)}) − ${formatCurrency(
    inputs.subscriptionCost
  )} = ${formatCurrency(metrics.netMonthlySavings)}`;
  document.getElementById('trace-roi').textContent = flags.hasZeroSubscription
    ? `Current: Subscription cost is $0.00 → ${formatRoi(
        metrics.roiPercent,
        metrics.roiStatus
      )}`
    : `Current: (${formatCurrency(metrics.netMonthlySavings)} ÷ ${formatCurrency(
        inputs.subscriptionCost
      )}) × 100 = ${formatRoi(metrics.roiPercent, metrics.roiStatus)}`;
  document.getElementById('trace-cpu').textContent =
    metrics.costPerUsableContact === null
      ? 'Current: 0 usable contacts → N/A'
      : `Current: ${formatCurrency(metrics.totalAutomatedCost)} ÷ ${usableRounded} usable contacts = ${formatCurrency(
          metrics.costPerUsableContact
        )}`;
}

function init() {
  const initial = getInitialInputsFromUrl();
  setFormInputs(initial);
  renderResults(calculateProspectingRoi(readFormInputs()));

  let hasTrackedInteraction = false;

  const handleUpdate = () => {
    const raw = readFormInputs();
    const result = calculateProspectingRoi(raw);
    renderResults(result);
    if (!hasTrackedInteraction) {
      hasTrackedInteraction = true;
      emitAnalyticsEvent('roi_calculator_engaged', {
        prospecting_volume: result.inputs.prospectingVolume,
      });
    }
  };

  for (const key of FIELD_KEYS) {
    const numberInput = document.getElementById(key);
    const rangeInput = document.getElementById(`${key}Range`);

    if (numberInput) {
      numberInput.addEventListener('input', () => {
        if (rangeInput && numberInput.value !== '') {
          const val = Number(numberInput.value);
          if (Number.isFinite(val)) {
            rangeInput.value = String(
              Math.min(Number(rangeInput.max), Math.max(Number(rangeInput.min), val))
            );
          }
        }
        handleUpdate();
      });
    }

    if (rangeInput) {
      rangeInput.addEventListener('input', () => {
        if (numberInput) {
          numberInput.value = rangeInput.value;
        }
        handleUpdate();
      });
    }
  }

  // Reset button
  const resetBtn = document.getElementById('reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      setFormInputs(DEFAULT_INPUTS);
      renderResults(calculateProspectingRoi(DEFAULT_INPUTS));
      emitAnalyticsEvent('roi_calculator_reset');
    });
  }

  // Copy shareable link
  const copyBtn = document.getElementById('copy-link-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const raw = readFormInputs();
      const url = new URL(window.location.href);
      for (const [key, param] of Object.entries(QUERY_PARAM_MAP)) {
        url.searchParams.set(param, String(raw[key]));
      }
      try {
        await navigator.clipboard.writeText(url.toString());
        copyBtn.textContent = 'Link copied!';
      } catch {
        window.history.replaceState({}, '', url.toString());
        copyBtn.textContent = 'URL updated!';
      }
      emitAnalyticsEvent('roi_calculator_share_link');
      setTimeout(() => {
        copyBtn.textContent = 'Copy shareable link';
      }, 2000);
    });
  }

  // Track UTM CTA clicks
  for (const [id, contentTag] of [
    ['header-cta', 'header_cta'],
    ['primary-cta', 'primary_cta'],
    ['secondary-cta', 'view_pricing'],
  ]) {
    const el = document.getElementById(id);
    if (el) {
      el.href = buildUtmUrl(el.href, { utm_content: contentTag });
      el.addEventListener('click', () => {
        const result = calculateProspectingRoi(readFormInputs());
        emitAnalyticsEvent('roi_calculator_cta_click', {
          cta_id: id,
          utm_content: contentTag,
          net_monthly_savings: Math.round(result.metrics.netMonthlySavings),
        });
      });
    }
  }
}

document.addEventListener('DOMContentLoaded', init);
