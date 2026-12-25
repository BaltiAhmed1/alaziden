import { Request, Response, Router, type IRouter } from "express";
import { db, productsTable, orderItemsTable } from "@workspace/db";
import type { ProductVariant } from "@workspace/db";
import multer from "multer";
import jwt from "jsonwebtoken";
import {
  eq,
  count,
  and,
  ilike,
  or,
  gte,
  lte,
  asc,
  desc,
  sql,
  type SQL,
} from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { mapProduct } from "../lib/db-mappers";
import { logger } from "../lib/logger";
import { uploadImage, deleteImage } from "../lib/storage";
import { JWT_SECRET } from "../lib/config";

const router: IRouter = Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG, PNG, WEBP, or GIF image files are allowed") as any);
  },
});

const handleUpload = (field: string, max: number) => {
  const uploader = upload.array(field, max);
  return (req: any, res: any, next: any): void => {
    uploader(req, res, (err: any) => {
      if (err) {
        res.status(400).json({ error: "Upload error", message: err.message });
        return;
      }
      next();
    });
  };
};

function isAdminRequest(req: Request): boolean {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return false;
  try {
    jwt.verify(header.slice(7), JWT_SECRET);
    return true;
  } catch {
    return false;
  }
}

function parseJsonArray<T>(raw: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== "string" || raw.trim() === "") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function parseBool(raw: unknown, fallback: boolean): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    const v = raw.trim().toLowerCase();
    if (v === "true" || v === "1") return true;
    if (v === "false" || v === "0") return false;
  }
  return fallback;
}

function sanitizeStringArray(raw: unknown): string[] {
  const arr = parseJsonArray<unknown>(raw, []);
  return Array.from(
    new Set(
      arr
        .map((v) => (typeof v === "string" ? v.trim() : ""))
        .filter((v) => v.length > 0 && v.length <= 60)
    )
  );
}

