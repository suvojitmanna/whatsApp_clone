import { useEffect, useMemo, useRef, useState } from "react";
import { FaLock, FaWhatsapp } from "react-icons/fa6";
import {
  MdCheck,
  MdChevronRight,
  MdContentCopy,
  MdPause,
  MdPlayArrow,
  MdRefresh,
  MdReplay,
} from "react-icons/md";
import useServerStatusStore, {
  RETRY_DELAYS_SECONDS,
} from "../../store/serverStatusStore";
import useThemeStore from "../../store/themeStore";
import { DisconnectedIllustration } from "./Icons";

const REASON_COPY = {
  network_offline: {
    badge: "No internet",
    title: "You're offline",
    subtitle: "Check your Wi-Fi or mobile data connection. WhatsApp will reconnect automatically once you're back online.",
    accent: "amber",
  },
  timeout: {
    badge: "Timed out",
    title: "Server took too long to respond",
    subtitle: "The backend might be starting up, overloaded, or temporarily stopped. We'll keep checking in the background.",
    accent: "amber",
  },
  gateway_error: {
    badge: "Unavailable",
    title: "Server is unavailable",
    subtitle: "The backend gateway or tunnel isn't responding right now. Your saved chats and drafts are safe.",
    accent: "rose",
  },
  service_degraded: {
    badge: "Degraded",
    title: "Core services are offline",
    subtitle: "The API gateway is running, but essential backend services aren't responding yet.",
    accent: "amber",
  },
  server_stopped: {
    badge: "Server offline",
    title: "Can't reach the server",
    subtitle: "The backend server appears to be stopped or unreachable. Start the server and this page will reconnect automatically.",
    accent: "rose",
  },
};

const SERVICE_LABELS = {
  "auth-service": "Auth Service",
  "chat-service": "Chat Service",
  "status-service": "Status Service",
  "ai-service": "AI Service",
  "realtime-service": "Realtime Service",
};

const formatClockTime = (timestamp) => {
  if (!timestamp) return "Just now";
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "—";
  }
};

