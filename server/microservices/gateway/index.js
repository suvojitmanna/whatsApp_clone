import express from "express";
import cors from "cors";
import http from "http";
import https from "https";
import net from "net";
import tls from "tls";
import path from "path";
import { fileURLToPath } from "url";
import corsOptions from "../../config/corsConfig.js";
import { PORTS, SERVICE_URLS } from "../shared/env.js";
import { createLogger } from "../shared/logger.js";

const logger = createLogger("api-gateway");

const AI_CHAT_PATHS = new Set([
  "/api/chat/meta-ai",
  "/api/chat/summarize",
  "/api/chat/translate",
  "/api/chat/smart-replies",
  "/api/chat/magic-rewrite",
  "/api/chat/transcribe-audio",
  "/api/chat/analyze-image",
]);

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function normalizePath(rawUrl) {
  const pathname = (rawUrl || "/").split("?")[0] || "/";
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

function resolveTarget(rawUrl) {
  const pathname = normalizePath(rawUrl);

  if (pathname === "/internal" || pathname.startsWith("/internal/")) {
    return { blocked: true };
  }
  if (pathname === "/api/auth" || pathname.startsWith("/api/auth/")) {
    return { name: "auth-service", url: SERVICE_URLS.auth };
  }
  if (AI_CHAT_PATHS.has(pathname)) {
    return { name: "ai-service", url: SERVICE_URLS.ai };
  }
  if (
    pathname === "/uploads/ai-generated" ||
    pathname.startsWith("/uploads/ai-generated/")
  ) {
    return { name: "ai-service", url: SERVICE_URLS.ai };
  }
  if (pathname === "/api/chat" || pathname.startsWith("/api/chat/")) {
    return { name: "chat-service", url: SERVICE_URLS.chat };
  }
  if (pathname === "/api/status" || pathname.startsWith("/api/status/")) {
    return { name: "status-service", url: SERVICE_URLS.status };
  }
  if (pathname === "/socket.io" || pathname.startsWith("/socket.io/")) {
    return { name: "realtime-service", url: SERVICE_URLS.realtime };
  }
  return null;
}

function buildForwardedHeaders(req) {
  const headers = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (lower === "host" || HOP_BY_HOP_HEADERS.has(lower)) continue;
    headers[key] = value;
  }

  const forwardedProto = String(
    req.headers["x-forwarded-proto"] || req.protocol || "http",
  )
    .split(",")[0]
    .trim();
  const forwardedHost = String(
    req.headers["x-forwarded-host"] || req.headers.host || `127.0.0.1:${PORTS.gateway}`,
  )
    .split(",")[0]
    .trim();
  const remoteIp = req.socket?.remoteAddress || "";
  const prevForwardedFor = req.headers["x-forwarded-for"];

  headers["x-forwarded-proto"] = forwardedProto;
  headers["x-forwarded-host"] = forwardedHost;
  headers["x-forwarded-for"] = prevForwardedFor
    ? `${prevForwardedFor}, ${remoteIp}`
    : remoteIp;

  return headers;
}

function filterDownstreamHeaders(rawHeaders) {
  const headers = {};
  for (const [key, value] of Object.entries(rawHeaders || {})) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (lower.startsWith("access-control-") || lower === "connection" || lower === "keep-alive") {
      continue;
    }
    headers[key] = value;
  }
  return headers;
}

function proxyHttpRequest(req, res, target) {
  const upstreamUrl = new URL(target.url);
  const isHttps = upstreamUrl.protocol === "https:";
  const transport = isHttps ? https : http;
  const port = Number(upstreamUrl.port) || (isHttps ? 443 : 80);

  const headers = buildForwardedHeaders(req);
  headers.host = upstreamUrl.host;

  const proxyReq = transport.request(
    {
      hostname: upstreamUrl.hostname,
      port,
      path: req.url,
      method: req.method,
      headers,
      timeout: 180000,
    },
    (proxyRes) => {
      const responseHeaders = filterDownstreamHeaders(proxyRes.headers);
      if (!res.headersSent) {
        res.writeHead(proxyRes.statusCode || 502, responseHeaders);
      }
      proxyRes.pipe(res);
    },
  );

  proxyReq.on("timeout", () => {
    proxyReq.destroy(new Error("Upstream request timed out"));
  });

  proxyReq.on("error", (err) => {
    logger.warn(`Proxy error -> ${target.name} (${req.method} ${req.url}): ${err.message}`);
    if (!res.headersSent) {
      res.status(502).json({
        status: "error",
        message: `${target.name} is temporarily unavailable`,
      });
    } else {
      res.end();
    }
  });

  req.on("aborted", () => {
    proxyReq.destroy();
  });

  req.pipe(proxyReq);
}

