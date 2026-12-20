import http from "http";
import connectDb from "../../config/dbConnect.js";
import { initializeSocket } from "../../services/socketService.js";
import { PORTS } from "../shared/env.js";
import {
  createServiceApp,
  startServiceServer,
  verifyInternalRequest,
} from "../shared/createServiceApp.js";

let ioRef = null;
const sseClients = new Set();

const { app, logger } = createServiceApp({
  serviceName: "realtime-service",
  port: PORTS.realtime,
  routes: ["/socket.io/*"],
  requiresDb: true,
  enableCors: false,
  healthExtra: () => ({
    onlineUsers: ioRef?.socketUserMap?.size || 0,
    connectedSockets: ioRef?.engine?.clientsCount || 0,
    presenceSubscribers: sseClients.size,
  }),
});

const server = http.createServer(app);
const io = initializeSocket(server);
ioRef = io;

const broadcastPresence = (event) => {
  const data = `data: ${JSON.stringify(event)}\n\n`;
  for (const clientRes of sseClients) {
    try {
      clientRes.write(data);
    } catch {
      sseClients.delete(clientRes);
    }
  }
};

io.presenceEvents?.on("change", broadcastPresence);

const keepAliveTimer = setInterval(() => {
  for (const clientRes of sseClients) {
    try {
      clientRes.write(": ping\n\n");
    } catch {
      sseClients.delete(clientRes);
    }
  }
}, 25000);
keepAliveTimer.unref?.();

app.post("/internal/realtime/emit", verifyInternalRequest, (req, res) => {
  const { targets, event, payload } = req.body || {};
  if (!event || typeof event !== "string") {
    return res
      .status(400)
      .json({ ok: false, message: "event name is required" });
  }

  try {
    if (!Array.isArray(targets) || targets.length === 0) {
      io.emit(event, payload);
    } else {
      const uniqueTargets = [...new Set(targets.map(String).filter(Boolean))];
      for (const target of uniqueTargets) {
        io.to(target).emit(event, payload);
      }
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    logger.error(`Error emitting "${event}":`, err.message);
    return res.status(500).json({ ok: false, message: err.message });
  }
});

app.get(
  "/internal/realtime/presence-stream",
  verifyInternalRequest,
  (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });

    const snapshot = {
      type: "snapshot",
      entries: Array.from(io.socketUserMap?.entries?.() || []),
    };
    res.write(`data: ${JSON.stringify(snapshot)}\n\n`);
    sseClients.add(res);

    req.on("close", () => {
      sseClients.delete(res);
    });
  },
);

app.get(
  "/internal/realtime/online/:userId",
  verifyInternalRequest,
  (req, res) => {
    const userId = String(req.params.userId || "");
    const socketId = io.socketUserMap?.get?.(userId) || null;
    return res.status(200).json({
      userId,
      isOnline: Boolean(socketId),
      socketId,
    });
  },
);

app.get("/internal/realtime/stats", verifyInternalRequest, (req, res) => {
  return res.status(200).json({
    onlineUsers: io.socketUserMap?.size || 0,
    connectedSockets: io.engine?.clientsCount || 0,
  });
});

connectDb();

startServiceServer({
  app,
  server,
  serviceName: "realtime-service",
  port: PORTS.realtime,
  onShutdown: async () => {
    clearInterval(keepAliveTimer);
    for (const clientRes of sseClients) {
      try {
        clientRes.end();
      } catch (e) {
        console.log(e);
      }
    }
    sseClients.clear();
    await new Promise((resolve) => io.close(() => resolve()));
  },
});
