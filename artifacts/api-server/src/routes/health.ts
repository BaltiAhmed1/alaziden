import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { pool } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  try {
    // simple DB check
    await pool.query("SELECT 1");

    return res.status(200).json(
      HealthCheckResponse.parse({
        status: "ok",
        uptime: process.uptime(),
        timestamp: Date.now(),
      })
    );
  } catch (err) {
    console.error("Health check failed:", err);

    return res.status(503).json({
      status: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
});

export default router;