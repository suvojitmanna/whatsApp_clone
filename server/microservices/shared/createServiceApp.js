import express from "express";
import cookieParser from "cookie-parser";
import bodyParser from "body-parser";
import cors from "cors";
import mongoose from "mongoose";
import corsOptions from "../../config/corsConfig.js";
import { INTERNAL_HEADER, INTERNAL_SECRET } from "./env.js";
import { createLogger } from "./logger.js";
import "./registerModels.js";

const MONGO_STATE_MAP = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export function verifyInternalRequest(req, res, next) {
  const token = req.headers[INTERNAL_HEADER];
  if (!token || token !== INTERNAL_SECRET) {
    return res.status(403).json({ status: "error", message: "Forbidden" });
  }
  return next();
}

export function createServiceApp({
  serviceName,
  port,
  routes = [],
  requiresDb = true,
  enableCors = false,
  healthExtra = () => ({}),
}) {
  const app = express();
  const logger = createLogger(serviceName);

  app.set("trust proxy", 1);
  if (enableCors) {
    app.use(cors(corsOptions));
  }
  app.use(express.json({ limit: "25mb" }));
  app.use(cookieParser());
  app.use(bodyParser.urlencoded({ extended: true, limit: "25mb" }));

  app.get("/health", (req, res) => {
    const dbState = requiresDb
      ? MONGO_STATE_MAP[mongoose.connection.readyState] || "unknown"
      : "not_required";
    const healthy = !requiresDb || mongoose.connection.readyState === 1;

    res.status(healthy ? 200 : 503).json({
      service: serviceName,
      status: healthy ? "ok" : "degraded",
      port,
      pid: process.pid,
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbState,
      routes,
      timestamp: new Date().toISOString(),
      ...healthExtra(),
    });
  });

  return { app, logger };
}

export function startServiceServer({ app, server = null, serviceName, port, onShutdown }) {
  const logger = createLogger(serviceName);
  const target = server || app;

  const instance = target.listen(port, () => {
    logger.info(`Listening on http://127.0.0.1:${port}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`Received ${signal}, shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      logger.warn("Forced exit after timeout");
      process.exit(1);
    }, 5000);
    forceTimer.unref();

    try {
      if (typeof onShutdown === "function") {
        await onShutdown();
      }
      await new Promise((resolve) => instance.close(() => resolve()));
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      clearTimeout(forceTimer);
      process.exit(0);
    } catch (err) {
      logger.error("Error during shutdown:", err.message);
      clearTimeout(forceTimer);
      process.exit(1);
    }
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  return instance;
}
