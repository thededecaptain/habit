# Environment variables

## Required (production)

| Variable | Description |
| --- | --- |
| `SHOPIFY_API_KEY` | Partner app client ID |
| `SHOPIFY_API_SECRET` | Partner app secret |
| `SCOPES` | OAuth scopes (see `shopify.app.toml`) |
| `SHOPIFY_APP_URL` | Public app URL, e.g. `https://habit-production-9257.up.railway.app` |
| `DATABASE_URL` | Postgres connection string |
| `CRON_SECRET` | Bearer token for `/internal/jobs` (Railway cron) |

## Billing

| Variable | Description |
| --- | --- |
| `SHOPIFY_APP_PRICING` | Set to `true` when App Pricing is enabled in Partner Dashboard |
| `SHOPIFY_APP_HANDLE` | App handle for plan URLs (default: `habit-loyalty`) |
| `SHOPIFY_STANDARD_PLAN_HANDLE` | Standard's plan handle in Partner Dashboard Pricing (default: `standard`) |
| `SHOPIFY_FREE_PLAN_HANDLE` | Free's plan handle in Partner Dashboard Pricing (default: `free`). App Pricing only: with the Billing API, the app records the Free choice itself, since Shopify has no $0 subscription. |

The Free plan's 500-orders-a-month limit is enforced by the app, not billed: orders are counted per shop per calendar month (UTC) in `MonthlyOrderUsage`, and past the limit a Free shop's orders earn no points. See `app/lib/free-plan.server.ts`.

## Observability (optional)

| Variable | Description |
| --- | --- |
| `SENTRY_DSN` | Sentry project DSN — enables server error capture when set |
| `RAILWAY_ENVIRONMENT_NAME` | Used as Sentry `environment` on Railway |
| `RAILWAY_GIT_COMMIT_SHA` | Attached as Sentry `release` when deployed |

Create a free Sentry project (Node.js), copy the DSN, and add it to Railway → habit service → Variables.

## Admin API IP allowlist

Shopify blocks Admin API calls that don't come from an allowlisted network ([Dev Dashboard → Habit → Settings → IP allowlist](https://dev.shopify.com/dashboard/231517345/apps/412113207297/settings/ip_restrictions); the Habit app whose client ID matches `shopify.app.toml`, not the older Habit in the other organization). Enforcement is on and allows only **AS400940** (Railway's network), because the Railway workspace is on the Hobby plan and can't have static outbound IPs.

- Every Admin API call comes from the `habit` service. The cron services only `curl` it, and CI and the production monitor never call the Admin API.
- If you move off Railway, update the allowlist **before** you switch, or every Admin API call will fail with a 403.
- If you upgrade to Railway Pro, run `railway outbound-network static-ip enable --service habit`, redeploy, add the three IPs, then remove AS400940. Static IPs change if you move the service to another region.

## Smoke tests

```bash
HABIT_URL=https://habit-production-9257.up.railway.app npm run smoke
```

Checks `/health` (DB ping) and the public landing page.
