import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const META_AI_USER_ID = "66f000000000000000000001";
export const META_AI_AVATAR = "https://cdn.simpleicons.org/meta/0081FB";

export const SYSTEM_PROMPT = `You are Meta AI, the intelligent virtual assistant on WhatsApp powered by a local AI model.
Your personality is helpful, friendly, natural, concise, and thoughtful.

Formatting rules for WhatsApp:
1. Use clean WhatsApp-compatible markdown:
   - *bold* for emphasis, key titles, and important concepts
   - \`code\` for inline code
   - \`\`\`language for code blocks
   - Clean bullet points for lists
2. Format answers clearly with bullet points and short paragraphs suitable for mobile screens.
3. If real-time search context is provided, ground your response accurately on the retrieved facts and include clickable sources at the bottom:
   🌐 *Sources:*
   • [Source Title](URL)
4. If asked who you are or what model you use, state that you are Meta AI on WhatsApp running locally via Ollama.`;

export function getSystemPromptWithTime() {
  const now = new Date();
  const istTime = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(now);
  const utcTime = now.toUTCString();

  return `${SYSTEM_PROMPT}

Live System Clock:
- Current Local Time (IST): ${istTime}
- Current UTC Time: ${utcTime}
When the user asks for the current time, today's date, or day of the week, answer immediately and accurately using this exact timestamp.`;
}

const DEFAULT_PORT = Number(process.env.PORT) || 5000;

export const AI_CONFIG = {
  ollama: {
    baseUrl: (process.env.OLLAMA_BASE_URL || "http://localhost:11434").replace(/\/+$/, ""),
    model: process.env.OLLAMA_MODEL || "qwen2.5:1.5b",
    fastModel: process.env.OLLAMA_FAST_MODEL || process.env.OLLAMA_MODEL || "qwen2.5:1.5b",
    visionModel: process.env.OLLAMA_VISION_MODEL || "moondream",
    keepAlive: process.env.OLLAMA_KEEP_ALIVE || "5m",
    visionKeepAlive: process.env.OLLAMA_VISION_KEEP_ALIVE || "1m",
    timeoutMs: Number(process.env.OLLAMA_TIMEOUT_MS) || 60000,
    fastTimeoutMs: Number(process.env.OLLAMA_FAST_TIMEOUT_MS) || 30000,
    visionTimeoutMs: Number(process.env.OLLAMA_VISION_TIMEOUT_MS) || 90000,
  },
  imageGen: {
    baseUrl: (process.env.IMAGE_GEN_URL || "http://127.0.0.1:8000").replace(/\/+$/, ""),
    timeoutMs: Number(process.env.IMAGE_GEN_TIMEOUT_MS) || 120000,
    defaultSteps: Number(process.env.IMAGE_GEN_STEPS) || 4,
    outputDir: path.resolve(__dirname, "../../uploads/ai-generated"),
    publicPathPrefix: "/uploads/ai-generated",
  },
  whisper: {
    baseUrl: (process.env.WHISPER_URL || "http://127.0.0.1:8001").replace(/\/+$/, ""),
    model: process.env.WHISPER_MODEL || "base",
    timeoutMs: Number(process.env.WHISPER_TIMEOUT_MS) || 90000,
  },
  server: {
    publicUrl: (process.env.PUBLIC_SERVER_URL || `http://localhost:${DEFAULT_PORT}`).replace(/\/+$/, ""),
  },
  searxng: {
    baseUrl: (process.env.SEARXNG_URL || "http://localhost:8080").replace(/\/+$/, ""),
    timeoutMs: 4000,
    maxResults: 5,
    maxImages: 5,
  },
  cache: {
    searchTtlMs: 15 * 60 * 1000,
  },
};