const formatDuration = (fromMs, nowMs) => {
  if (!fromMs) return "0s";
  const totalSeconds = Math.max(0, Math.floor((nowMs - fromMs) / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) return `${minutes}m ${seconds}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
};

const getMaxDelayForRetry = (retryCount) => {
  const idx = Math.min(
    Math.max(0, retryCount - 1),
    RETRY_DELAYS_SECONDS.length - 1,
  );
  return RETRY_DELAYS_SECONDS[idx];
};

const ServerOfflinePage = () => {
  const { theme } = useThemeStore();
  const isDark = theme === "dark";

  const reason = useServerStatusStore((s) => s.reason);
  const errorCode = useServerStatusStore((s) => s.errorCode);
  const errorMessage = useServerStatusStore((s) => s.errorMessage);
  const lastCheckedAt = useServerStatusStore((s) => s.lastCheckedAt);
  const disconnectedAt = useServerStatusStore((s) => s.disconnectedAt);
  const retryCount = useServerStatusStore((s) => s.retryCount);
  const nextRetryIn = useServerStatusStore((s) => s.nextRetryIn);
  const autoRetryEnabled = useServerStatusStore((s) => s.autoRetryEnabled);
  const isChecking = useServerStatusStore((s) => s.isChecking);
  const serviceHealth = useServerStatusStore((s) => s.serviceHealth);
  const endpoint = useServerStatusStore((s) => s.endpoint);
  const announcement = useServerStatusStore((s) => s.announcement);
  const checkHealth = useServerStatusStore((s) => s.checkHealth);
  const toggleAutoRetry = useServerStatusStore((s) => s.toggleAutoRetry);

  const [showDetails, setShowDetails] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const headingRef = useRef(null);
  const copyTimerRef = useRef(null);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const copy = REASON_COPY[reason] || REASON_COPY.server_stopped;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${copy.badge} | WhatsApp`;
    return () => {
      document.title = previousTitle;
    };
  }, [copy.badge]);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const frame = requestAnimationFrame(() => {
      headingRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
      if (previouslyFocused && previouslyFocused.isConnected) {
        requestAnimationFrame(() => {
          previouslyFocused.focus();
        });
      }
    };
  }, []);

  useEffect(() => {
    if (!showDetails) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [showDetails]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isLocalEndpoint = useMemo(() => {
    const target = endpoint || "";
    return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?/i.test(target);
  }, [endpoint]);

  const maxDelay = getMaxDelayForRetry(retryCount);
  const progressPct = isChecking
    ? 100
    : autoRetryEnabled
      ? Math.max(4, Math.min(100, ((maxDelay - nextRetryIn) / maxDelay) * 100))
      : 0;

  const badgeColors = isChecking
    ? isDark
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : "bg-emerald-50 text-emerald-800 border-emerald-600/25"
    : copy.accent === "amber"
      ? isDark
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-amber-50 text-amber-800 border-amber-600/25"
      : isDark
        ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
        : "bg-rose-50 text-rose-800 border-rose-600/25";

  const dotColor = isChecking
    ? isDark
      ? "bg-emerald-400"
      : "bg-emerald-600"
    : copy.accent === "amber"
      ? isDark
        ? "bg-amber-400"
        : "bg-amber-600"
      : isDark
        ? "bg-rose-400"
        : "bg-rose-600";

  const handleRetry = () => {
    if (isChecking) return;
    checkHealth({ silent: false, manual: true });
  };

  const handleReload = () => {
    window.location.reload();
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText("npm run start:microservices");
      setCopiedCmd(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCmd(false), 2000);
    } catch (error) {
      console.error("Clipboard API may be blocked in restricted contexts", error);
    }
  };

  const serviceEntries = useMemo(() => {
    if (!serviceHealth || typeof serviceHealth !== "object") return [];
    return Object.entries(serviceHealth);
  }, [serviceHealth]);

  return (
    <div className={`fixed inset-0 z-[100000] flex min-h-[100dvh] w-full flex-col overflow-y-auto transition-colors duration-300 ${isDark
      ? "bg-[#0b141a] text-[#e9edef]"
      : "bg-[#f0f2f5] text-[#111b21]"
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 ${isDark ? "server-offline-grid-dark" : "server-offline-grid-light"
          }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px]"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 65% 55% at 50% 0%, rgba(0, 168, 132, 0.14), transparent 72%)"
            : "radial-gradient(ellipse 65% 55% at 50% 0%, rgba(0, 168, 132, 0.12), transparent 72%)",
        }}
      />

      <div className="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>

      <main className="relative z-10 flex flex-1 flex-col p-4 sm:p-6">
        <div className={`m-auto w-full max-w-[520px] rounded-3xl border shadow-2xl backdrop-blur-md transition-colors duration-300 shadow-emerald-200  ${isDark
          ? "border-white/10 bg-[#111b21]/92 shadow-black/50"
          : "border-[#d1d7db]/80 bg-white/95 shadow-[#111b21]/10"
          }`}
        >
          <header className={`flex items-center justify-between border-b px-6 py-4 sm:px-8 ${isDark ? "border-white/8" : "border-[#e9edef]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${isDark
                ? "bg-[#00a884]/15 text-[#25d366]"
                : "bg-[#00a884]/12 text-[#008069]"
                }`}
              >
                <FaWhatsapp className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-[15px] font-semibold tracking-tight">
                WhatsApp
              </span>
            </div>

            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badgeColors}`}>
              <span aria-hidden="true"
                className={`h-2 w-2 rounded-full ${dotColor} server-offline-dot`}
              />
              {isChecking ? "Checking…" : copy.badge}
            </span>
          </header>

          <div className="px-6 pt-7 pb-6 sm:px-8 sm:pt-8">
            <DisconnectedIllustration
              isDark={isDark}
              isChecking={isChecking}
              accent={copy.accent}
            />

            <div className="mt-4 text-center">
              <h1
                id="server-offline-heading"
                ref={headingRef}
                tabIndex={-1}
                className="server-focus-ring inline-block rounded-lg text-[24px] font-semibold tracking-tight sm:text-[27px]"
              >
                {copy.title}
              </h1>

              <p
                id="server-offline-description"
                className={`mx-auto mt-2.5 max-w-[400px] text-[14.5px] leading-relaxed ${isDark ? "text-[#9db0bc]" : "text-[#485862]"
                  }`}
              >
                {copy.subtitle}
              </p>
            </div>

            <div className={`mt-6 overflow-hidden rounded-2xl border p-4 ${isDark
              ? "border-white/8 bg-[#182229]"
              : "border-[#e2e8ec] bg-[#f5f7f8]"
              }`}
            >
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span
                  className={`font-medium ${isDark ? "text-[#d5e0e6]" : "text-[#1f2c33]"
                    }`}
                >
                  {isChecking
                    ? "Checking server connection…"
                    : autoRetryEnabled
                      ? `Retrying automatically in ${nextRetryIn}s`
                      : "Auto-retry is paused"}
                </span>

                <span
                  className={`shrink-0 text-xs tabular-nums ${isDark ? "text-[#91a5b2]" : "text-[#54656f]"
                    }`}
                >
                  Attempt {Math.max(1, retryCount)}
                </span>
              </div>

              <div
                aria-hidden="true"
                className={`relative mt-3 h-1.5 w-full overflow-hidden rounded-full ${isDark ? "bg-white/10" : "bg-[#dce3e8]"
                  }`}
              >
                {isChecking ? (
                  <div className="server-offline-indeterminate h-full w-1/3 rounded-full bg-[#00a884]" />
                ) : (
                  <div className={`h-full rounded-full transition-all duration-700 ease-linear ${autoRetryEnabled
                    ? "bg-[#00a884]"
                    : isDark
                      ? "bg-[#556873]"
                      : "bg-[#9aaab3]"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                )}
              </div>

              <div className={`mt-2.5 flex items-center justify-between text-xs ${isDark ? "text-[#91a5b2]" : "text-[#54656f]"
                }`}
              >
                <span className="truncate">
                  {errorMessage || "Waiting for server response"}
                </span>
                <span className="ml-3 shrink-0 tabular-nums">
                  Checked {formatClockTime(lastCheckedAt)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleRetry}
                aria-disabled={isChecking}
                aria-busy={isChecking}
                className={`server-focus-ring inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[14.5px] font-semibold shadow-sm transition-colors ${isDark
                  ? "bg-[#00a884] text-[#06241d] hover:bg-[#25d366] active:bg-[#00c49a]"
                  : "bg-[#008069] text-white hover:bg-[#006b57] active:bg-[#005c4b]"
                  } ${isChecking ? "cursor-wait opacity-85" : ""}`}
              >
                <MdRefresh
                  size={19}
                  aria-hidden="true"
                  className={isChecking ? "motion-safe:animate-spin" : ""}
                />
                <span>{isChecking ? "Connecting…" : "Try again"}</span>
              </button>

              <button
                type="button"
                onClick={toggleAutoRetry}
                className={`server-focus-ring inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-5 text-[14px] font-medium transition-colors ${isDark
                  ? "border-white/15 bg-white/5 text-[#e9edef] hover:bg-white/10"
                  : "border-[#cbd5db] bg-white text-[#1f2c33] hover:bg-[#f5f7f8]"
                  }`}
              >
                {autoRetryEnabled ? (
                  <>
                    <MdPause size={18} aria-hidden="true" />
                    <span>Pause auto-retry</span>
                  </>
                ) : (
                  <>
                    <MdPlayArrow size={18} aria-hidden="true" />
                    <span>Resume auto-retry</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => {
                  setNowMs(Date.now());
                  setShowDetails((prev) => !prev);
                }}
                aria-expanded={showDetails}
                aria-controls="server-offline-details"
                className={`server-focus-ring inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-medium transition-colors ${isDark
                  ? "text-[#9db0bc] hover:bg-white/5 hover:text-[#e9edef]"
                  : "text-[#485862] hover:bg-black/5 hover:text-[#111b21]"
                  }`}
              >
                <MdChevronRight
                  size={18}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${showDetails ? "rotate-90" : ""
                    }`}
                />
                <span>Connection details</span>
              </button>

              <button
                type="button"
                onClick={handleReload}
                className={`server-focus-ring inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium transition-colors ${isDark
                  ? "text-[#9db0bc] hover:bg-white/5 hover:text-[#e9edef]"
                  : "text-[#485862] hover:bg-black/5 hover:text-[#111b21]"
                  }`}
              >
                <MdReplay size={16} aria-hidden="true" />
                <span>Reload page</span>
              </button>
            </div>

            {showDetails && (
              <div
                id="server-offline-details"
                className={`mt-3 rounded-2xl border p-4 text-[13px] ${isDark
                  ? "border-white/8 bg-[#0e171d] text-[#c5d4dd]"
                  : "border-[#e2e8ec] bg-[#f8fafb] text-[#33444e]"
                  }`}
              >
                <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  <div>
                    <dt className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-[#7d93a1]" : "text-[#5c6f7a]"
                      }`}
                    >
                      Server endpoint
                    </dt>
                    <dd className="mt-0.5 truncate font-mono text-[12px]">
                      {endpoint ||
                        (typeof window !== "undefined"
                          ? window.location.origin
                          : "—")}
                    </dd>
                  </div>

                  <div>
                    <dt className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-[#7d93a1]" : "text-[#5c6f7a]"
                      }`}
                    >
                      Error code
                    </dt>
                    <dd className="mt-0.5 font-mono text-[12px]">
                      {errorCode || "ERR_CONNECTION_REFUSED"}
                    </dd>
                  </div>

                  <div>
                    <dt className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-[#7d93a1]" : "text-[#5c6f7a]"
                      }`}
                    >
                      Down for
                    </dt>
                    <dd className="mt-0.5 font-mono text-[12px] tabular-nums">
                      {formatDuration(disconnectedAt, nowMs)}
                    </dd>
                  </div>

                  <div>
                    <dt className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-[#7d93a1]" : "text-[#5c6f7a]"
                      }`}
                    >
                      Network
                    </dt>
                    <dd className="mt-0.5 font-mono text-[12px]">
                      {typeof navigator !== "undefined" && navigator.onLine
                        ? "Online"
                        : "Offline"}
                    </dd>
                  </div>
                </dl>

                {serviceEntries.length > 0 && (
                  <div className={`mt-4 border-t pt-3 ${isDark ? "border-white/8" : "border-[#e2e8ec]"
                    }`}
                  >
                    <p className={`mb-2 text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-[#7d93a1]" : "text-[#5c6f7a]"
                      }`}
                    >
                      Microservice status
                    </p>
                    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {serviceEntries.map(([key, info]) => {
                        const healthy = Boolean(info?.healthy);
                        return (
                          <li
                            key={key}
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[12px] ${isDark
                              ? "border-white/6 bg-white/3"
                              : "border-[#e2e8ec] bg-white"
                              }`}
                          >
                            <span>{SERVICE_LABELS[key] || key}</span>
                            <span className={`font-semibold ${healthy
                              ? isDark
                                ? "text-emerald-400"
                                : "text-emerald-700"
                              : isDark
                                ? "text-rose-400"
                                : "text-rose-700"
                              }`}
                            >
                              {healthy ? "Online" : "Offline"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {isLocalEndpoint && (
                  <div className={`mt-4 border-t pt-3 ${isDark ? "border-white/8" : "border-[#e2e8ec]"
                    }`}
                  >
                    <p className={`text-[12px] ${isDark ? "text-[#9db0bc]" : "text-[#485862]"
                      }`}
                    >
                      Start the local backend from the{" "}
                      <code className="font-mono font-semibold">server</code>{" "}
                      folder:
                    </p>
                    <div className={`mt-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${isDark
                      ? "border-white/10 bg-[#111b21]"
                      : "border-[#d8e0e5] bg-white"
                      }`}
                    >
                      <code className="truncate font-mono text-[12px]">
                        npm run start:microservices
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyCommand}
                        aria-label={
                          copiedCmd
                            ? "Copied server start command"
                            : "Copy server start command"
                        }
                        className={`server-focus-ring inline-flex min-h-[28px] shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors ${isDark
                          ? "bg-white/8 text-[#e9edef] hover:bg-white/15"
                          : "bg-[#f0f2f5] text-[#1f2c33] hover:bg-[#e2e7eb]"
                          }`}
                      >
                        {copiedCmd ? (
                          <>
                            <MdCheck size={14} aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <MdContentCopy size={13} aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <footer className={`flex items-center justify-center gap-1.5 border-t px-6 py-3.5 text-[12px] ${isDark
            ? "border-white/8 text-[#8696a0]"
            : "border-[#e9edef] text-[#54656f]"
            }`}
          >
            <FaLock size={10} aria-hidden="true" />
            <span>Your messages stay end-to-end encrypted</span>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default ServerOfflinePage;
