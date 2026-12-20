import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { PORTS, SERVER_ROOT, SERVICE_URLS } from "./shared/env.js";
import { createLogger } from "./shared/logger.js";

const logger = createLogger("orchestrator");
const SERVICES = [
  {
    name: "realtime-service",
    port: PORTS.realtime,
    entry: "microservices/realtime-service/index.js",
  },
  {
    name: "auth-service",
    port: PORTS.auth,
    entry: "microservices/auth-service/index.js",
  },
  {
    name: "chat-service",
    port: PORTS.chat,
    entry: "microservices/chat-service/index.js",
  },
  {
    name: "status-service",
    port: PORTS.status,
    entry: "microservices/status-service/index.js",
  },
  {
    name: "ai-service",
    port: PORTS.ai,
    entry: "microservices/ai-service/index.js",
  },
  {
    name: "api-gateway",
    port: PORTS.gateway,
    entry: "microservices/gateway/index.js",
  },
];

async function waitForHealth(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/health`, {
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok || res.status === 503) return true;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (lastError) {
    logger.warn(
      `Health check timed out for ${url}: ${lastError.cause?.message || lastError.message}`,
    );
  }
  return false;
}

function pipePrefixed(stream, prefix, target) {
  if (!stream) return;
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim().length > 0) {
        target.write(`${line.startsWith("[") ? line : `${prefix} ${line}`}\n`);
      }
    }
  });
  stream.on("end", () => {
    if (buffer.trim().length > 0) {
      target.write(
        `${buffer.startsWith("[") ? buffer : `${prefix} ${buffer}`}\n`,
      );
    }
  });
}

export async function startAllServices() {
  const children = new Map();
  let shuttingDown = false;

  const stopAll = (exitCode = 0, signal = "SIGTERM") => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`Stopping all ${children.size} microservice processes...`);

    for (const [, child] of children.entries()) {
      if (!child.killed && child.exitCode === null) {
        try {
          child.kill(signal);
        } catch (e) {
          console.log(e);
        }
      }
    }

    const forceTimer = setTimeout(() => {
      for (const [, child] of children.entries()) {
        if (child.exitCode === null) {
          try {
            child.kill("SIGKILL");
          } catch (e) {
            console.log(e);
          }
        }
      }
      process.exit(exitCode);
    }, 4000);
    forceTimer.unref();

    Promise.all(
      Array.from(children.values()).map(
        (child) =>
          new Promise((resolve) => {
            if (child.exitCode !== null) return resolve();
            child.once("exit", resolve);
          }),
      ),
    ).then(() => {
      clearTimeout(forceTimer);
      process.exit(exitCode);
    });
  };

  process.once("SIGINT", () => stopAll(0, "SIGINT"));
  process.once("SIGTERM", () => stopAll(0, "SIGTERM"));

  const spawnService = (svc) => {
    const child = spawn(process.execPath, [svc.entry], {
      cwd: SERVER_ROOT,
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"],
    });

    children.set(svc.name, child);
    pipePrefixed(child.stdout, `[${svc.name}]`, process.stdout);
    pipePrefixed(child.stderr, `[${svc.name}]`, process.stderr);

    child.on("exit", (code, sig) => {
      children.delete(svc.name);
      if (!shuttingDown) {
        logger.error(
          `${svc.name} exited unexpectedly (code=${code}, signal=${sig})`,
        );
        if (svc.name === "api-gateway") {
          stopAll(code || 1);
        }
      }
    });

    return child;
  };
  logger.info("Starting WhatsApp microservices cluster...");

  const realtimeSvc = SERVICES[0];
  spawnService(realtimeSvc);
  const rtReady = await waitForHealth(SERVICE_URLS.realtime, 20000);
  logger.info(`realtime-service ${rtReady ? "ready" : "still starting"} on :${realtimeSvc.port}`);

  const domainServices = SERVICES.slice(1, -1);
  for (const svc of domainServices) {
    spawnService(svc);
  }
  await Promise.all(
    domainServices.map(async (svc) => {
      const ready = await waitForHealth(`http://127.0.0.1:${svc.port}`, 35000);
      logger.info(`${svc.name} ${ready ? "ready" : "still starting"} on :${svc.port}`);
    }),
  );

  const gatewaySvc = SERVICES[SERVICES.length - 1];
  spawnService(gatewaySvc);
  const gwReady = await waitForHealth(SERVICE_URLS.gateway, 15000);
  logger.info(`api-gateway ${gwReady ? "ready" : "still starting"} on :${gatewaySvc.port}`);
  logger.info(`All services online. Gateway: http://localhost:${PORTS.gateway}`);
  logger.info(`Aggregated health: http://localhost:${PORTS.gateway}/api/health`);

  return { stopAll, children };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(fileURLToPath(import.meta.url)).toLowerCase() ===
    path.resolve(process.argv[1]).toLowerCase();

if (isDirectRun) {
  startAllServices().catch((err) => {
    logger.error("Failed to start microservices:", err);
    process.exit(1);
  });
}
