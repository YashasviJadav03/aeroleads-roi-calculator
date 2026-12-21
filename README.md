# AeroLeads B2B Prospecting ROI Calculator

A responsive, accessible, zero-dependency B2B Prospecting ROI Calculator built as a free lead-generation tool for **AeroLeads**.

> **Disclaimer:** Pre-filled input values in the UI are illustrative examples only. This tool does not assert or invent AeroLeads pricing, customer benchmarks, or guaranteed performance claims.

## Features

- **6 Interactive Inputs** (synced number + range sliders with validation):
  - Monthly prospecting volume (`prospects / mo`)
  - Manual research time per prospect (`minutes`)
  - Automated research time per prospect (`minutes`)
  - Hourly employee cost (`USD / hr`)
  - Monthly subscription cost (`USD / mo`)
  - Contact usability rate (`%`)
- **4 Core Outputs** (updated in real time with `aria-live="polite"`):
  - Monthly time savings (`hrs`)
  - Net monthly savings (`$`) + annual projection
  - Monthly ROI (`%`)
  - Cost per usable contact (`$`) compared against manual cost per usable contact
- **Edge-Case Handling**:
  - `$0` subscription cost avoids division by zero (`Unlimited (No sub cost)` / `Negative (No sub cost)` / `0% (No sub cost)`).
  - Negative net savings and negative time savings are surfaced honestly with clear visual and alert states.
  - Zero prospecting volume or `0%` usability rate returns `N/A` for cost per usable contact.
  - Out-of-range, negative, or non-numeric inputs display inline `role="alert"` errors and clamp safely.
- **SEO & Accessibility**:
  - Canonical tag, Open Graph, Twitter Card, and JSON-LD (`WebApplication` + `FAQPage`) metadata.
  - Semantic landmarks, skip link, explicit `<label>` + `aria-describedby` bindings, keyboard-accessible controls, and `prefers-reduced-motion` support.
- **Lead-Gen CTAs & Shareability**:
  - Standardized UTM-tagged CTAs (`utm_source=roi_calculator`, `utm_medium=free_tool`, `utm_campaign=b2b_prospecting_roi`, `utm_content=...`).
  - Shareable URL state via query parameters (`?vol=...&manual=...&auto=...&rate=...&sub=...&usable=...`).

## Project Structure

```text
aeroleads-roi-calculator/
├── index.html                 # Semantic HTML, SEO metadata, accessible form & methodology
├── styles.css                 # Responsive mobile-first styles & accessible states
├── src/
│   ├── calculator.js          # Pure calculation, validation, formatting, and UTM helpers
│   └── app.js                 # DOM bindings, URL state sync, and dataLayer event hooks
├── tests/
│   └── calculator.test.js     # Node.js unit tests for formulas & edge cases
├── docs/
│   └── GROWTH_STRATEGY.md     # Detailed analytics & UTM taxonomy reference
├── GROWTH_EXPERIMENT.md       # Hypothesis, target audience, distribution & success metrics
├── PROMPTS.md                 # Actual AI prompts used to build this tool
├── vercel.json                # Static deployment & security headers for Vercel
└── package.json
```

## Calculation Methodology

1. **Monthly Time Savings (hours)**:
   $$\text{Time Savings} = \frac{\text{Volume} \times (\text{Manual min} - \text{Automated min})}{60}$$
2. **Net Monthly Savings ($)**:
   $$\text{Net Savings} = (\text{Time Savings} \times \text{Hourly Cost}) - \text{Subscription Cost}$$
3. **ROI (%)**:
   $$\text{ROI} = \begin{cases} \frac{\text{Net Savings}}{\text{Subscription Cost}} \times 100 & \text{if Subscription Cost} > 0 \\ \text{null (reported descriptively)} & \text{if Subscription Cost} = 0 \end{cases}$$
4. **Cost per Usable Contact ($)**:
   $$\text{Cost / Usable} = \frac{(\text{Automated Hours} \times \text{Hourly Cost}) + \text{Subscription Cost}}{\text{Volume} \times (\text{Usability Rate} / 100)}$$

## Running Locally & Running Tests

Requires **Node.js 18+** (verified on Node v22.20.0).

```bash
# Run unit tests
npm test

# Serve locally on http://localhost:3000 (or use any static file server)
npm run serve
```

## Deploying to Vercel

This project is a static ES-module web application with `vercel.json` preconfigured:

1. Import the `aeroleads-roi-calculator` directory into Vercel (Framework Preset: **Other** / static).
2. Leave Build Command empty (or `npm test` to gate deployments on unit tests) and Output Directory as `.`.
3. Deploy — `vercel.json` configures `cleanUrls` and standard security headers.

See [GROWTH_EXPERIMENT.md](./GROWTH_EXPERIMENT.md), [PROMPTS.md](./PROMPTS.md), and [docs/GROWTH_STRATEGY.md](./docs/GROWTH_STRATEGY.md) for experiment design, prompt history, and analytics details.
