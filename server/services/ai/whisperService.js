import { AI_CONFIG } from "./config.js";
import { fetchRemoteMediaBuffer } from "./ollamaClient.js";

export async function transcribeLocalAudio(audioUrl) {
  const { buffer, mimeType } = await fetchRemoteMediaBuffer(audioUrl, 20000);
  const ext = mimeType.includes("mp4") || mimeType.includes("m4a")
    ? "m4a"
    : mimeType.includes("ogg")
      ? "ogg"
      : mimeType.includes("wav")
        ? "wav"
        : mimeType.includes("mpeg") || mimeType.includes("mp3")
          ? "mp3"
          : "webm";

  const formData = new FormData();
  const blob = new Blob([buffer], { type: mimeType || "audio/webm" });
  formData.append("file", blob, `audio.${ext}`);
  formData.append("model", AI_CONFIG.whisper.model);
  formData.append("response_format", "json");

  const endpoint = `${AI_CONFIG.whisper.baseUrl}/v1/audio/transcriptions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_CONFIG.whisper.timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(`Whisper server error ${res.status}: ${errorText.slice(0, 200)}`);
    }

    const data = await res.json();
    const text = data?.text?.trim() || "";
    if (!text) {
      throw new Error("Empty transcript returned by local Whisper server");
    }
    return text;
  } catch (err) {
    const error = new Error(
      `Local Whisper server is unavailable at ${AI_CONFIG.whisper.baseUrl}: ${err.message}`,
    );
    error.status = 503;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export default {
  transcribeLocalAudio,
};
