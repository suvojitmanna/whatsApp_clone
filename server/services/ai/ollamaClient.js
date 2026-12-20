import { AI_CONFIG } from "./config.js";

export async function ollamaChat({
  model = AI_CONFIG.ollama.model,
  messages = [],
  temperature = 0.7,
  timeoutMs = AI_CONFIG.ollama.timeoutMs,
  keepAlive = AI_CONFIG.ollama.keepAlive,
}) {
  const endpoint = `${AI_CONFIG.ollama.baseUrl}/api/chat`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        keep_alive: keepAlive,
        options: { temperature },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(
        `Ollama API error ${res.status}: ${errorText.slice(0, 200)}`,
      );
    }

    const data = await res.json();
    const text = data?.message?.content;
    if (!text || !String(text).trim()) {
      throw new Error(`Empty response from Ollama model "${model}"`);
    }

    return String(text).trim();
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(
        `Ollama request timed out after ${timeoutMs}ms (model: ${model})`,
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRemoteMediaBuffer(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Failed to download media (${res.status})`);
    }
    const arrayBuf = await res.arrayBuffer();
    const mimeType =
      res.headers.get("content-type") || "application/octet-stream";
    return { buffer: Buffer.from(arrayBuf), mimeType };
  } finally {
    clearTimeout(timer);
  }
}

export default {
  ollamaChat,
  fetchRemoteMediaBuffer,
};
