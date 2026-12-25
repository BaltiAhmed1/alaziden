import { Router, type Request, type IRouter } from "express";
import { db, categoriesTable, productsTable } from "@workspace/db";
import { asc, eq } from "drizzle-orm";
import multer from "multer";
import { requireAuth } from "../middlewares/auth";
import { mapCategory } from "../lib/db-mappers";
import { logger } from "../lib/logger";
import { uploadImage, deleteImage } from "../lib/storage";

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

const handleUpload = (field: string) => {
  const uploadSingle = upload.single(field);
  return (req: any, res: any, next: any) => {
    uploadSingle(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ error: "Upload error", message: err.message });
      }
      next();
    });
  };
};

const DEFAULT_FASHION_CATEGORIES = [
  {
    name: "Outerwear",
    description: "Tailored coats, wool blazers, and architectural trench coats.",
  },
  {
    name: "Knitwear",
    description: "Cashmere, merino wool, and heavyweight ribbed essentials.",
  },
  {
    name: "Dresses",
    description: "Draped silhouettes in natural silk, linen, and fine crepe.",
  },
  {
    name: "Trousers",
    description: "Pleated wool trousers, wide-leg tailoring, and refined denim.",
  },
  {
    name: "Shirts & Tops",
    description: "Crisp poplin shirting, silk blouses, and organic cotton tees.",
  },
  {
    name: "Accessories",
    description: "Leather belts, cashmere scarves, and understated finishing pieces.",
  },
];

function parseId(rawId: unknown): number | null {
  const id = parseInt(String(rawId), 10);
  return !Number.isNaN(id) && id > 0 ? id : null;
}

function parseCategoryBody(body: unknown): { name: string; description?: string } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body" };
  const nameRaw = (body as Record<string, unknown>).name;
  const descriptionRaw = (body as Record<string, unknown>).description;
  if (typeof nameRaw !== "string") return { error: "Category name is required" };
  const name = nameRaw.trim();
  if (name.length < 2 || name.length > 80) return { error: "Name must be between 2 and 80 characters" };
  const description =
    typeof descriptionRaw === "string" && descriptionRaw.trim() !== ""
      ? descriptionRaw.trim().slice(0, 500)
      : undefined;
  return { name, description };
}

let categoriesSeeded = false;

async function ensureCategoriesSeeded() {
  if (categoriesSeeded) return;
  const existing = await db.select().from(categoriesTable).limit(1);
  if (existing.length > 0) {
    categoriesSeeded = true;
    return;
  }

  const products = await db.select({ category: productsTable.category }).from(productsTable);
  const categoryMap = new Map<string, string | null>();
  for (const cat of DEFAULT_FASHION_CATEGORIES) {
    categoryMap.set(cat.name, cat.description);
  }
  for (const product of products) {
    const trimmed = product.category?.trim();
    if (trimmed && !categoryMap.has(trimmed)) {
      categoryMap.set(trimmed, null);
    }
  }

  await db
    .insert(categoriesTable)
    .values(
      Array.from(categoryMap.entries()).map(([name, description]) => ({
        name,
        description,
      }))
    )
    .onConflictDoNothing({ target: categoriesTable.name });
  categoriesSeeded = true;
}

router.get("/", async (_req, res): Promise<void> => {
  try {
    await ensureCategoriesSeeded();
    const categories = await db.select().from(categoriesTable).orderBy(asc(categoriesTable.name));
    res.json(categories.map((c) => mapCategory(c)));
  } catch (err) {
    logger.error({ err }, "Failed to list categories");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid category id" });
    return;
  }
  const [category] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.json(mapCategory(category));
});

router.post(
  "/",
  requireAuth,
  handleUpload("image"),
  async (req: Request & { file?: Express.Multer.File }, res): Promise<void> => {
    try {
      const parsedBody = parseCategoryBody(req.body);
      if ("error" in parsedBody) {
        res.status(400).json({ error: parsedBody.error });
        return;
      }

      const [existing] = await db
        .select()
        .from(categoriesTable)
        .where(eq(categoriesTable.name, parsedBody.name));
      if (existing) {
        res.status(409).json({ error: "A category with this name already exists" });
        return;
      }

      const imageUrl = req.file ? await uploadImage(req.file) : null;

      const [created] = await db
        .insert(categoriesTable)
        .values({
          name: parsedBody.name,
          description: parsedBody.description ?? null,
          imageUrl,
        })
        .returning();

      res.status(201).json(mapCategory(created));
    } catch (err) {
      logger.error({ err }, "Failed to create category");
      res.status(500).json({ error: "Failed to create category" });
    }
  }
);

router.put(
  "/:id",
  requireAuth,
  handleUpload("image"),
  async (req: Request & { file?: Express.Multer.File }, res): Promise<void> => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: "Invalid category id" });
        return;
      }

      const parsedBody = parseCategoryBody(req.body);
      if ("error" in parsedBody) {
        res.status(400).json({ error: parsedBody.error });
        return;
      }

      const [current] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
      if (!current) {
        res.status(404).json({ error: "Category not found" });
        return;
      }

      const [nameCollision] = await db
        .select()
        .from(categoriesTable)
        .where(eq(categoriesTable.name, parsedBody.name));
      if (nameCollision && nameCollision.id !== current.id) {
        res.status(409).json({ error: "A category with this name already exists" });
        return;
      }

      const updateData: { name: string; description: string | null; imageUrl?: string | null } = {
        name: parsedBody.name,
        description: parsedBody.description ?? null,
      };

      if (req.file) {
        const uploadedUrl = await uploadImage(req.file);
        if (uploadedUrl) {
          updateData.imageUrl = uploadedUrl;
          if (current.imageUrl) {
            void deleteImage(current.imageUrl);
          }
        }
      }

      const [updated] = await db
        .update(categoriesTable)
        .set(updateData)
        .where(eq(categoriesTable.id, id))
        .returning();

      if (current.name !== parsedBody.name) {
        await db
          .update(productsTable)
          .set({ category: parsedBody.name })
          .where(eq(productsTable.category, current.name));
      }

      res.json(mapCategory(updated));
    } catch (err) {
      logger.error({ err }, "Failed to update category");
      res.status(500).json({ error: "Failed to update category" });
    }
  }
);

router.delete("/:id", requireAuth, async (req, res): Promise<void> => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid category id" });
      return;
    }

    const [current] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
    if (!current) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const [linkedProduct] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.category, current.name))
      .limit(1);

    if (linkedProduct) {
      res.status(400).json({
        error: "Cannot delete a category that is currently assigned to products.",
      });
      return;
    }

    await db.delete(categoriesTable).where(eq(categoriesTable.id, current.id));
    if (current.imageUrl) {
      void deleteImage(current.imageUrl);
    }
    res.sendStatus(204);
  } catch (err) {
    logger.error({ err }, "Failed to delete category");
    res.status(500).json({ error: "Failed to delete category" });
  }
});

export default router;
