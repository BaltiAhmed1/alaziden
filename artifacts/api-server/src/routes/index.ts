import { Router, type IRouter } from "express";

import healthRouter from "./health";
import authRouter from "./auth";
import productsRouter from "./products";
import ordersRouter from "./orders";
import dashboardRouter from "./dashboard";
import categoriesRouter from "./categories";
import newsletterRouter from "./newsletter";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.json({
    service: "boboshopy-fashion-api",
    base: "/api",
  });
});

router.use("/", healthRouter);
router.use("/health", healthRouter);
router.use("/auth", authRouter);
router.use("/products", productsRouter);
router.use("/categories", categoriesRouter);
router.use("/orders", ordersRouter);
router.use("/dashboard", dashboardRouter);
router.use("/newsletter", newsletterRouter);

export default router;
