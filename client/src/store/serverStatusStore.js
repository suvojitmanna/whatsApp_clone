import { create } from "zustand";

const getBackendBaseUrl = () => {
  const rawApiUrl =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "http://localhost:5000" : "");
  return rawApiUrl.trim().replace(/\/+$/, "");
};

export const RETRY_DELAYS_SECONDS = [2, 3, 4, 5];
const CORE_SERVICES = ["auth-service", "chat-service", "realtime-service"];
const HEALTH_TIMEOUT_MS = 4500;
const SOCKET_DISCONNECT_GRACE_MS = 1200;
const CONFIG_RELOAD_STORAGE_KEY = "whatsapp_api_config_reload";
const CONFIG_RELOAD_COOLDOWN_MS = 15000;

let activeCheckPromise = null;
let countdownTimer = null;
let socketGraceTimer = null;
let listenersAttached = false;
let recoveryTimer = null;
let onOnlineHandler = null;
let onOfflineHandler = null;
let onVisibilityHandler = null;
let onFocusHandler = null;

function normalizeBaseUrl(url) {
  return String(url || "")
    .trim()
    .replace(/\/+$/, "");
}

function isLocalhostUrl(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(
    String(url || ""),
  );
}

function isValidHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function canReloadForConfig(nextApiUrl) {
  try {
    const raw = sessionStorage.getItem(CONFIG_RELOAD_STORAGE_KEY);
    if (!raw) return true;
    const prev = JSON.parse(raw);
    if (
      prev?.url === nextApiUrl &&
      Date.now() - Number(prev?.at || 0) < CONFIG_RELOAD_COOLDOWN_MS
    ) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

function markReloadedForConfig(nextApiUrl) {
  try {
    sessionStorage.setItem(
      CONFIG_RELOAD_STORAGE_KEY,
      JSON.stringify({ url: nextApiUrl, at: Date.now() }),
    );
  } catch (e) {
    console.log("Storage error in serverStatusStore", e);
  }
}

async function tryReloadForUpdatedApiConfig(currentBaseUrl) {
  if (
    typeof window === "undefined" ||
    !currentBaseUrl ||
    isLocalhostUrl(currentBaseUrl)
  ) {
    return false;
  }

  const configController = new AbortController();
  const configTimer = setTimeout(() => configController.abort(), 3000);

  try {
    const res = await fetch(`/api-config.json?t=${Date.now()}`, {
      method: "GET",
      cache: "no-store",
      signal: configController.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(configTimer);

    if (!res.ok) return false;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return false;

    const payload = await res.json().catch(() => null);
    const nextApiUrl = normalizeBaseUrl(payload?.apiUrl);

    if (
      !nextApiUrl ||
      !isValidHttpUrl(nextApiUrl) ||
      nextApiUrl === currentBaseUrl ||
      !canReloadForConfig(nextApiUrl)
    ) {
      return false;
    }

    const probeController = new AbortController();
    const probeTimer = setTimeout(
      () => probeController.abort(),
      HEALTH_TIMEOUT_MS,
    );
    try {
      const probeRes = await fetch(`${nextApiUrl}/api/health`, {
        method: "GET",
        cache: "no-store",
        signal: probeController.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(probeTimer);

      const reachable =
        probeRes.ok ||
        (!isGatewayErrorStatus(probeRes.status) && probeRes.status < 500);

      if (!reachable) return false;

      clearCountdownTimer();
      markReloadedForConfig(nextApiUrl);
      window.location.reload();
      return true;
    } catch {
      clearTimeout(probeTimer);
      return false;
    }
  } catch {
    clearTimeout(configTimer);
    return false;
  }
}

function isGatewayErrorStatus(status) {
  return (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    (status >= 520 && status <= 530)
  );
}

function getNextRetryDelay(retryCount) {
  const idx = Math.min(
    Math.max(0, retryCount - 1),
    RETRY_DELAYS_SECONDS.length - 1,
  );
  return RETRY_DELAYS_SECONDS[idx];
}

function clearCountdownTimer() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function clearSocketGraceTimer() {
  if (socketGraceTimer) {
    clearTimeout(socketGraceTimer);
    socketGraceTimer = null;
  }
}

function clearRecoveryTimer() {
  if (recoveryTimer) {
    clearTimeout(recoveryTimer);
    recoveryTimer = null;
  }
}

function notifyRecovered() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("server_recovered"));
  }
}

function isCoreDegraded(payload) {
  const services = payload?.services;
  if (!services || typeof services !== "object") return false;
  const coreEntries = CORE_SERVICES.map((name) => services[name]).filter(
    Boolean,
  );
  if (coreEntries.length === 0) return false;
  return coreEntries.every((entry) => !entry.healthy);
}

function startCountdownLoop(get, set) {
  clearCountdownTimer();
  countdownTimer = setInterval(() => {
    const state = get();
    if (
      (state.status !== "offline" && state.status !== "degraded") ||
      !state.autoRetryEnabled ||
      state.isChecking
    ) {
      return;
    }

    if (state.nextRetryIn <= 1) {
      state.checkHealth({ silent: true, manual: false });
    } else {
      set({ nextRetryIn: state.nextRetryIn - 1 });
    }
  }, 1000);
}

const useServerStatusStore = create((set, get) => ({
  status: "online",
  reason: null,
  errorCode: null,
  errorMessage: null,
  lastCheckedAt: null,
  disconnectedAt: null,
  retryCount: 0,
  nextRetryIn: RETRY_DELAYS_SECONDS[0],
  autoRetryEnabled: true,
  isChecking: false,
  justRecovered: false,
  serviceHealth: null,
  endpoint: getBackendBaseUrl(),
  announcement: "",

  setAutoRetryEnabled: (enabled) => {
    set({
      autoRetryEnabled: Boolean(enabled),
      announcement: enabled ? "Auto-retry resumed." : "Auto-retry paused.",
    });

    const state = get();
    if (
      enabled &&
      (state.status === "offline" || state.status === "degraded")
    ) {
      set({ nextRetryIn: RETRY_DELAYS_SECONDS[0] });
      startCountdownLoop(get, set);
    } else if (!enabled) {
      clearCountdownTimer();
    }
  },

  toggleAutoRetry: () => {
    const { autoRetryEnabled, setAutoRetryEnabled } = get();
    setAutoRetryEnabled(!autoRetryEnabled);
  },

  markOnline: () => {
    const prev = get();
    const wasDown = prev.status === "offline" || prev.status === "degraded";
    clearCountdownTimer();
    clearSocketGraceTimer();

    if (!wasDown) {
      if (prev.isChecking) {
        set({ isChecking: false, lastCheckedAt: Date.now() });
      }
      return;
    }

    set({
      status: "online",
      reason: null,
      errorCode: null,
      errorMessage: null,
      lastCheckedAt: Date.now(),
      disconnectedAt: null,
      retryCount: 0,
      nextRetryIn: RETRY_DELAYS_SECONDS[0],
      isChecking: false,
      justRecovered: true,
      serviceHealth: null,
      announcement: "Connection restored. Back online.",
    });

    clearRecoveryTimer();
    recoveryTimer = setTimeout(() => {
      set({ justRecovered: false });
    }, 3500);

    notifyRecovered();
  },

  markUnavailable: ({
    status = "offline",
    reason = "server_stopped",
    errorCode = null,
    errorMessage = null,
    serviceHealth = null,
  } = {}) => {
    const prev = get();
    const wasDown = prev.status === "offline" || prev.status === "degraded";
    const nextRetryCount = prev.retryCount + 1;
    const nextDelay = getNextRetryDelay(nextRetryCount);

    let nextAnnouncement = prev.announcement;
    if (!wasDown) {
      if (reason === "network_offline") {
        nextAnnouncement =
          "You appear to be offline. Check your internet connection.";
      } else if (status === "degraded") {
        nextAnnouncement =
          "Server services are temporarily unavailable. Retrying automatically.";
      } else {
        nextAnnouncement =
          "Unable to reach the server. Retrying automatically.";
      }
    }

    set({
      status,
      reason,
      errorCode,
      errorMessage,
      lastCheckedAt: Date.now(),
      disconnectedAt: prev.disconnectedAt || Date.now(),
      retryCount: nextRetryCount,
      nextRetryIn: nextDelay,
      isChecking: false,
      justRecovered: false,
      serviceHealth,
      announcement: nextAnnouncement,
    });

    if (get().autoRetryEnabled) {
      startCountdownLoop(get, set);
    }
  },

  checkHealth: async ({ silent = false, manual = false, hint = null } = {}) => {
    if (activeCheckPromise) {
      return activeCheckPromise;
    }

    const baseUrl = getBackendBaseUrl();
    set({
      endpoint: baseUrl,
      isChecking: true,
      ...(manual ? { announcement: "Checking server connection…" } : {}),
    });

    activeCheckPromise = (async () => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        get().markUnavailable({
          status: "offline",
          reason: "network_offline",
          errorCode: "OFFLINE",
          errorMessage: "No internet connection detected on this device.",
        });
        return false;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

      try {
        const healthUrl = `${baseUrl}/api/health`;
        const response = await fetch(healthUrl, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          get().markOnline();
          return true;
        }

        if (response.status === 503) {
          const payload = await response.json().catch(() => null);
          if (payload?.services && !isCoreDegraded(payload)) {
            get().markOnline();
            return true;
          }

          const reloading = await tryReloadForUpdatedApiConfig(baseUrl);
          if (reloading) {
            set({
              announcement: "New server address found. Reloading app…",
            });
            return true;
          }

          get().markUnavailable({
            status: payload?.services ? "degraded" : "offline",
            reason: payload?.services ? "service_degraded" : "gateway_error",
            errorCode: 503,
            errorMessage: payload?.services
              ? "Core backend services are currently offline."
              : "The server returned 503 Service Unavailable.",
            serviceHealth: payload?.services || null,
          });
          return false;
        }

        if (isGatewayErrorStatus(response.status)) {
          const reloading = await tryReloadForUpdatedApiConfig(baseUrl);
          if (reloading) {
            set({
              announcement: "New server address found. Reloading app…",
            });
            return true;
          }

          get().markUnavailable({
            status: "offline",
            reason: "gateway_error",
            errorCode: response.status,
            errorMessage:
              response.status === 530
                ? "The backend tunnel is currently offline (Error 530)."
                : `The backend gateway responded with HTTP ${response.status}.`,
          });
          return false;
        }

        get().markOnline();
        return true;
      } catch (err) {
        clearTimeout(timeoutId);
        const isTimeout = err?.name === "AbortError";
        const isOffline =
          typeof navigator !== "undefined" && navigator.onLine === false;

        if (!isOffline) {
          const reloading = await tryReloadForUpdatedApiConfig(baseUrl);
          if (reloading) {
            set({
              announcement: "New server address found. Reloading app…",
            });
            return true;
          }
        }

        get().markUnavailable({
          status: "offline",
          reason: isOffline
            ? "network_offline"
            : isTimeout
              ? "timeout"
              : "server_stopped",
          errorCode:
            hint?.statusCode ||
            hint?.errorCode ||
            (isOffline
              ? "OFFLINE"
              : isTimeout
                ? "TIMEOUT"
                : "ERR_CONNECTION_REFUSED"),
          errorMessage: isOffline
            ? "No internet connection detected on this device."
            : isTimeout
              ? "The server did not respond in time."
              : hint?.message || "Could not connect to the backend server.",
        });

        if (!silent && manual) {
          set({ announcement: "Server is still unreachable." });
        }
        return false;
      } finally {
        activeCheckPromise = null;
      }
    })();

    return activeCheckPromise;
  },

  reportConnectionSuccess: () => {
    const { status } = get();
    if (status === "offline" || status === "degraded") {
      get().markOnline();
    }
  },

  reportConnectionFailure: (hint = null, { immediate = false } = {}) => {
    const state = get();
    if (state.status === "offline" || state.status === "degraded") {
      return;
    }

    const trigger = () => {
      get().checkHealth({ silent: true, manual: false, hint });
    };

    if (immediate) {
      clearSocketGraceTimer();
      trigger();
      return;
    }

    if (socketGraceTimer) return;
    socketGraceTimer = setTimeout(() => {
      socketGraceTimer = null;
      trigger();
    }, SOCKET_DISCONNECT_GRACE_MS);
  },

  startMonitoring: () => {
    if (listenersAttached || typeof window === "undefined") {
      return;
    }
    listenersAttached = true;

    onOnlineHandler = () => {
      get().checkHealth({ silent: true, manual: false });
    };

    onOfflineHandler = () => {
      get().markUnavailable({
        status: "offline",
        reason: "network_offline",
        errorCode: "OFFLINE",
        errorMessage: "No internet connection detected on this device.",
      });
    };

    onVisibilityHandler = () => {
      if (document.visibilityState === "visible") {
        const { status } = get();
        if (status === "offline" || status === "degraded") {
          get().checkHealth({ silent: true, manual: false });
        }
      }
    };

    onFocusHandler = () => {
      const { status } = get();
      if (status === "offline" || status === "degraded") {
        get().checkHealth({ silent: true, manual: false });
      }
    };

    window.addEventListener("online", onOnlineHandler);
    window.addEventListener("offline", onOfflineHandler);
    window.addEventListener("focus", onFocusHandler);
    document.addEventListener("visibilitychange", onVisibilityHandler);

    get().checkHealth({ silent: true, manual: false });
  },

  stopMonitoring: () => {
    if (typeof window !== "undefined" && listenersAttached) {
      window.removeEventListener("online", onOnlineHandler);
      window.removeEventListener("offline", onOfflineHandler);
      window.removeEventListener("focus", onFocusHandler);
      document.removeEventListener("visibilitychange", onVisibilityHandler);
      listenersAttached = false;
    }
    clearCountdownTimer();
    clearSocketGraceTimer();
    clearRecoveryTimer();
  },
}));

export { isGatewayErrorStatus };
export default useServerStatusStore;
