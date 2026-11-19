-- AlterTable
ALTER TABLE "ShopSettings" ADD COLUMN     "freePlanSelectedAt" TIMESTAMP(3);

-- Shops installed before the Free plan existed move onto it when they have
-- no paid subscription, instead of seeing the plan page. Paying shops and
-- trials keep Standard: a subscription always wins over this flag.
UPDATE "ShopSettings" SET "freePlanSelectedAt" = CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "PointTransaction" ADD COLUMN     "pointsPaused" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
-- Counting starts when this ships: orders from earlier in the month don't
-- count, so no shop finds its points paused on the day of the release.
CREATE TABLE "MonthlyOrderUsage" (
    "shop" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "orders" INTEGER NOT NULL DEFAULT 0,
    "pausedOrders" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyOrderUsage_pkey" PRIMARY KEY ("shop","periodStart")
);
