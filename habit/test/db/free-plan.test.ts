import { describe, expect, test, vi } from "vitest";
import { awardPointsForOrder } from "../../app/lib/ledger.server";
import {
  PLAN_CHECK_HEADROOM,
  freeOrderCap,
  hasSelectedFreePlan,
  loadMonthlyUsage,
  nextUsagePeriodStart,
  selectFreePlan,
  usagePeriodStart,
} from "../../app/lib/free-plan.server";
import { FREE_PLAN_MONTHLY_ORDERS } from "../../app/lib/billing-plan";
import { ledger, makeSettings, member, prisma } from "../helpers/db";
import { TEST_SHOP as shop } from "../helpers/shopify";

const NOV = new Date("2026-11-19T15:30:00Z");

async function setUsage(orders: number, at = NOV) {
  await prisma.monthlyOrderUsage.upsert({
    where: { shop_periodStart: { shop, periodStart: usagePeriodStart(at) } },
    create: { shop, periodStart: usagePeriodStart(at), orders },
    update: { orders },
  });
}

describe("usage periods", () => {
  test("a period is the calendar month in UTC", () => {
    expect(usagePeriodStart(NOV).toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(nextUsagePeriodStart(NOV).toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(usagePeriodStart(new Date("2026-12-31T23:59:59Z")).toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(nextUsagePeriodStart(new Date("2026-12-31T23:59:59Z")).toISOString()).toBe("2027-01-01T00:00:00.000Z");
    // Defaults to now.
    expect(usagePeriodStart().getTime()).toBeLessThanOrEqual(Date.now());
    expect(nextUsagePeriodStart().getTime()).toBeGreaterThan(Date.now());
  });

  test("usage for a month with no orders is zero", async () => {
    expect(await loadMonthlyUsage(shop, NOV)).toEqual({
      orders: 0,
      pausedOrders: 0,
      limit: 500,
      periodStart: "2026-11-01T00:00:00.000Z",
      resetsAt: "2026-12-01T00:00:00.000Z",
    });
    expect((await loadMonthlyUsage(shop)).limit).toBe(FREE_PLAN_MONTHLY_ORDERS);
  });
});

describe("choosing Free", () => {
  test("is remembered on the shop's settings, creating them if needed", async () => {
    expect(await hasSelectedFreePlan(shop)).toBe(false);
    await selectFreePlan(shop);
    expect(await hasSelectedFreePlan(shop)).toBe(true);
    const settings = await prisma.shopSettings.findUniqueOrThrow({ where: { shop } });
    // Created with the normal defaults.
    expect(Number(settings.pointsPerDollar)).toBe(1);

    await makeSettings({}, "other.myshopify.com");
    expect(await hasSelectedFreePlan("other.myshopify.com")).toBe(false);
    await selectFreePlan("other.myshopify.com");
    expect(await hasSelectedFreePlan("other.myshopify.com")).toBe(true);
  });
});

describe("counting orders", () => {
  test("each order counts once, however often it's delivered", async () => {
    await awardPointsForOrder({ shop, orderId: "1", shopifyCustomerId: "a", subtotalAmount: 10, countedAt: NOV });
    await awardPointsForOrder({ shop, orderId: "1", shopifyCustomerId: "a", subtotalAmount: 10, countedAt: NOV });
    await awardPointsForOrder({ shop, orderId: "2", shopifyCustomerId: "a", subtotalAmount: 10, countedAt: NOV });
    expect((await loadMonthlyUsage(shop, NOV)).orders).toBe(2);
  });

  test("months are counted separately, and other shops don't count", async () => {
    await awardPointsForOrder({ shop, orderId: "1", shopifyCustomerId: "a", subtotalAmount: 10, countedAt: NOV });
    await awardPointsForOrder({ shop, orderId: "2", shopifyCustomerId: "a", subtotalAmount: 10, countedAt: new Date("2026-12-01T00:00:00Z") });
    await awardPointsForOrder({ shop: "other.myshopify.com", orderId: "3", shopifyCustomerId: "a", subtotalAmount: 10, countedAt: NOV });
    expect((await loadMonthlyUsage(shop, NOV)).orders).toBe(1);
    expect((await loadMonthlyUsage(shop, new Date("2026-12-15T00:00:00Z"))).orders).toBe(1);
  });

  test("counts with the current time when no time is given", async () => {
    await awardPointsForOrder({ shop, orderId: "1", shopifyCustomerId: "a", subtotalAmount: 10 });
    expect((await loadMonthlyUsage(shop)).orders).toBe(1);
  });
});

describe("the Free limit", () => {
  test("orders up to the cap earn; past it they're recorded with no points", async () => {
    await setUsage(499);
    await awardPointsForOrder({ shop, orderId: "500th", shopifyCustomerId: "a", subtotalAmount: 40, orderCap: 500, countedAt: NOV });
    await awardPointsForOrder({ shop, orderId: "501st", shopifyCustomerId: "a", subtotalAmount: 60, orderCap: 500, countedAt: NOV });

    const [earned, paused] = await ledger();
    expect(earned).toMatchObject({ orderId: "500th", points: 40, pointsPaused: false });
    expect(paused).toMatchObject({ orderId: "501st", points: 0, pointsPaused: true });
    expect(paused?.description).toBe("No points: past the Free plan's 500 orders this month (subtotal $60.00)");

    // The paused order still counts toward the member's totals (and VIP tier).
    const buyer = await member("a");
    expect(buyer).toMatchObject({ pointsBalance: 40, lifetimeOrders: 2 });
    expect(Number(buyer.lifetimeSpend)).toBe(100);
    expect(await loadMonthlyUsage(shop, NOV)).toMatchObject({ orders: 501, pausedOrders: 1 });
    // No "points earned" event for an order that earned nothing.
    expect(await prisma.notificationOutbox.count({ where: { orderId: "501st" } })).toBe(0);
  });

  test("a redelivered paused order stays paused and isn't counted again", async () => {
    await setUsage(500);
    const first = await awardPointsForOrder({ shop, orderId: "x", shopifyCustomerId: "a", subtotalAmount: 10, orderCap: 500, countedAt: NOV });
    const again = await awardPointsForOrder({ shop, orderId: "x", shopifyCustomerId: "a", subtotalAmount: 10, orderCap: null, countedAt: NOV });
    expect(again.id).toBe(first.id);
    expect(again.pointsPaused).toBe(true);
    expect(await loadMonthlyUsage(shop, NOV)).toMatchObject({ orders: 501, pausedOrders: 1 });
  });

  test("without a cap (Standard, or far from the limit) nothing is paused", async () => {
    await setUsage(900);
    await awardPointsForOrder({ shop, orderId: "1", shopifyCustomerId: "a", subtotalAmount: 10, orderCap: null, countedAt: NOV });
    expect((await ledger())[0]).toMatchObject({ points: 10, pointsPaused: false });
    expect(await loadMonthlyUsage(shop, NOV)).toMatchObject({ orders: 901, pausedOrders: 0 });
  });

  test("orders counted at the same time each get their own place in line", async () => {
    await setUsage(497);
    await Promise.all(
      ["a", "b", "c", "d", "e"].map((customer, i) =>
        awardPointsForOrder({ shop, orderId: `o${i}`, shopifyCustomerId: customer, subtotalAmount: 10, orderCap: 500, countedAt: NOV }),
      ),
    );
    const rows = await ledger();
    expect(rows.filter((row) => row.pointsPaused)).toHaveLength(2);
    expect(rows.filter((row) => !row.pointsPaused)).toHaveLength(3);
    expect(await loadMonthlyUsage(shop, NOV)).toMatchObject({ orders: 502, pausedOrders: 2 });
  });
});

describe("freeOrderCap", () => {
  test("far from the limit, no cap and no question to Shopify", async () => {
    const hasPaidPlan = vi.fn(async () => false);
    expect(await freeOrderCap(shop, NOV, hasPaidPlan)).toBeNull();
    await setUsage(FREE_PLAN_MONTHLY_ORDERS - PLAN_CHECK_HEADROOM - 1);
    expect(await freeOrderCap(shop, NOV, hasPaidPlan)).toBeNull();
    expect(hasPaidPlan).not.toHaveBeenCalled();
    // The month's row exists for the transaction to update.
    expect(await prisma.monthlyOrderUsage.count()).toBe(1);
  });

  test("near or past the limit, Free shops get the cap and paying shops don't", async () => {
    await setUsage(FREE_PLAN_MONTHLY_ORDERS - PLAN_CHECK_HEADROOM);
    expect(await freeOrderCap(shop, NOV, async () => false)).toBe(500);
    expect(await freeOrderCap(shop, NOV, async () => true)).toBeNull();
    await setUsage(800);
    expect(await freeOrderCap(shop, NOV, async () => false)).toBe(500);
  });

  test("a failed plan check fails the job, so the queue retries it", async () => {
    await setUsage(600);
    await expect(freeOrderCap(shop, NOV, async () => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
  });
});