function sanitizeVariants(raw: unknown): ProductVariant[] {
  const arr = parseJsonArray<any>(raw, []);
  const seen = new Set<string>();
  const out: ProductVariant[] = [];
  for (const v of arr) {
    if (!v || typeof v !== "object") continue;
    const size = typeof v.size === "string" ? v.size.trim() : "";
    const color = typeof v.color === "string" ? v.color.trim() : "";
    const stock = Math.max(0, Math.floor(Number(v.stock) || 0));
    if (!size && !color) continue;
    const key = `${size.toLowerCase()}__${color.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ size, color, stock });
  }
  return out;
}

function sanitizeDetails(raw: unknown): { label: string; value: string }[] {
  const arr = parseJsonArray<any>(raw, []);
  return arr
    .filter((d) => d && typeof d === "object")
    .map((d) => ({
      label: typeof d.label === "string" ? d.label.trim().slice(0, 80) : "",
      value: typeof d.value === "string" ? d.value.trim().slice(0, 200) : "",
    }))
    .filter((d) => d.label && d.value);
}

function parseId(raw: unknown): number | null {
  const id = parseInt(String(raw), 10);
  return !Number.isNaN(id) && id > 0 ? id : null;
}

/**
 * GET /api/products — Public catalog with fashion filters & sorting
 */
router.get("/", async (req, res): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "24"), 10) || 24));
    const offset = (page - 1) * limit;

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const collection = typeof req.query.collection === "string" ? req.query.collection.trim() : "";
    const size = typeof req.query.size === "string" ? req.query.size.trim() : "";
    const color = typeof req.query.color === "string" ? req.query.color.trim() : "";
    const sort = typeof req.query.sort === "string" ? req.query.sort.trim() : "newest";

    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== "" ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== "" ? Number(req.query.maxPrice) : null;

    const featured = req.query.featured === "true";
    const isNew = req.query.new === "true";
    const bestseller = req.query.bestseller === "true";
    const includeUnpublished = req.query.includeUnpublished === "true" && isAdminRequest(req);

    const conditions: SQL[] = [];

    if (!includeUnpublished) {
      conditions.push(eq(productsTable.published, true));
    }
    if (category && category.toLowerCase() !== "all") {
      conditions.push(ilike(productsTable.category, category));
    }
    if (collection && collection.toLowerCase() !== "all") {
      conditions.push(ilike(productsTable.collection, collection));
    }
    if (size) {
      conditions.push(sql`${size} = ANY(${productsTable.sizes})`);
    }
    if (color) {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM unnest(${productsTable.colors}) AS c WHERE LOWER(c) = LOWER(${color}))`
      );
    }
    if (minPrice !== null && !Number.isNaN(minPrice)) {
      conditions.push(gte(productsTable.price, String(minPrice)));
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      conditions.push(lte(productsTable.price, String(maxPrice)));
    }
    if (featured) {
      conditions.push(eq(productsTable.isFeatured, true));
    }
    if (isNew) {
      conditions.push(eq(productsTable.isNew, true));
    }
    if (bestseller) {
      conditions.push(eq(productsTable.isBestseller, true));
    }
    if (search) {
      conditions.push(
        or(
          ilike(productsTable.name, `%${search}%`),
          ilike(productsTable.description, `%${search}%`),
          ilike(productsTable.category, `%${search}%`),
          ilike(productsTable.collection, `%${search}%`),
          ilike(productsTable.sku, `%${search}%`)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClause;
    switch (sort) {
      case "price_asc":
        orderByClause = [asc(productsTable.price), desc(productsTable.createdAt)];
        break;
      case "price_desc":
        orderByClause = [desc(productsTable.price), desc(productsTable.createdAt)];
        break;
      case "popular":
        orderByClause = [desc(productsTable.isBestseller), desc(productsTable.isFeatured), desc(productsTable.createdAt)];
        break;
      case "newest":
      default:
        orderByClause = [desc(productsTable.createdAt), desc(productsTable.id)];
        break;
    }

    const [products, countResult] = await Promise.all([
      db
        .select()
        .from(productsTable)
        .where(whereClause)
        .orderBy(...orderByClause)
        .limit(limit)
        .offset(offset),
      db
        .select({ total: count() })
        .from(productsTable)
        .where(whereClause),
    ]);

    res.json({
      data: products.map((p) => mapProduct(p)),
      total: Number(countResult[0]?.total ?? 0),
      page,
      limit,
    });
  } catch (err) {
    logger.error({ err }, "Failed to fetch products");
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /api/products/:id
 */
router.get("/:id", async (req, res): Promise<void> => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid product ID" });
      return;
    }

    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, id));

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    if (!product.published && !isAdminRequest(req)) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    res.json(mapProduct(product));
  } catch (err) {
    logger.error({ err }, "Failed to fetch product");
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /api/products — Create fashion product (admin)
 */
router.post(
  "/",
  requireAuth,
  handleUpload("images", 8),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
      if (name.length < 2) {
        res.status(400).json({ error: "Product name is required (min 2 characters)" });
        return;
      }

      const priceNum = Number(req.body.price);
      if (Number.isNaN(priceNum) || priceNum < 0) {
        res.status(400).json({ error: "A valid non-negative price is required" });
        return;
      }

      const originalPriceRaw = req.body.originalPrice;
      const originalPriceNum =
        originalPriceRaw !== undefined && originalPriceRaw !== ""
          ? Number(originalPriceRaw)
          : null;
      if (originalPriceNum !== null && (Number.isNaN(originalPriceNum) || originalPriceNum < 0)) {
        res.status(400).json({ error: "Invalid original price" });
        return;
      }

      const files = (req.files as Express.Multer.File[] | undefined) || [];
      const uploadedUrls = (await Promise.all(files.map((file) => uploadImage(file)))).filter(
        (url): url is string => Boolean(url)
      );

      // Optional image URLs passed directly (useful for admin URL imports)
      const extraImageUrls = parseJsonArray<string>(req.body.retainedImages, []).filter(
        (u) => typeof u === "string" && (u.startsWith("http://") || u.startsWith("https://") || u.startsWith("/"))
      );
      const images = [...extraImageUrls, ...uploadedUrls].slice(0, 8);

      const details = sanitizeDetails(req.body.details);
      const sizes = sanitizeStringArray(req.body.sizes);
      const colors = sanitizeStringArray(req.body.colors);
      const variants = sanitizeVariants(req.body.variants);

      const derivedStock =
        variants.length > 0
          ? variants.reduce((sum, v) => sum + v.stock, 0)
          : Math.max(0, Math.floor(Number(req.body.stock) || 0));

      const finalSizes = sizes.length > 0 ? sizes : Array.from(new Set(variants.map((v) => v.size).filter(Boolean)));
      const finalColors = colors.length > 0 ? colors : Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));

      const [product] = await db
        .insert(productsTable)
        .values({
          name: name.slice(0, 140),
          description: typeof req.body.description === "string" ? req.body.description.trim() || null : null,
          price: priceNum.toFixed(2),
          originalPrice: originalPriceNum !== null && originalPriceNum > 0 ? originalPriceNum.toFixed(2) : null,
          images,
          details,
          stock: derivedStock,
          sku: typeof req.body.sku === "string" && req.body.sku.trim() ? req.body.sku.trim().slice(0, 64) : null,
          collection:
            typeof req.body.collection === "string" && req.body.collection.trim()
              ? req.body.collection.trim().slice(0, 80)
              : null,
          sizes: finalSizes,
          colors: finalColors,
          variants,
          isNew: parseBool(req.body.isNew, false),
          isBestseller: parseBool(req.body.isBestseller, false),
          isFeatured: parseBool(req.body.isFeatured, false),
          published: parseBool(req.body.published, true),
          condition: typeof req.body.condition === "string" && req.body.condition.trim() ? req.body.condition.trim() : "New",
          category: typeof req.body.category === "string" && req.body.category.trim() ? req.body.category.trim() : "Women",
          sustainabilityInfo:
            typeof req.body.sustainabilityInfo === "string" && req.body.sustainabilityInfo.trim()
              ? req.body.sustainabilityInfo.trim()
              : null,
          warranty: typeof req.body.warranty === "string" && req.body.warranty.trim() ? req.body.warranty.trim() : "14 days",
        })
        .returning();

      res.status(201).json(mapProduct(product));
    } catch (err) {
      logger.error({ err }, "Failed to create product");
      res.status(500).json({ error: "Failed to create product" });
    }
  }
);

