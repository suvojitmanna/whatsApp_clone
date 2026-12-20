import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SERVER_ROOT = path.resolve(__dirname, "../..");
export const REPO_ROOT = path.resolve(SERVER_ROOT, "..");

dotenv.config({ path: path.join(SERVER_ROOT, ".env") });
dotenv.config();

const toPort = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const stripTrailingSlash = (url) => String(url || "").trim().replace(/\/+$/, "");

export const PORTS = {
  gateway: toPort(process.env.GATEWAY_PORT || process.env.PORT, 5000),
  auth: toPort(process.env.AUTH_SERVICE_PORT, 5001),
  chat: toPort(process.env.CHAT_SERVICE_PORT, 5002),
  status: toPort(process.env.STATUS_SERVICE_PORT, 5003),
  ai: toPort(process.env.AI_SERVICE_PORT, 5004),
  realtime: toPort(process.env.REALTIME_SERVICE_PORT, 5005),
};

export const SERVICE_URLS = {
  gateway: stripTrailingSlash(
    process.env.GATEWAY_URL || `http://127.0.0.1:${PORTS.gateway}`,
  ),
  auth: stripTrailingSlash(
    process.env.AUTH_SERVICE_URL || `http://127.0.0.1:${PORTS.auth}`,
  ),
  chat: stripTrailingSlash(
    process.env.CHAT_SERVICE_URL || `http://127.0.0.1:${PORTS.chat}`,
  ),
  status: stripTrailingSlash(
    process.env.STATUS_SERVICE_URL || `http://127.0.0.1:${PORTS.status}`,
  ),
  ai: stripTrailingSlash(
    process.env.AI_SERVICE_URL || `http://127.0.0.1:${PORTS.ai}`,
  ),
  realtime: stripTrailingSlash(
    process.env.REALTIME_SERVICE_URL || `http://127.0.0.1:${PORTS.realtime}`,
  ),
};

export const INTERNAL_SECRET =
  process.env.INTERNAL_SERVICE_SECRET ||
  process.env.JWT_SECRET ||
  "whatsapp-local-internal-secret";

export const INTERNAL_HEADER = "x-internal-service-secret";
