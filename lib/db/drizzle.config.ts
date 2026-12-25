import { defineConfig } from "drizzle-kit";
import fs from "node:fs";
import path from "node:path";

function readEnvValue(filePath: string, key: string): string | null {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const [k, ...rest] = line.split("=");
    if (k?.trim() !== key) continue;
    const value = rest.join("=").trim().replace(/^['"]|['"]$/g, "");
    return value || null;
  }
  return null;
}

const fallbackEnvPath = path.resolve(process.cwd(), "../../artifacts/api-server/.env");
const databaseUrl = process.env.DATABASE_URL ?? readEnvValue(fallbackEnvPath, "DATABASE_URL");

if (!databaseUrl) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  schema: [
    "./src/schema/products.ts",
    "./src/schema/orders.ts",
    "./src/schema/admin_users.ts",
    "./src/schema/categories.ts",
    "./src/schema/subscribers.ts",
  ],
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
