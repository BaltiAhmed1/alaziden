/**
 * Central configuration module.
 * All environment variables are validated at startup — the server will
 * refuse to start rather than run with insecure defaults.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `[config] Required environment variable "${name}" is not set. ` +
        `Add it to your .env file and restart the server.`,
    );
  }
  return value.trim();
}

/** Secret used to sign and verify JWT tokens. Must be a long random string. */
export const JWT_SECRET = requireEnv("JWT_SECRET");

/** Comma-separated list of allowed CORS origins, e.g. "http://localhost:5173,https://myapp.com" */
export const CORS_ORIGINS = (process.env["CORS_ORIGINS"] ?? "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

/** JWT token expiry — short for security; pair with refresh-token flow for production. */
export const JWT_EXPIRES_IN = (process.env["JWT_EXPIRES_IN"] ?? "1h") as string;
