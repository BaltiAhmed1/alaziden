import { Router, type IRouter } from "express";
import { db, subscribersTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/", async (req, res): Promise<void> => {
  try {
    const raw = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!raw || raw.length > 255 || !EMAIL_RE.test(raw)) {
      res.status(400).json({ error: "Please enter a valid email address" });
      return;
    }

    await db
      .insert(subscribersTable)
      .values({ email: raw })
      .onConflictDoNothing({ target: subscribersTable.email });

    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "Newsletter subscription failed");
    res.status(500).json({ error: "Unable to subscribe right now. Please try again." });
  }
});

router.get("/", requireAuth, async (_req, res): Promise<void> => {
  try {
    const subscribers = await db
      .select()
      .from(subscribersTable)
      .orderBy(desc(subscribersTable.createdAt))
      .limit(200);
    res.json(
      subscribers.map((s) => ({
        ...s,
        createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
      }))
    );
  } catch (err) {
    logger.error({ err }, "Failed to fetch subscribers");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
