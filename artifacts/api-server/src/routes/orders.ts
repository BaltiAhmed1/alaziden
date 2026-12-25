import { Router, type IRouter } from "express";
import { db, ordersTable, orderItemsTable, productsTable } from "@workspace/db";
import type { ProductVariant } from "@workspace/db";
import { eq, desc, ilike, or, inArray, and, type SQL } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { mapOrder, mapOrderItem } from "../lib/db-mappers";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const VALID_STATUSES = new Set(["pending", "confirmed", "shipped", "delivered", "cancelled"]);

type RequestedOrderItem = {
  productId: number;
  quantity: number;
  size?: string;
  color?: string;
};

function parseId(raw: unknown): number | null {
  const id = parseInt(String(raw), 10);
  return !Number.isNaN(id) && id > 0 ? id : null;
}

function findVariantIndex(
  variants: ProductVariant[],
  size?: string | null,
  color?: string | null
): number {
  const normSize = (size ?? "").trim().toLowerCase();
  const normColor = (color ?? "").trim().toLowerCase();
  return variants.findIndex(
    (v) =>
      v.size.trim().toLowerCase() === normSize &&
      v.color.trim().toLowerCase() === normColor
  );
}

/**
 * GET /api/orders — Admin order list with search & status filtering
 */
router.get("/", requireAuth, async (req, res): Promise<void> => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status.trim().toLowerCase() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const conditions: SQL[] = [];

    if (status && status !== "all") {
      conditions.push(eq(ordersTable.status, status));
    }

    if (search) {
      const numericId = parseInt(search.replace(/^#/, ""), 10);
      const searchConds: SQL[] = [
        ilike(ordersTable.customerName, `%${search}%`),
        ilike(ordersTable.phone, `%${search}%`),
        ilike(ordersTable.governorate, `%${search}%`),
        ilike(ordersTable.city, `%${search}%`),
      ];
      if (!Number.isNaN(numericId) && numericId > 0) {
        searchConds.push(eq(ordersTable.id, numericId));
      }
      conditions.push(or(...searchConds)!);
    }

    const orders = await db
      .select()
      .from(ordersTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(ordersTable.createdAt));

    res.json(orders.map(mapOrder));
  } catch (err) {
    logger.error({ err }, "Failed to list orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /api/orders — Public COD checkout with transactional variant stock validation & decrement
 */
router.post("/", async (req, res): Promise<void> => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
    const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
    const phone = rawPhone.replace(/[\s\-()]/g, "");
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const governorate = typeof body.governorate === "string" ? body.governorate.trim().slice(0, 80) : "";
    const city = typeof body.city === "string" ? body.city.trim().slice(0, 80) : "";
    const deliveryNotes = typeof body.deliveryNotes === "string" ? body.deliveryNotes.trim().slice(0, 500) : "";
    const paymentMethod = "cod";

    if (customerName.length < 2 || customerName.length > 120) {
      res.status(400).json({ error: "Full name is required." });
      return;
    }
    if (!/^\+?\d{8,15}$/.test(phone)) {
      res.status(400).json({ error: "Please enter a valid phone number (at least 8 digits)." });
      return;
    }
    if (address.length < 4 || address.length > 500) {
      res.status(400).json({ error: "Delivery address is required." });
      return;
    }

    const requestedItems: RequestedOrderItem[] = [];
    if (Array.isArray(body.items) && body.items.length > 0) {
      for (const rawItem of body.items.slice(0, 50)) {
        if (!rawItem || typeof rawItem !== "object") continue;
        const it = rawItem as Record<string, unknown>;
        const productId = parseId(it.productId);
        const quantity = Math.floor(Number(it.quantity));
        if (!productId || Number.isNaN(quantity) || quantity < 1 || quantity > 50) {
          res.status(400).json({ error: "Invalid cart item or quantity." });
          return;
        }
        requestedItems.push({
          productId,
          quantity,
          size: typeof it.size === "string" ? it.size.trim().slice(0, 40) : undefined,
          color: typeof it.color === "string" ? it.color.trim().slice(0, 40) : undefined,
        });
      }
    } else if (body.productId !== undefined) {
      const productId = parseId(body.productId);
      const quantity = Math.floor(Number(body.quantity ?? 1));
      if (!productId || Number.isNaN(quantity) || quantity < 1 || quantity > 50) {
        res.status(400).json({ error: "Invalid product or quantity." });
        return;
      }
      requestedItems.push({ productId, quantity });
    }

    if (requestedItems.length === 0) {
      res.status(400).json({ error: "Your cart is empty." });
      return;
    }

    const productIds: number[] = Array.from(new Set(requestedItems.map((i) => i.productId)));

    const createdOrder = await db.transaction(async (tx) => {
      const products = await tx
        .select()
        .from(productsTable)
        .where(inArray(productsTable.id, productIds));

      const productMap = new Map(
        products.map((p) => [
          p.id,
          {
            ...p,
            variants: Array.isArray(p.variants) ? p.variants.map((v) => ({ ...v })) : [],
          },
        ])
      );

      const normalizedItems: {
        productId: number;
        productName: string;
        quantity: number;
        unitPrice: number;
        size: string | null;
        color: string | null;
      }[] = [];

      const modifiedProductIds = new Set<number>();

      for (const item of requestedItems) {
        const product = productMap.get(item.productId);
        if (!product || !product.published) {
          throw Object.assign(
            new Error("One of the selected items is no longer available."),
            { status: 404 }
          );
        }

        const size = item.size?.trim() || null;
        const color = item.color?.trim() || null;

        if (product.variants.length > 0) {
          const idx = findVariantIndex(product.variants, size, color);
          if (idx === -1) {
            const label = [size, color].filter(Boolean).join(" / ") || "selected option";
            throw Object.assign(
              new Error(`"${product.name}" (${label}) is currently unavailable.`),
              { status: 400 }
            );
          }
          const variant = product.variants[idx];
          if (item.quantity > variant.stock) {
            const label = [variant.size, variant.color].filter(Boolean).join(" / ");
            throw Object.assign(
              new Error(
                variant.stock === 0
                  ? `"${product.name}" (${label}) is sold out.`
                  : `Only ${variant.stock} left in stock for "${product.name}" (${label}).`
              ),
              { status: 400 }
            );
          }
          variant.stock -= item.quantity;
          product.stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
          modifiedProductIds.add(product.id);
        } else {
          if (item.quantity > product.stock) {
            throw Object.assign(
              new Error(
                product.stock === 0
                  ? `"${product.name}" is sold out.`
                  : `Only ${product.stock} left in stock for "${product.name}".`
              ),
              { status: 400 }
            );
          }
          product.stock -= item.quantity;
          modifiedProductIds.add(product.id);
        }

        normalizedItems.push({
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitPrice: Number(product.price),
          size,
          color,
        });
      }

      const totalAmount = normalizedItems.reduce(
        (sum, i) => sum + i.unitPrice * i.quantity,
        0
      );

      for (const pid of modifiedProductIds) {
        const updatedProd = productMap.get(pid)!;
        await tx
          .update(productsTable)
          .set({
            stock: Math.max(0, updatedProd.stock),
            variants: updatedProd.variants,
          })
          .where(eq(productsTable.id, pid));
      }

      const [order] = await tx
        .insert(ordersTable)
        .values({
          customerName,
          phone,
          address,
          governorate: governorate || null,
          city: city || null,
          deliveryNotes: deliveryNotes || null,
          paymentMethod,
          totalAmount: totalAmount.toFixed(2),
          status: "pending",
        })
        .returning();

      await tx.insert(orderItemsTable).values(
        normalizedItems.map((i) => ({
          orderId: order.id,
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice.toFixed(2),
          size: i.size,
          color: i.color,
        }))
      );

      return order;
    });

    res.status(201).json(mapOrder(createdOrder));
  } catch (err: any) {
    if (err?.status && err.status < 500) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    logger.error({ err }, "Order creation failed");
    res.status(500).json({ error: "Unable to place your order right now. Please try again." });
  }
});

/**
 * GET /api/orders/:id — Public confirmation lookup & admin invoice view
 */
router.get("/:id", async (req, res): Promise<void> => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid order ID" });
      return;
    }

    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, id));

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const items = await db
      .select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, id));

    res.json({
      ...mapOrder(order),
      items: items.map(mapOrderItem),
    });
  } catch (err) {
    logger.error({ err }, "Failed to fetch order");
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * PUT /api/orders/:id/status — Admin status transition with stock restore on cancellation
 */
router.put("/:id/status", requireAuth, async (req, res): Promise<void> => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid order ID" });
      return;
    }

    const newStatus = typeof req.body?.status === "string" ? req.body.status.trim().toLowerCase() : "";
    if (!VALID_STATUSES.has(newStatus)) {
      res.status(400).json({
        error: `Status must be one of: ${Array.from(VALID_STATUSES).join(", ")}`,
      });
      return;
    }

    const updatedOrder = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.id, id));

      if (!existing) return null;

      if (existing.status !== "cancelled" && newStatus === "cancelled") {
        const items = await tx
          .select()
          .from(orderItemsTable)
          .where(eq(orderItemsTable.orderId, id));

        for (const item of items) {
          const [prod] = await tx
            .select()
            .from(productsTable)
            .where(eq(productsTable.id, item.productId));
          if (!prod) continue;

          const variants = Array.isArray(prod.variants)
            ? prod.variants.map((v) => ({ ...v }))
            : [];

          if (variants.length > 0) {
            const idx = findVariantIndex(variants, item.size, item.color);
            if (idx !== -1) {
              variants[idx].stock += item.quantity;
            }
            const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
            await tx
              .update(productsTable)
              .set({ variants, stock: totalStock })
              .where(eq(productsTable.id, prod.id));
          } else {
            await tx
              .update(productsTable)
              .set({ stock: prod.stock + item.quantity })
              .where(eq(productsTable.id, prod.id));
          }
        }
      }

      const [updated] = await tx
        .update(ordersTable)
        .set({ status: newStatus })
        .where(eq(ordersTable.id, id))
        .returning();

      return updated;
    });

    if (!updatedOrder) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.json(mapOrder(updatedOrder));
  } catch (err) {
    logger.error({ err }, "Failed to update order status");
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * DELETE /api/orders/:id — Admin delete
 */
router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid order ID" });
      return;
    }

    const [deleted] = await db
      .delete(ordersTable)
      .where(eq(ordersTable.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.sendStatus(204);
  } catch (err) {
    logger.error({ err }, "Failed to delete order");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
