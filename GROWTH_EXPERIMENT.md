# Growth Experiment: B2B Prospecting ROI Calculator

## 1. Hypothesis

**If** AeroLeads provides a transparent, self-serve B2B Prospecting ROI Calculator that lets sales, RevOps, and recruiting teams model their own contact volume, research time, hourly labor cost, tool subscription cost, and contact usability rate, **then** high-intent visitors will engage with the calculator to quantify the cost of manual prospecting and click through to AeroLeads via UTM-tracked CTAs—generating measurable, high-intent product signups without relying on gated PDFs or unverified marketing claims.

## 2. Target Audience

- **Primary**: SDR / BDR Managers, Head of Sales, and Revenue Operations (RevOps) leads at B2B companies evaluating contact-data and prospecting automation tools.
- **Secondary**: Solo founders, growth marketers, and technical recruiters who spend significant weekly hours manually sourcing and verifying business emails and phone numbers.
- **Buying Triggers**: Scaling outbound volume, onboarding new SDRs, auditing outbound unit economics (cost per usable contact), or comparing manual vs. automated workflows.

## 3. Distribution Strategy

1. **Organic Search (SEO)**
   - Target high-intent, bottom/mid-funnel keywords: *B2B prospecting ROI calculator*, *sales prospecting cost calculator*, *cost per usable contact*, and *lead generation ROI*.
   - Implemented via semantic HTML, descriptive `<title>` and `<meta name="description">`, Open Graph / Twitter metadata, and `WebApplication` + `FAQPage` JSON-LD structured data.
2. **Product & Content Cross-Linking**
   - Link from AeroLeads blog posts (outbound prospecting, SDR productivity, email verification) and main navigation/footer resources.
3. **Sales Enablement & Champion Sharing**
   - Account Executives and SDRs can pre-fill prospect-specific scenarios using URL query parameters (`?vol=...&manual=...&auto=...&rate=...&sub=...&usable=...`) and share the link via the built-in **Copy shareable link** button so internal champions can justify tool spend to finance/leadership.
4. **Community & Social Distribution**
   - Share as an ungated, zero-signup-required utility in B2B sales/RevOps newsletters, LinkedIn posts, and outbound sequences.

## 4. Tracking & Instrumentation

- **UTM Parameters** (`buildUtmUrl` in `src/calculator.js`):
  - `utm_source=roi_calculator`
  - `utm_medium=free_tool`
  - `utm_campaign=b2b_prospecting_roi`
  - `utm_content`: `header_logo`, `header_cta`, `primary_cta`, `view_pricing`, `footer_link`
- **Client-Side Events** (`window.dataLayer` & `aeroleads:roi_event` in `src/app.js`):
  - `roi_calculator_engaged` — First input modification in a session.
  - `roi_calculator_reset` — User resets to illustrative defaults.
  - `roi_calculator_share_link` — User copies a shareable scenario URL.
  - `roi_calculator_cta_click` — User clicks an outbound AeroLeads CTA (includes `cta_id`, `utm_content`, and `net_monthly_savings`).

## 5. Success Metrics

> **Note:** Baseline values and targets should be established after deployment using live analytics; no traffic or conversion numbers are fabricated here.

| Metric | Funnel Stage | How Measured |
| :--- | :--- | :--- |
| **Landing Page Sessions** | Acquisition | Pageviews on `/tools/b2b-prospecting-roi-calculator` by source/medium |
| **Calculator Engagement Rate** | Activation | `roi_calculator_engaged` sessions / total landing page sessions |
| **Shareable Link Rate** | Virality / Enablement | `roi_calculator_share_link` events / engaged sessions |
| **CTA Click-Through Rate (CTR)** | Intent / Conversion | `roi_calculator_cta_click` sessions / engaged sessions |
| **Attributed Signups & Paid Upgrades** | Revenue Impact | AeroLeads signups & conversions carrying `utm_source=roi_calculator` |

## 6. Follow-Up Experiment Ideas

1. **Savings-Aware CTA Copy**: Compare static CTA copy against dynamic copy when modeled net savings are positive.
2. **Role Preset Templates**: Test optional illustrative presets (*Solo Founder*, *SDR Team*, *Recruiting*) to reduce time-to-first-interaction.
3. **Export Business Case**: Test an optional CSV/printable summary download to measure champion-sharing behavior.
