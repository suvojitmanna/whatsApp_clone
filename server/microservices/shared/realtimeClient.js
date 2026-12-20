import { INTERNAL_HEADER, INTERNAL_SECRET, SERVICE_URLS } from "./env.js";
import { createLogger } from "./logger.js";

const internalHeaders = () => ({
  "Content-Type": "application/json",
  [INTERNAL_HEADER]: INTERNAL_SECRET,
});

async function postInternal(url, body, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    return await res.json().catch(() => ({ ok: true }));
  } finally {
    clearTimeout(timer);
  }
}

export class RemoteSocketUserMap extends Map {
  syncSnapshot(entries = []) {
    this.clear();
    for (const [userId, socketId] of entries) {
      if (userId) {
        super.set(String(userId), socketId || String(userId));
      }
    }
  }
}

export function createRealtimeClient(serviceName = "service") {
  const logger = createLogger(`${serviceName}:realtime-bridge`);
  const baseUrl = SERVICE_URLS.realtime;
  const socketUserMap = new RemoteSocketUserMap();

  let stopped = false;
  let reconnectTimer = null;
  let streamController = null;
  let consecutiveFailures = 0;

  const emitRemote = (targets, event, payload) => {
    postInternal(`${baseUrl}/internal/realtime/emit`, {
      targets,
      event,
      payload,
    }).catch((err) => {
      logger.warn(`Failed to emit "${event}": ${err.message}`);
    });
  };

  const ioProxy = {
    emit(event, payload) {
      emitRemote(null, event, payload);
      return ioProxy;
    },
    to(target) {
      const list = Array.isArray(target) ? target : [target];
      const normalized = list
        .filter((t) => t !== undefined && t !== null && t !== "")
        .map(String);

      return {
        emit(event, payload) {
          if (normalized.length > 0) {
            emitRemote(normalized, event, payload);
          }
          return this;
        },
        to(extraTarget) {
          const next = [
            ...normalized,
            ...(Array.isArray(extraTarget) ? extraTarget : [extraTarget])
              .filter((t) => t !== undefined && t !== null && t !== "")
              .map(String),
          ];
          return ioProxy.to(next);
        },
      };
    },
    in(target) {
      return ioProxy.to(target);
    },
    sockets: {
      adapter: {
        rooms: {
          get(roomId) {
            const key = String(roomId || "");
            if (!socketUserMap.has(key)) return undefined;
            return new Set([socketUserMap.get(key)]);
          },
        },
      },
    },
    socketUserMap,
  };

  const connectPresenceStream = async () => {
    if (stopped) return;
    streamController = new AbortController();

    try {
      const res = await fetch(`${baseUrl}/internal/realtime/presence-stream`, {
        headers: {
          [INTERNAL_HEADER]: INTERNAL_SECRET,
          Accept: "text/event-stream",
        },
        signal: streamController.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Presence stream HTTP ${res.status}`);
      }
      consecutiveFailures = 0;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);

          for (const line of chunk.split("\n")) {
            if (!line.startsWith("data:")) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const msg = JSON.parse(raw);
              if (msg.type === "snapshot" && Array.isArray(msg.entries)) {
                socketUserMap.syncSnapshot(msg.entries);
              } else if (msg.type === "online" && msg.userId) {
                socketUserMap.set(
                  String(msg.userId),
                  msg.socketId || String(msg.userId),
                );
              } else if (msg.type === "offline" && msg.userId) {
                socketUserMap.delete(String(msg.userId));
              }
            } catch (e) {
              console.log(e);
            }
          }
          boundary = buffer.indexOf("\n\n");
        }
      }
    } catch (err) {
      if (!stopped && err.name !== "AbortError") {
        consecutiveFailures += 1;
        const isConnRefused = err.cause?.code === "ECONNREFUSED";
        if (!isConnRefused || consecutiveFailures === 1 || consecutiveFailures % 10 === 0) {
          logger.warn(
            `Presence stream unavailable (${err.cause?.message || err.message}), retrying...`,
          );
        }
      }
    }

    if (!stopped) {
      reconnectTimer = setTimeout(connectPresenceStream, 1500);
      reconnectTimer.unref?.();
    }
  };

  connectPresenceStream();

  const middleware = (req, res, next) => {
    req.io = ioProxy;
    req.socketUserMap = socketUserMap;
    next();
  };

  const close = () => {
    stopped = true;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    streamController?.abort();
  };

  return {
    io: ioProxy,
    socketUserMap,
    middleware,
    close,
  };
}
