export const STANDARD_PLAN = "Standard";
export const STANDARD_PLAN_AMOUNT = 49;
export const STANDARD_PLAN_CURRENCY = "USD";
export const STANDARD_PLAN_TRIAL_DAYS = 30;

/** App Store / hosted plan-page handle. Override with SHOPIFY_APP_HANDLE. */
export const APP_HANDLE = process.env.SHOPIFY_APP_HANDLE || "habit-loyalty";

/** Draft / public plan handle in Partner Dashboard Pricing. */
export const STANDARD_PLAN_HANDLE =
  process.env.SHOPIFY_STANDARD_PLAN_HANDLE || "standard";

/**
 * Free covers this many orders each calendar month (UTC). Past it, orders
 * still count but earn no points until the month resets or the shop moves to
 * Standard. Shopify has no $0 Billing API subscription, so the app tracks
 * the Free plan itself (ShopSettings.freePlanSelectedAt).
 */
export const FREE_PLAN = "Free";
export const FREE_PLAN_MONTHLY_ORDERS = 500;

/** Free plan handle in Partner Dashboard Pricing (App Pricing only). */
export const FREE_PLAN_HANDLE = process.env.SHOPIFY_FREE_PLAN_HANDLE || "free";

export function isFreePlanHandle(handle: string | null | undefined) {
  return handle?.trim().toLowerCase() === FREE_PLAN_HANDLE.toLowerCase();
}

/**
 * Standard is a flat $49 / 30-day subscription, and Free's order limit is
 * enforced by the app, not billed. There is no usage meter. Do not send App
 * Events or Billing API usage records — App Pricing would have nothing to
 * bill from them.
 */
export const USAGE_BILLING_ENABLED = false;

export function trialEndsAt(createdAt: string, trialDays: number) {
  const end = new Date(createdAt);
  end.setUTCDate(end.getUTCDate() + trialDays);
  return end;
}
