import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";

import { initializeDatabase, pool } from "./configs/db";
import { CORS_ORIGIN, GROQ_MODEL, NODE_ENV, PORT, TRUST_PROXY, UPLOAD_DIR, validateEnv } from "./configs/env";
import logger from "./configs/logger";
import { apiLimiter } from "./middleware/rateLimit";
import routes from "./routes/index";

validateEnv();

const app = express();
app.disable("x-powered-by");

// Behind a reverse proxy, set TRUST_PROXY (e.g. "1") so rate limits key on the real client IP
if (TRUST_PROXY) app.set("trust proxy", /^\d+$/.test(TRUST_PROXY) ? Number(TRUST_PROXY) : TRUST_PROXY);

// Middleware
app.use(cors(CORS_ORIGIN ? { origin: CORS_ORIGIN.split(",").map((o) => o.trim()) } : undefined));
app.use(express.json({ limit: "100kb" }));

// Product images. File names are random UUIDs and never change, so they can be cached forever.
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    index: false,
    dotfiles: "ignore",
    maxAge: "365d",
    immutable: true,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      // Lets the frontend (another origin in dev) show these even if helmet is added later
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

// Import routes
app.use("/api", apiLimiter(), routes);

// Test route
app.get("/", (_req, res) => {
  res.send("API is running 🚀");
});

app.get("/health", async (_req, res) => {
  let database = "ok";
  try {
    await pool.query("SELECT 1");
  } catch {
    database = "down";
  }
  res.status(database === "ok" ? 200 : 503).json({
    status: database === "ok" ? "ok" : "degraded",
    database,
    timestamp: new Date().toISOString(),
    provider: "groq",
    model: GROQ_MODEL,
    version: "1.0.0",
  });
});

// 404 handler — catches any route not matched above
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handler (malformed JSON, payload too large, anything thrown in middleware)
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
    return;
  }
  logger.error(err, "Unhandled error");
  res.status(500).json({ error: "Internal server error" });
});

const startServer = async () => {
  const dbReady = await initializeDatabase();

  if (!dbReady) {
    if (NODE_ENV === "production") {
      logger.fatal("Database migration failed - refusing to start in production");
      process.exit(1);
    }
    logger.warn("Starting server without confirmed database state... some features may not work");
  }

  const server = app.listen(PORT, () => {
    logger.info(`🚀 Server is running on port ${PORT}`);
    logger.info(`📍 Environment: ${NODE_ENV}`);
    logger.info(`🤖 LLM model: ${GROQ_MODEL}`);
    logger.info(`🌐 Health check: http://localhost:${PORT}/health`);
    logger.info(`📡 API endpoint: http://localhost:${PORT}/api`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down...`);
    server.close(async () => {
      await pool.end().catch(() => { });
      process.exit(0);
    });
    // Open SSE streams can keep the server alive; force-exit after a grace period
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

startServer();