/**
 * PUT /api/products/:id — Update fashion product (admin)
 */
router.put(
  "/:id",
  requireAuth,
  handleUpload("images", 8),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: "Invalid product ID" });
        return;
      }

      const [currentProduct] = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, id));

      if (!currentProduct) {
        res.status(404).json({ error: "Product not found" });
        return;
      }

      const { body } = req;
      const updateData: Record<string, any> = {};

      if (body.name !== undefined) {
        const trimmed = String(body.name).trim();
        if (trimmed.length < 2) {
          res.status(400).json({ error: "Product name must be at least 2 characters" });
          return;
        }
        updateData.name = trimmed.slice(0, 140);
      }

      if (body.description !== undefined) {
        updateData.description = typeof body.description === "string" ? body.description.trim() || null : null;
      }
      if (body.category !== undefined && String(body.category).trim()) {
        updateData.category = String(body.category).trim();
      }
      if (body.condition !== undefined && String(body.condition).trim()) {
        updateData.condition = String(body.condition).trim();
      }
      if (body.warranty !== undefined && String(body.warranty).trim()) {
        updateData.warranty = String(body.warranty).trim();
      }
      if (body.sustainabilityInfo !== undefined) {
        updateData.sustainabilityInfo =
          typeof body.sustainabilityInfo === "string" && body.sustainabilityInfo.trim()
            ? body.sustainabilityInfo.trim()
            : null;
      }
      if (body.sku !== undefined) {
        updateData.sku = typeof body.sku === "string" && body.sku.trim() ? body.sku.trim().slice(0, 64) : null;
      }
      if (body.collection !== undefined) {
        updateData.collection =
          typeof body.collection === "string" && body.collection.trim()
            ? body.collection.trim().slice(0, 80)
            : null;
      }

      if (body.price !== undefined) {
        const p = Number(body.price);
        if (Number.isNaN(p) || p < 0) {
          res.status(400).json({ error: "Invalid price" });
          return;
        }
        updateData.price = p.toFixed(2);
      }

      if (body.originalPrice !== undefined) {
        if (body.originalPrice === "" || body.originalPrice === null) {
          updateData.originalPrice = null;
        } else {
          const op = Number(body.originalPrice);
          updateData.originalPrice = !Number.isNaN(op) && op > 0 ? op.toFixed(2) : null;
        }
      }

      if (body.details !== undefined) {
        updateData.details = sanitizeDetails(body.details);
      }
      if (body.sizes !== undefined) {
        updateData.sizes = sanitizeStringArray(body.sizes);
      }
      if (body.colors !== undefined) {
        updateData.colors = sanitizeStringArray(body.colors);
      }
      if (body.variants !== undefined) {
        const variants = sanitizeVariants(body.variants);
        updateData.variants = variants;
        if (variants.length > 0) {
          updateData.stock = variants.reduce((sum, v) => sum + v.stock, 0);
          if (body.sizes === undefined) {
            updateData.sizes = Array.from(new Set(variants.map((v) => v.size).filter(Boolean)));
          }
          if (body.colors === undefined) {
            updateData.colors = Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));
          }
        } else if (body.stock !== undefined) {
          updateData.stock = Math.max(0, Math.floor(Number(body.stock) || 0));
        }
      } else if (body.stock !== undefined) {
        updateData.stock = Math.max(0, Math.floor(Number(body.stock) || 0));
      }

      if (body.isNew !== undefined) updateData.isNew = parseBool(body.isNew, currentProduct.isNew);
      if (body.isBestseller !== undefined) updateData.isBestseller = parseBool(body.isBestseller, currentProduct.isBestseller);
      if (body.isFeatured !== undefined) updateData.isFeatured = parseBool(body.isFeatured, currentProduct.isFeatured);
      if (body.published !== undefined) updateData.published = parseBool(body.published, currentProduct.published);

      // Image retention & upload
      const prevImages = Array.isArray(currentProduct.images) ? currentProduct.images : [];
      let finalImages: string[] =
        body.retainedImages !== undefined
          ? parseJsonArray<string>(body.retainedImages, []).filter((u) => typeof u === "string" && u.trim() !== "")
          : [...prevImages];

      const files = req.files as Express.Multer.File[] | undefined;
      if (files && files.length > 0) {
        const uploaded = (await Promise.all(files.map((file) => uploadImage(file)))).filter(
          (url): url is string => Boolean(url)
        );
        finalImages = [...finalImages, ...uploaded];
      }

      if (finalImages.length > 8) {
        res.status(400).json({ error: "Maximum of 8 images allowed per product" });
        return;
      }

      // Clean up removed images asynchronously
      const removed = prevImages.filter((url) => !finalImages.includes(url));
      for (const oldUrl of removed) {
        void deleteImage(oldUrl);
      }

      updateData.images = finalImages;

      const [updatedProduct] = await db
        .update(productsTable)
        .set(updateData)
        .where(eq(productsTable.id, id))
        .returning();

      res.json(mapProduct(updatedProduct));
    } catch (err) {
      logger.error({ err }, "Failed to update product");
      res.status(500).json({ error: "Failed to update product" });
    }
  }
);

/**
 * DELETE /api/products/:id — Delete product (admin)
 */
router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid product ID" });
      return;
    }

    const [linkedOrderItem] = await db
      .select({ id: orderItemsTable.id })
      .from(orderItemsTable)
      .where(eq(orderItemsTable.productId, id))
      .limit(1);

    if (linkedOrderItem) {
      res.status(409).json({
        error: "This product is referenced by existing orders. Unpublish it instead of deleting.",
      });
      return;
    }

    const [deleted] = await db
      .delete(productsTable)
      .where(eq(productsTable.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    if (Array.isArray(deleted.images)) {
      for (const img of deleted.images) {
        void deleteImage(img);
      }
    }

    res.sendStatus(204);
  } catch (err: any) {
    if (err?.code === "23503") {
      res.status(409).json({
        error: "This product is referenced by existing orders. Unpublish it instead of deleting.",
      });
      return;
    }
    logger.error({ err }, "Delete product failed");
    res.status(500).json({ error: "Failed to delete product" });
  }
});

export default router;
