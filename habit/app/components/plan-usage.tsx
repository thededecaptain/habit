/** This month's orders against the Free plan's limit (see lib/free-plan.server). */
export type PlanUsage = {
  orders: number;
  pausedOrders: number;
  limit: number;
  resetsAt: string;
};

/** From this share of the limit on, Free shops see a heads-up banner. */
const WARN_AT = 0.8;

/** The month resets at 00:00 UTC, so show the date in UTC too ("December 1"). */
export function formatResetDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function usageSummary(usage: PlanUsage) {
  return `${usage.orders.toLocaleString()} of ${usage.limit.toLocaleString()} orders this month`;
}

/** Free shops near or past the limit: what's happening, and the way out. */
export function PlanUsageBanner({ usage }: { usage: PlanUsage | null | undefined }) {
  if (!usage) return null;
  const resets = formatResetDate(usage.resetsAt);

  if (usage.orders >= usage.limit) {
    const paused =
      usage.pausedOrders === 1
        ? "1 order since then earned no points."
        : usage.pausedOrders > 1
          ? `${usage.pausedOrders.toLocaleString()} orders since then earned no points.`
          : "New orders won't earn points.";
    return (
      <s-banner heading={`Points are paused until ${resets}`} tone="critical">
        <s-stack direction="block" gap="small-200">
          <s-paragraph>
            {`The Free plan covers ${usage.limit.toLocaleString()} orders a month, and this month's are used up. ${paused}`}{" "}
            Orders are still recorded on each member, and redemptions and refunds still
            work. Upgrade to Standard and new orders earn points again right away.
          </s-paragraph>
          <s-stack direction="inline" gap="small-200">
            <s-button variant="primary" href="/app/billing">
              Upgrade to Standard
            </s-button>
          </s-stack>
        </s-stack>
      </s-banner>
    );
  }

  if (usage.orders >= usage.limit * WARN_AT) {
    return (
      <s-banner heading={`${usageSummary(usage)} on the Free plan`} tone="warning">
        <s-stack direction="block" gap="small-200">
          <s-paragraph>
            Past {usage.limit.toLocaleString()}, new orders stop earning points until{" "}
            {resets}. Standard has no order limit.
          </s-paragraph>
          <s-link href="/app/billing">Upgrade to Standard</s-link>
        </s-stack>
      </s-banner>
    );
  }

  return null;
}

/** A plain bar: the summary text next to it carries the numbers. */
export function UsageBar({ usage }: { usage: PlanUsage }) {
  const percent = Math.min(100, Math.round((usage.orders / usage.limit) * 100));
  return (
    <s-box
      background="subdued"
      borderRadius="base"
      blockSize="8px"
      overflow="hidden"
      accessibilityVisibility="hidden"
    >
      <s-box background="strong" blockSize="8px" inlineSize={`${percent}%`} />
    </s-box>
  );
}

/** The home page card for Free shops: usage against the limit, and upgrade. */
export function PlanUsageSection({ usage }: { usage: PlanUsage | null | undefined }) {
  if (!usage) return null;
  const full = usage.orders >= usage.limit;
  return (
    <s-section heading="Free plan">
      <s-grid
        gridTemplateColumns="@container (inline-size <= 480px) 1fr, 1fr auto"
        gap="base"
        alignItems="center"
      >
        <s-stack direction="block" gap="small-200">
          <s-text type="strong">{usageSummary(usage)}</s-text>
          <UsageBar usage={usage} />
          <s-text color="subdued">
            Resets {formatResetDate(usage.resetsAt)}. Standard has no order limit.
          </s-text>
        </s-stack>
        <s-button href="/app/billing" variant={full ? "primary" : "secondary"}>
          Upgrade to Standard
        </s-button>
      </s-grid>
    </s-section>
  );
}
