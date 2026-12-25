import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db, adminUsersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../lib/config";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/login", async (req, res): Promise<void> => {
  try {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required" });
      return;
    }

    const [admin] = await db
      .select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.username, username));

    if (!admin) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] }
    );

    res.json({
      token,
      admin: {
        id: admin.id,
        username: admin.username,
      },
    });
  } catch (err) {
    logger.error({ err }, "Login error");
    res.status(500).json({ error: "Authentication service error" });
  }
});

router.get("/verify", requireAuth, (req, res) => {
  const admin = (req as AuthenticatedRequest).admin;
  res.json({ valid: true, admin });
});

router.post("/change-password", requireAuth, async (req, res): Promise<void> => {
  try {
    const oldPassword = typeof req.body?.oldPassword === "string" ? req.body.oldPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!oldPassword) {
      res.status(400).json({ error: "Current password is required" });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 200) {
      res.status(400).json({ error: "New password must be at least 8 characters" });
      return;
    }

    const admin = (req as AuthenticatedRequest).admin;
    const [dbAdmin] = await db
      .select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.id, admin.id));

    if (!dbAdmin) {
      res.status(404).json({ error: "Administrator account not found" });
      return;
    }

    const valid = await bcrypt.compare(oldPassword, dbAdmin.passwordHash);
    if (!valid) {
      res.status(400).json({ error: "Current password is incorrect" });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await db
      .update(adminUsersTable)
      .set({ passwordHash: newHash })
      .where(eq(adminUsersTable.id, admin.id));

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    logger.error({ err }, "Password change error");
    res.status(500).json({ error: "Unable to update password" });
  }
});

export default router;
