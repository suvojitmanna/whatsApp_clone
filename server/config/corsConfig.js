const DEFAULT_LOCAL_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const normalizeOrigin = (origin) =>
  String(origin || "")
    .trim()
    .replace(/\/+$/, "");

const getAllowedOrigins = () => {
  const envOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  const origins = new Set(envOrigins);

  // Keep local Vite dev server working alongside deployed Cloudflare URLs
  if (process.env.NODE_ENV !== "production") {
    for (const localOrigin of DEFAULT_LOCAL_ORIGINS) {
      origins.add(localOrigin);
    }
  }

  return origins;
};

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = normalizeOrigin(origin);
    const allowedOrigins = getAllowedOrigins();

    if (allowedOrigins.has(normalizedOrigin)) {
      return callback(null, true);
    }

    console.warn(
      `CORS blocked origin: ${normalizedOrigin}. Allowed: ${[...allowedOrigins].join(", ") || "(none)"}`,
    );
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
};

export { getAllowedOrigins, normalizeOrigin, corsOptions };
export default corsOptions;
