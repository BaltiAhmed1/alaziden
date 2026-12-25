import { createServer } from "node:http";
import app from "./app";
import { logger } from "./lib/logger";

const explicitPort = process.env["PORT"];
const startPort = explicitPort ? Number(explicitPort) : 3000;

if (Number.isNaN(startPort) || startPort <= 0) {
  throw new Error(`Invalid PORT value: "${explicitPort ?? ""}"`);
}

const lastFallbackPort = explicitPort ? startPort : startPort + 29;

function tryListen(port: number): void {
  const server = createServer(app);

  server.once("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE" && !explicitPort && port < lastFallbackPort) {
      logger.warn({ port }, "Port in use, trying next");
      tryListen(port + 1);
      return;
    }
    logger.error({ err, port }, "Error listening on port");
    process.exit(1);
  });

  server.listen(port, () => {
    logger.info({ port }, "Server listening");
  });
}

tryListen(startPort);
