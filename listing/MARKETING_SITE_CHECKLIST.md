# Marketing site checklist (gethabitloyalty.com)

The marketing site is **not** in this repo. Update it manually before App Store submission so merchants and reviewers see consistent pricing.

## Must match the live app

- [ ] **Free plan:** $0 for up to 500 orders a month, every feature included; past 500, orders earn no points until the 1st (UTC) — new, not on the site yet
- [x] **Price:** Standard is $49 USD / month (billed every 30 days), unlimited orders — verified on gethabitloyalty.com Aug 2026 (add "unlimited orders")
- [x] **Trial:** 30-day free trial on Standard — verified on gethabitloyalty.com Aug 2026
- [ ] **Positioning:** remove "one flat plan" / "no order-count cliff" wording; Free now has a monthly order limit
- [ ] **Billing:** Charged through Shopify App Pricing; cancel in app Settings
- [ ] **Notifications:** Shopify Flow triggers + optional webhook — add Flow mention to marketing site if desired
- [x] **Support email:** support@gethabitloyalty.com
- [x] **Privacy / terms links:** https://gethabitloyalty.com/privacy and /terms

## Discoverability (search and LLM answer engines)

The docs site (`docs.gethabitloyalty.com`) gets `llms.txt`, `robots.txt`, and `sitemap.xml` from the repo root. The marketing site needs the same, since it is hosted separately:

- [ ] `robots.txt` allows all crawlers (no `Disallow: /`), including GPTBot, ClaudeBot, PerplexityBot, and Google-Extended, and links to the sitemap
- [ ] `sitemap.xml` lists the homepage, pricing, privacy, terms, and any comparison pages
- [ ] `llms.txt` at the site root: one-paragraph description of Habit, pricing, and links to docs and the App Store listing (copy `llms.txt` from the repo root as a starting point)
- [ ] Pricing and features are real HTML text, not images or JS-only content
- [ ] Publish or link a comparison page such as `/compare/habit-vs-smile` (source: `compare/habit-vs-smile.mdx`)
- [ ] Link to the App Store listing and docs from the homepage

## Recommended copy snippets

**Hero subhead:** Points, VIP tiers, and referrals. Free for up to 500 orders a month, then $49/month for unlimited orders.

**Pricing section:** Free — up to 500 orders a month, every feature. Standard — $49/month, unlimited orders, 30-day free trial. No overage fees, cancel anytime in the app.

**Notifications section:** Habit sends loyalty events to Shopify Flow. Connect Klaviyo, Shopify Email, or Slack through Flow, or POST JSON to your own webhook.

## Verify after editing

1. Open gethabitloyalty.com in a private window.
2. Confirm pricing appears on homepage and any pricing page.
3. Click **Install** / App Store link → lands on correct Partner app (`habit-loyalty`).
