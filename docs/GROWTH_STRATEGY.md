# Growth Measurement Strategy: AeroLeads B2B Prospecting ROI Calculator

## 1. Strategic Objective

Position the B2B Prospecting ROI Calculator as a high-intent, bottom/mid-funnel **free lead-generation tool** that attracts Sales Ops, RevOps, SDR leaders, and recruiters, demonstrates the operational cost of manual prospecting using their own numbers, and converts qualified visitors into AeroLeads signups.

## 2. Funnel & North-Star Metrics

| Funnel Stage | Metric | Definition |
| :--- | :--- | :--- |
| **Acquisition** | Organic & Referral Sessions | Unique sessions landing on `/tools/b2b-prospecting-roi-calculator` |
| **Activation** | Calculator Engagement Rate | `%` of sessions that modify at least one input (`roi_calculator_engaged`) |
| **Sharing / Virality** | Shareable Link Copy Rate | `%` of engaged sessions that click `Copy shareable link` (`roi_calculator_share_link`) |
| **Conversion** | CTA Click-Through Rate (CTR) | `%` of engaged sessions clicking any AeroLeads UTM CTA (`roi_calculator_cta_click`) |
| **Downstream Revenue** | Calculator-Attributed Signups & Paid Conversions | Signups and paid upgrades carrying `utm_source=roi_calculator` in CRM/billing |

## 3. UTM Taxonomy

All outbound links to AeroLeads use `buildUtmUrl` in `src/calculator.js` to enforce consistent attribution:

- `utm_source=roi_calculator`
- `utm_medium=free_tool`
- `utm_campaign=b2b_prospecting_roi`
- `utm_content`:
  - `header_logo` — Top-left brand link
  - `header_cta` — Sticky header "Try AeroLeads" button
  - `primary_cta` — Main results card "Start Free with AeroLeads" button
  - `view_pricing` — Secondary "View Plans & Pricing" button
  - `footer_link` — Footer attribution link

## 4. Client-Side Analytics Event Schema (`window.dataLayer`)

`src/app.js` pushes structured events to `window.dataLayer` (compatible with Google Tag Manager / GA4) and dispatches `aeroleads:roi_event`:

1. `roi_calculator_engaged`
   - Triggered once per session on first input change.
   - Payload: `{ tool: 'b2b_prospecting_roi_calculator', prospecting_volume }`
2. `roi_calculator_reset`
   - Triggered when the user clicks "Reset to example".
3. `roi_calculator_share_link`
   - Triggered when the user copies a shareable scenario URL (useful for tracking champion-to-buyer sharing in B2B deals).
4. `roi_calculator_cta_click`
   - Triggered on header/primary/secondary CTA click.
   - Payload: `{ cta_id, utm_content, net_monthly_savings }` (allows segmenting conversion rate by modeled ROI/savings tier without storing PII).

## 5. SEO & Distribution Plan

- **On-page SEO**: Targets high-intent queries (`B2B prospecting ROI calculator`, `cost per usable contact`, `sales prospecting time savings`) via title, meta description, Open Graph, and `WebApplication` + `FAQPage` JSON-LD schema.
- **Internal Linking**: Link from AeroLeads blog posts on outbound prospecting, SDR productivity, and email verification, plus pricing/product pages.
- **Sales Enablement**: SDRs/AEs can pre-fill `?vol=...&manual=...&auto=...&rate=...&sub=...&usable=...` for prospect calls and share a custom business-case link.

## 6. Experimentation Backlog (A/B Tests)

1. **Dynamic CTA Copy**: Test generic `"Start Free with AeroLeads"` vs. savings-aware CTA copy when `netMonthlySavings > 0`.
2. **Email-Gated PDF/CSV Export**: Test offering an optional "Email me this ROI business case" export (capturing work email as an MQL) vs. direct signup CTA.
3. **Role Presets**: Test adding quick-fill role presets (e.g., *Solo Founder*, *SDR Team*, *Recruiter*) clearly labeled as illustrative templates to increase activation rate.
