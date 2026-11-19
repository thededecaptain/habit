# Habit — App Store listing copy

Use this text in the **Partner Dashboard → Apps → Habit → Distribution → App listing**. Keep pricing and trial language identical on [gethabitloyalty.com](https://gethabitloyalty.com) (see `MARKETING_SITE_CHECKLIST.md`).

## App name

Habit

## Tagline (≤ 60 chars)

Loyalty points, VIP tiers, and referrals — free to start.

## Pricing (App Pricing / Managed Pricing)

| Plan | Price | Trial | Orders |
| --- | --- | --- | --- |
| Free | **$0** | — | Up to **500 orders a month** |
| Standard | **$49 USD** every **30 days** | **30-day** free trial | **Unlimited** |

- Both plans include every feature. The only difference is the order limit.
- Free counts paid orders from customers (guest checkouts don't count) per calendar month, resetting on the 1st (UTC). Past 500, orders are still recorded on each member but earn no points until the month resets or the store upgrades.
- No usage meter and no overage charges: Habit never bills for orders past the limit.
- Merchants cancel Standard from **Settings** inside the app (no email required) and move back to Free.

**Plan cards for the listing form:**

- **Free** — Up to 500 orders a month · Points, VIP tiers, and referrals · Refund clawback · Referral fraud protection
- **Standard** — $49/month · Unlimited orders · Everything in Free · 30-day free trial

## Short description

Points, VIP tiers, and referrals in one loyalty program. Customers earn on every order, redeem at checkout, and refer friends. Free for up to 500 orders a month; $49/month for unlimited orders, with a 30-day trial.

## Detailed description

**Habit** is a loyalty and rewards app built for Shopify merchants who want points, VIP tiers, and referrals without juggling multiple apps or surprise fees.

**Earn on every purchase** — Members earn points on order subtotal. You control the earn rate, redemption value, and whether tax/shipping count toward earn.

**VIP tiers that stick** — Set spend- or order-based tiers with earn multipliers. Once a customer reaches a tier, they keep it — no demotion surprises.

**Referrals in the same ledger** — Refer-a-friend codes, welcome bonuses, and purchase earn all live in one balance. Built-in velocity alerts help you spot abnormal code generation.

**Redeem at checkout** — A checkout UI extension lets logged-in members apply points as a discount. A Shopify Function enforces redemption rules server-side.

**Storefront ready** — Theme app extension blocks for balance display and redeem, plus a customer account extension for members.

**Notifications your way** — Habit emits events to **Shopify Flow** (points earned, tier upgrades, referrals, expiry, and more). Connect Flow to Klaviyo, Shopify Email, Slack, or any Flow-compatible app. Optionally set a **webhook URL** in Settings for your own automation.

**Free to start, simple to grow** — Free for up to 500 orders a month with every feature included. Standard is $49/month for unlimited orders, after a 30-day trial. No overage fees. Cancel anytime from Settings.

## Key features (bullets for listing form)

- Points on purchase with configurable earn and redeem rates
- VIP tiers with permanent tier status and earn multipliers
- Refer-a-friend with code limits and shop-wide velocity alerts
- Checkout redemption via UI extension + Shopify Function
- Theme widget and customer account balance
- Shopify Flow triggers for loyalty events
- Optional merchant webhook for custom integrations
- Free plan for up to 500 orders a month
- Self-serve subscription cancel in app
- GDPR webhooks (customer/shop data request and redact)

## What Habit does **not** include

- Built-in email or SMS campaigns (use Shopify Flow + your email app)
- Klaviyo API key field (use Flow → Klaviyo instead)
- POS integration
- Multi-currency earn rules beyond Shopify's order currency

## Demo / review notes for Shopify

**Test store:** Provide a dev store with the app installed, on Free or with the Standard trial active, and at least one test customer with points.

**Flow:** Flow triggers require a store plan that includes Shopify Flow (Advanced/Plus). Reviewers can verify loyalty logic without Flow; webhook URL in Settings is an alternative notification path.

**Billing:** On first open, Shopify's plan page offers Free (up to 500 orders a month) and Standard ($49/30 days with a 30-day trial). Both are free to select on development stores (Standard has **Free for partners and developers** checked in Partner Dashboard → Pricing). Either unlocks every screen. A Free store sees its monthly order usage on Home and in Settings, with an upgrade button.

**Privacy:** https://gethabitloyalty.com/privacy  
**Terms:** https://gethabitloyalty.com/terms  
**Support:** support@gethabitloyalty.com

## Screenshots

Assets in repo root `listing-assets/` (1600×900):

1. Dashboard / Home
2. VIP tiers
3. Points & referrals

Upload PNG/JPG versions to Partner Dashboard. Ensure screenshots show current UI (Flow notifications section, not legacy Klaviyo fields).
