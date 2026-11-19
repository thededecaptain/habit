import type { Prisma } from "@prisma/client";
import prisma from "../db.server";
import { FREE_PLAN_MONTHLY_ORDERS } from "./billing-plan";

/**
 * The Free plan: up to FREE_PLAN_MONTHLY_ORDERS orders a calendar month
 * (UTC). Every shop's orders are counted, paid or not, one row per month in
 * MonthlyOrderUsage. Past the limit, a Free shop's orders still count and
 * still go on the member's record, but earn no points until the month resets
 * or the shop moves to Standard. Nothing is dropped.
 */

type Tx = Prisma.TransactionClient;

/**
 * How close to the limit a shop has to be before the order job asks Shopify
 * whether it pays. Below this every order earns whatever the plan, so the
 * question never comes up. The headroom covers orders other workers count
 * between that look and the transaction that counts this one.
 */
export const PLAN_CHECK_HEADROOM = 50;

/** 00:00 UTC on the 1st of the month `at` falls in. */
export function usagePeriodStart(at: Date = new Date()) {
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1));
}

/** When the month `at` falls in resets: 00:00 UTC on the next 1st. */
export function nextUsagePeriodStart(at: Date = new Date()) {
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1));
}

/** Puts the shop on Free. A paid subscription still wins while it lasts. */
export async function selectFreePlan(shop: string) {
  const now = new Date();
  await prisma.shopSettings.upsert({
    where: { shop },
    create: { shop, freePlanSelectedAt: now },
    update: { freePlanSelectedAt: now },
  });
}

/** Whether the merchant has picked Free (or was moved onto it). */
export async function hasSelectedFreePlan(shop: string) {
  const settings = await prisma.shopSettings.findUnique({
    where: { shop },
    select: { freePlanSelectedAt: true },
  });
  return Boolean(settings?.freePlanSelectedAt);
}

export type MonthlyUsage = {
  orders: number;
  pausedOrders: number;
  limit: number;
  periodStart: string;
  resetsAt: string;
};

export async function loadMonthlyUsage(shop: string, at: Date = new Date()): Promise<MonthlyUsage> {
  const periodStart = usagePeriodStart(at);
  const row = await prisma.monthlyOrderUsage.findUnique({
    where: { shop_periodStart: { shop, periodStart } },
  });
  return {
    orders: row?.orders ?? 0,
    pausedOrders: row?.pausedOrders ?? 0,
    limit: FREE_PLAN_MONTHLY_ORDERS,
    periodStart: periodStart.toISOString(),
    resetsAt: nextUsagePeriodStart(at).toISOString(),
  };
}

/**
 * The cap for the order about to be counted: FREE_PLAN_MONTHLY_ORDERS when
 * the shop is on Free and near or past it, null when no cap applies. Only
 * asks `hasPaidPlan` (a Shopify call) near the limit.
 *
 * Also creates the month's row, so the transaction that counts the order
 * only has to update it.
 */
export async function freeOrderCap(
  shop: string,
  at: Date,
  hasPaidPlan: () => Promise<boolean>,
): Promise<number | null> {
  await prisma.monthlyOrderUsage.createMany({
    data: [{ shop, periodStart: usagePeriodStart(at) }],
    skipDuplicates: true,
  });
  const { orders } = await loadMonthlyUsage(shop, at);
  if (orders < FREE_PLAN_MONTHLY_ORDERS - PLAN_CHECK_HEADROOM) return null;
  return (await hasPaidPlan()) ? null : FREE_PLAN_MONTHLY_ORDERS;
}

/**
 * Counts one order toward its month, inside the caller's transaction, and
 * says whether it's past `cap`. The update locks the month's row until the
 * transaction ends, so orders counted at the same time each see their own
 * position.
 */
export async function countOrder(tx: Tx, shop: string, at: Date, cap: number | null) {
  const periodStart = usagePeriodStart(at);
  const where = { shop_periodStart: { shop, periodStart } };
  const { orders } = await tx.monthlyOrderUsage.upsert({
    where,
    create: { shop, periodStart, orders: 1 },
    update: { orders: { increment: 1 } },
  });
  const paused = cap != null && orders > cap;
  if (paused) {
    await tx.monthlyOrderUsage.update({ where, data: { pausedOrders: { increment: 1 } } });
  }
  return { orders, paused };
}
