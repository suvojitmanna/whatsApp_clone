import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { AI_CONFIG } from "./config.js";

const IMAGE_PREFIXES = [
  "/imagine",
  "imagine ",
  "draw ",
  "paint ",
  "create an image of ",
  "generate an image of ",
  "make an image of ",
  "picture of ",
];

const STICKER_PREFIXES = [
  "/sticker",
  "sticker ",
  "make a sticker of ",
  "create a sticker of ",
];

function matchesPrefix(text, prefixes) {
  if (!text || typeof text !== "string") return false;
  const lower = text.trim().toLowerCase();
  return prefixes.some((prefix) => lower.startsWith(prefix));
}

function stripPrefix(text, prefixes, fallback) {
  let prompt = String(text || "").trim();
  const lower = prompt.toLowerCase();
  for (const prefix of prefixes) {
    if (lower.startsWith(prefix)) {
      prompt = prompt.slice(prefix.length).trim();
      break;
    }
  }
  return prompt || fallback;
}

export function isImagePrompt(text) {
  return matchesPrefix(text, IMAGE_PREFIXES);
}

function extractImagePrompt(text) {
  return stripPrefix(text, IMAGE_PREFIXES, "beautiful abstract scenery");
}

export function isStickerPrompt(text) {
  return matchesPrefix(text, STICKER_PREFIXES);
}

function extractStickerPrompt(text) {
  return stripPrefix(text, STICKER_PREFIXES, "cute mascot");
}

async function generateViaLocalServer({
  prompt,
  mode,
  width,
  height,
  publicBaseUrl,
}) {
  const endpoint = `${AI_CONFIG.imageGen.baseUrl}/generate`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_CONFIG.imageGen.timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        mode,
        width,
        height,
        steps: AI_CONFIG.imageGen.defaultSteps,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(`Image server error ${res.status}: ${errorText.slice(0, 200)}`);
    }

    const data = await res.json();
    if (!data?.image_base64) {
      throw new Error("Local image server did not return image_base64");
    }

    await fs.mkdir(AI_CONFIG.imageGen.outputDir, { recursive: true });
    const filename = `${mode}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.png`;
    const filePath = path.join(AI_CONFIG.imageGen.outputDir, filename);
    const buffer = Buffer.from(data.image_base64, "base64");
    await fs.writeFile(filePath, buffer);

    const baseUrl = (publicBaseUrl || AI_CONFIG.server.publicUrl).replace(/\/+$/, "");
    const imageUrl = `${baseUrl}${AI_CONFIG.imageGen.publicPathPrefix}/${filename}`;

    return {
      type: mode,
      content: prompt,
      imageOrVideoUrl: imageUrl,
      isMetaAi: true,
    };
  } catch (err) {
    console.warn(`[Local-ImageGen] Failed (${mode}): ${err.message}`);
    return {
      type: "text",
      content:
        `⚠️ *Local image generator is not running.*\n\nStart it with \`local-ai/start-local-ai.ps1\` (expected at \`${AI_CONFIG.imageGen.baseUrl}\`).`,
      isMetaAi: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAiImage(rawPrompt, { publicBaseUrl } = {}) {
  const cleanPrompt = extractImagePrompt(rawPrompt);
  return generateViaLocalServer({
    prompt: cleanPrompt,
    mode: "image",
    width: 512,
    height: 512,
    publicBaseUrl,
  });
}

export async function generateAiSticker(rawPrompt, { publicBaseUrl } = {}) {
  const cleanPrompt = extractStickerPrompt(rawPrompt);
  const stickerPrompt = `${cleanPrompt}, die-cut vinyl sticker, thick white sticker border, isolated on solid white background, cute chibi vector illustration`;
  const result = await generateViaLocalServer({
    prompt: stickerPrompt,
    mode: "sticker",
    width: 512,
    height: 512,
    publicBaseUrl,
  });

  if (result.type === "sticker") {
    return { ...result, content: cleanPrompt };
  }
  return result;
}
