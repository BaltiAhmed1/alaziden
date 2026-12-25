import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { CORS_ORIGINS } from "./lib/config";
import { LOCAL_UPLOADS_DIR } from "./lib/storage";

const app: Express = express();

app.set("trust proxy", 1);

/* ─────────────────────────
   SECURITY MIDDLEWARE
───────────────────────── */

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

/* ─────────────────────────
   LOGGING
───────────────────────── */

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === "/health" || req.url === "/api/healthz",
    },
  })
);

/* ─────────────────────────
   CORS CONFIGURATION
───────────────────────── */

const allowedOrigins = new Set(
  [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "https://boboshopy.vercel.app",
    "https://boboshopy-ecommerce.vercel.app",
    "https://boboshopy.tn",
    "https://www.boboshopy.tn",
    "http://192.168.1.154:5173",
    "https://protagonist-two.vercel.app",
    ...(CORS_ORIGINS || []),
  ].map((o) => o.replace(/\/+$/, ""))
);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.has(normalized)) {
        return cb(null, true);
      }
      logger.warn({ origin }, "CORS request blocked");
      return cb(Object.assign(new Error("Origin not allowed by CORS"), { status: 403 }));
    },
    credentials: true,
  })
);

/* ─────────────────────────
   BODY PARSER
───────────────────────── */

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

/* ─────────────────────────
   STATIC UPLOADS (FALLBACK)
───────────────────────── */

app.use(
  "/api/uploads",
  express.static(LOCAL_UPLOADS_DIR, {
    dotfiles: "deny",
    index: false,
    maxAge: "7d",
  })
);

/* ─────────────────────────
   RATE LIMITERS
───────────────────────── */

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please try again later." },
});

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many orders submitted. Please wait a moment and try again." },
});

const newsletterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many subscription requests. Please try again later." },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests" },
});

app.use("/api/auth/login", loginLimiter);
app.post("/api/orders", orderLimiter);
app.post("/api/newsletter", newsletterLimiter);
app.use("/api", apiLimiter);

/* ─────────────────────────
   HEALTH & ROOT
───────────────────────── */

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: Date.now(),
  });
});

app.get("/", (_req: Request, res: Response) => {
  res.json({
    service: "boboshopy-fashion-api",
    apiBase: "/api",
    status: "running",
  });
});

/* ─────────────────────────
   ROUTES
───────────────────────── */

app.use("/api", router);

/* ─────────────────────────
   404 HANDLER
───────────────────────── */

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

/* ─────────────────────────
   ERROR HANDLER
───────────────────────── */

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = typeof err?.status === "number" ? err.status : 500;
  logger.error({ err, status }, "Unhandled API error");

  const isProd = process.env.NODE_ENV === "production";
  res.status(status).json({
    error: status < 500 ? err.message || "Request error" : "Internal server error",
    ...(isProd ? {} : { message: err?.message }),
  });
});

export default app;
