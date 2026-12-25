/**
 * Shared DB row mapping utilities.
 * Centralizes the repetitive Date → ISO string and numeric conversions
 * that were previously copy-pasted across every route file.
 */

import type { Product } from "@workspace/db";
import type { Order, OrderItem } from "@workspace/db";
import type { Category } from "@workspace/db";

export function mapProduct(p: Product) {
  return {
    ...p,
    price: Number(p.price),
    originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : p.updatedAt,
  };
}

export function mapOrder(o: Order) {
  return {
    ...o,
    totalAmount: Number(o.totalAmount),
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : o.createdAt,
    updatedAt: o.updatedAt instanceof Date ? o.updatedAt.toISOString() : o.updatedAt,
  };
}

export function mapOrderItem(i: OrderItem) {
  return {
    ...i,
    unitPrice: Number(i.unitPrice),
  };
}

export function mapCategory(c: Category) {
  return {
    ...c,
    createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
    updatedAt: c.updatedAt instanceof Date ? c.updatedAt.toISOString() : c.updatedAt,
  };
}