function proxyWebSocketUpgrade(req, clientSocket, head, target) {
  const upstreamUrl = new URL(target.url);
  const isTls = upstreamUrl.protocol === "https:" || upstreamUrl.protocol === "wss:";
  const port = Number(upstreamUrl.port) || (isTls ? 443 : 80);

  const upstreamSocket = isTls
    ? tls.connect({ host: upstreamUrl.hostname, port, servername: upstreamUrl.hostname })
    : net.connect({ host: upstreamUrl.hostname, port });

  const cleanup = () => {
    if (!clientSocket.destroyed) clientSocket.destroy();
    if (!upstreamSocket.destroyed) upstreamSocket.destroy();
  };

  upstreamSocket.on("error", (err) => {
    logger.warn(`WebSocket proxy error -> ${target.name}: ${err.message}`);
    if (!clientSocket.destroyed) {
      clientSocket.write("HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n");
    }
    cleanup();
  });

  clientSocket.on("error", cleanup);
  clientSocket.on("close", () => {
    if (!upstreamSocket.destroyed) upstreamSocket.destroy();
  });
  upstreamSocket.on("close", () => {
    if (!clientSocket.destroyed) clientSocket.destroy();
  });

  upstreamSocket.on("connect", () => {
    const lines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
    const hasForwardedProto = Boolean(req.headers["x-forwarded-proto"]);
    const hasForwardedHost = Boolean(req.headers["x-forwarded-host"]);

    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const key = req.rawHeaders[i];
      const value = req.rawHeaders[i + 1];
      if (key.toLowerCase() === "host") {
        lines.push(`Host: ${upstreamUrl.host}`);
      } else {
        lines.push(`${key}: ${value}`);
      }
    }

    if (!hasForwardedProto) {
      lines.push("x-forwarded-proto: http");
    }
    if (!hasForwardedHost && req.headers.host) {
      lines.push(`x-forwarded-host: ${req.headers.host}`);
    }

    lines.push("", "");
    upstreamSocket.write(lines.join("\r\n"));
    if (head && head.length > 0) {
      upstreamSocket.write(head);
    }

    upstreamSocket.pipe(clientSocket);
    clientSocket.pipe(upstreamSocket);
  });
}

async function fetchServiceHealth(name, baseUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(`${baseUrl}/health`, { signal: controller.signal });
    const data = await res.json().catch(() => null);
    return {
      name,
      url: baseUrl,
      healthy: res.ok && data?.status === "ok",
      statusCode: res.status,
      details: data || { status: res.ok ? "ok" : "error" },
    };
  } catch (err) {
    return {
      name,
      url: baseUrl,
      healthy: false,
      statusCode: 503,
      error: err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function createGatewayApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(cors(corsOptions));

  app.get("/", (req, res) => {
    res.send("API is running 🚀");
  });

  const handleHealth = async (req, res) => {
    const targets = [
      ["auth-service", SERVICE_URLS.auth],
      ["chat-service", SERVICE_URLS.chat],
      ["status-service", SERVICE_URLS.status],
      ["ai-service", SERVICE_URLS.ai],
      ["realtime-service", SERVICE_URLS.realtime],
    ];
    const results = await Promise.all(
      targets.map(([name, url]) => fetchServiceHealth(name, url)),
    );
    const services = Object.fromEntries(
      results.map(({ name, ...rest }) => [name, rest]),
    );
    const allHealthy = results.every((r) => r.healthy);

    res.status(allHealthy ? 200 : 503).json({
      service: "api-gateway",
      status: allHealthy ? "ok" : "degraded",
      port: PORTS.gateway,
      pid: process.pid,
      uptimeSeconds: Math.floor(process.uptime()),
      services,
      timestamp: new Date().toISOString(),
    });
  };

  app.get("/health", handleHealth);
  app.get("/api/health", handleHealth);

  app.use((req, res) => {
    const target = resolveTarget(req.url);
    if (target?.blocked) {
      return res.status(403).json({ status: "error", message: "Forbidden" });
    }
    if (!target) {
      return res.status(404).json({
        status: "error",
        message: `Route not found: ${req.method} ${req.url}`,
      });
    }
    return proxyHttpRequest(req, res, target);
  });

  return app;
}

export function startGateway() {
  const app = createGatewayApp();
  const server = http.createServer(app);

  server.on("upgrade", (req, socket, head) => {
    const target = resolveTarget(req.url);
    if (!target || target.blocked || target.name !== "realtime-service") {
      socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    proxyWebSocketUpgrade(req, socket, head, target);
  });

  server.listen(PORTS.gateway, () => {
    logger.info(`Listening on http://localhost:${PORTS.gateway}`);
    logger.info(`  /api/auth/*           -> ${SERVICE_URLS.auth}`);
    logger.info(`  /api/chat/*           -> ${SERVICE_URLS.chat}`);
    logger.info(`  /api/status/*         -> ${SERVICE_URLS.status}`);
    logger.info(`  /api/chat/(ai routes) -> ${SERVICE_URLS.ai}`);
    logger.info(`  /uploads/ai-generated -> ${SERVICE_URLS.ai}`);
    logger.info(`  /socket.io/* (HTTP+WS)-> ${SERVICE_URLS.realtime}`);
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down gateway...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  return { app, server };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(fileURLToPath(import.meta.url)).toLowerCase() ===
    path.resolve(process.argv[1]).toLowerCase();

if (isDirectRun) {
  startGateway();
}
