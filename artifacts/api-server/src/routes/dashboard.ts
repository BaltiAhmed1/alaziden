import { Router, type IRouter } from "express";
import { db, ordersTable, productsTable, categoriesTable, subscribersTable } from "@workspace/db";
import { count, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { mapOrder } from "../lib/db-mappers";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/stats", requireAuth, async (_req, res): Promise<void> => {
  try {
    const [orderStats, productStats, categoryStats, subscriberStats] = await Promise.all([
      db
        .select({
          totalOrders: count(),
          totalRevenue: sql<string>`COALESCE(SUM(${ordersTable.totalAmount}) FILTER (WHERE ${ordersTable.status} != 'cancelled'), 0)`,
          pendingOrders: sql<number>`count(*) FILTER (WHERE ${ordersTable.status} = 'pending')`,
          confirmedOrders: sql<number>`count(*) FILTER (WHERE ${ordersTable.status} = 'confirmed')`,
          shippedOrders: sql<number>`count(*) FILTER (WHERE ${ordersTable.status} = 'shipped')`,
          deliveredOrders: sql<number>`count(*) FILTER (WHERE ${ordersTable.status} = 'delivered')`,
          cancelledOrders: sql<number>`count(*) FILTER (WHERE ${ordersTable.status} = 'cancelled')`,
        })
        .from(ordersTable),
      db
        .select({
          totalProducts: count(),
          publishedProducts: sql<number>`count(*) FILTER (WHERE ${productsTable.published} = true)`,
          lowStockProducts: sql<number>`count(*) FILTER (WHERE ${productsTable.stock} <= 5)`,
        })
        .from(productsTable),
      db.select({ totalCategories: count() }).from(categoriesTable),
      db.select({ totalSubscribers: count() }).from(subscribersTable),
    ]);

    const s = orderStats[0];
    const p = productStats[0];

    res.json({
      totalOrders: Number(s?.totalOrders ?? 0),
      totalRevenue: Number(s?.totalRevenue ?? 0),
      pendingOrders: Number(s?.pendingOrders ?? 0),
      confirmedOrders: Number(s?.confirmedOrders ?? 0),
      shippedOrders: Number(s?.shippedOrders ?? 0),
      deliveredOrders: Number(s?.deliveredOrders ?? 0),
      cancelledOrders: Number(s?.cancelledOrders ?? 0),
      totalProducts: Number(p?.totalProducts ?? 0),
      publishedProducts: Number(p?.publishedProducts ?? 0),
      lowStockProducts: Number(p?.lowStockProducts ?? 0),
      totalCategories: Number(categoryStats[0]?.totalCategories ?? 0),
      totalSubscribers: Number(subscriberStats[0]?.totalSubscribers ?? 0),
    });
  } catch (err) {
    logger.error({ err }, "Failed to fetch dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/recent-orders", requireAuth, async (_req, res): Promise<void> => {
  try {
    const orders = await db
      .select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.createdAt))
      .limit(10);

    res.json(orders.map(mapOrder));
  } catch (err) {
    logger.error({ err }, "Failed to fetch recent orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
