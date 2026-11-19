import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  FREE_PLAN_MONTHLY_ORDERS,
  STANDARD_PLAN_AMOUNT,
  STANDARD_PLAN_TRIAL_DAYS,
  captureWelcomePlanHandle,
  findPaidAccess,
  hasSelectedFreePlan,
  loadMonthlyUsage,
  loadShopBillingContext,
  planSelectionUrl,
  requestStandardSubscription,
  selectFreePlan,
  shouldUseHostedPlanPage,
} from "../lib/billing.server";
import { docsHref } from "../lib/brand";
import { parseRequestUrl } from "../lib/request-url.server";
import { SupportFooter } from "../components/support-footer";
import { UsageBar, formatResetDate, usageSummary } from "../components/plan-usage";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, billing, redirect, session } = await authenticate.admin(request);
  await captureWelcomePlanHandle(request, session.shop);
  let access: Awaited<ReturnType<typeof findPaidAccess>> = null;
  try {
    const shopContext = await loadShopBillingContext(admin, session.shop);
    access = await findPaidAccess(billing, shopContext, admin);
  } catch (error) {
    // Shopify unreachable after retries: show the plan page instead of a 500.
    console.warn(`Could not load billing status for ${session.shop}`, error);
  }

  const url = parseRequestUrl(request);
  const cancelled = url.searchParams.get("cancelled") === "1";

  if (access && !cancelled) {
    throw redirect("/app");
  }

  if (shouldUseHostedPlanPage()) {
    throw redirect(planSelectionUrl(session.shop), { target: "_top" });
  }

  const onFreePlan = !access && (await hasSelectedFreePlan(session.shop));

  return {
    cancelled,
    amount: STANDARD_PLAN_AMOUNT,
    trialDays: STANDARD_PLAN_TRIAL_DAYS,
    freeOrderLimit: FREE_PLAN_MONTHLY_ORDERS,
    onFreePlan,
    usage: onFreePlan ? await loadMonthlyUsage(session.shop) : null,
    // Only after the real app handle is live and SHOPIFY_APP_PRICING is on.
    // /charges/habit 404s (handle is taken) and dumps merchants on Apps.
    showHostedPlan: shouldUseHostedPlanPage(),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();
  if (formData.get("intent") === "hosted-plans") {
    const { redirect, session } = await authenticate.admin(request);
    throw redirect(planSelectionUrl(session.shop), { target: "_top" });
  }
  if (formData.get("intent") === "choose-free") {
    // Free has no Shopify charge to approve: the app records the choice.
    const { redirect, session } = await authenticate.admin(request);
    await selectFreePlan(session.shop);
    throw redirect("/app");
  }
  await requestStandardSubscription(request);
};

export default function Billing() {
  const { cancelled, amount, trialDays, freeOrderLimit, onFreePlan, usage, showHostedPlan } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const submitting = fetcher.state !== "idle";
  const limit = freeOrderLimit.toLocaleString();

  return (
    <s-page heading="Choose your plan">
      {cancelled ? (
        <s-banner heading="Subscription cancelled" tone="info" dismissible>
          Your Habit subscription is cancelled. Stay on Free, or start a new
          trial whenever you are ready.
        </s-banner>
      ) : null}

      <s-section heading="Free">
        <s-stack direction="block" gap="base">
          <s-stack direction="inline" gap="small-200" alignItems="center">
            <s-text type="strong">$0 · up to {limit} orders a month</s-text>
            {onFreePlan ? <s-badge tone="success">Current plan</s-badge> : null}
          </s-stack>
          <s-paragraph>
            Everything in Habit for stores with up to {limit} orders a month.
            Past that, orders still count and stay on each member's record, but
            earn no points until the 1st of the next month.
          </s-paragraph>
          <s-unordered-list>
            <s-list-item>Up to {limit} orders a month</s-list-item>
            <s-list-item>Points, VIP tiers, and referrals</s-list-item>
            <s-list-item>Automatic refund clawback</s-list-item>
            <s-list-item>Referral fraud protection</s-list-item>
          </s-unordered-list>
          {usage ? (
            <s-stack direction="block" gap="small-200">
              <s-text>{usageSummary(usage)}</s-text>
              <UsageBar usage={usage} />
              <s-text color="subdued">Resets {formatResetDate(usage.resetsAt)}.</s-text>
            </s-stack>
          ) : null}
          {onFreePlan ? null : (
            <s-stack direction="inline" gap="small-200">
              <s-button
                loading={submitting}
                onClick={() => fetcher.submit({ intent: "choose-free" }, { method: "POST" })}
              >
                Start on Free
              </s-button>
            </s-stack>
          )}
        </s-stack>
      </s-section>

      <s-section heading="Standard">
        <s-stack direction="block" gap="base">
          <s-text type="strong">${amount}/month · unlimited orders</s-text>
          <s-paragraph>
            Points, VIP tiers, and referrals with no order limit. Cancel in one
            click from Settings and you move back to Free.
          </s-paragraph>
          <s-unordered-list>
            <s-list-item>Unlimited customers and orders</s-list-item>
            <s-list-item>Automatic refund clawback</s-list-item>
            <s-list-item>Referral fraud protection</s-list-item>
            <s-list-item>Theme app extension install</s-list-item>
            <s-list-item>One-click cancel in the app</s-list-item>
          </s-unordered-list>
          <s-stack direction="inline" gap="small-200" alignItems="center">
            <s-button
              variant="primary"
              loading={submitting}
              onClick={() => fetcher.submit({}, { method: "POST" })}
            >
              Start {trialDays}-day free trial
            </s-button>
            {showHostedPlan ? (
              <s-button
                loading={submitting}
                onClick={() =>
                  fetcher.submit(
                    { intent: "hosted-plans" },
                    { method: "POST" },
                  )
                }
              >
                Open Shopify plan page
              </s-button>
            ) : null}
          </s-stack>
          <s-paragraph color="subdued">
            {trialDays}-day free trial. You will not be charged until the trial
            ends. Cancel anytime from Settings.{" "}
            <s-link href={docsHref("billing")} target="_blank">
              Billing help
            </s-link>
          </s-paragraph>
        </s-stack>
      </s-section>

      <s-section>
        <SupportFooter />
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
