import pg from "pg";
import bcrypt from "bcryptjs";

const databaseUrl = process.env.DATABASE_URL;
const username = process.env.SEED_ADMIN_USERNAME?.trim();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set in artifacts/api-server/.env");
}

if (!username) {
  throw new Error("SEED_ADMIN_USERNAME must be set in artifacts/api-server/.env");
}

if (!password || password.length < 12 || password.length > 200) {
  throw new Error("SEED_ADMIN_PASSWORD must be 12-200 characters and set in a loaded .env file");
}

const pool = new pg.Pool({ connectionString: databaseUrl });
try {
  const { rows } = await pool.query(
    "select 1 from admin_users where username = $1 limit 1",
    [username],
  );
  if (rows.length > 0) {
    throw new Error(`Admin "${username}" already exists.`);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query(
    "insert into admin_users (username, password_hash) values ($1, $2)",
    [username, passwordHash],
  );
  console.log(`Seeded admin "${username}".`);
} finally {
  await pool.end();
}
