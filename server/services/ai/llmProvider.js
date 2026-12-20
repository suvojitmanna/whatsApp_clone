import { AI_CONFIG, SYSTEM_PROMPT } from "./config.js";
import { ollamaChat, fetchRemoteMediaBuffer } from "./ollamaClient.js";

function isAssistantMessage(msg) {
  if (!msg) return false;
  return Boolean(
    msg.isMetaAi === true ||
    msg.sender?.isAI === true ||
    msg.sender === "meta_ai" ||
    msg.role === "assistant" ||
    msg.role === "model",
  );
}

function buildChatMessages(systemPrompt, chatHistory, prompt) {
  const messages = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  if (Array.isArray(chatHistory) && chatHistory.length > 0) {
    for (const msg of chatHistory.slice(-6)) {
      if (msg?.content) {
        messages.push({
          role: isAssistantMessage(msg) ? "assistant" : "user",
          content: String(msg.content),
        });
      }
    }
  }
  messages.push({ role: "user", content: String(prompt || "") });
  return messages;
}

export async function callLlm({
  systemPrompt = SYSTEM_PROMPT,
  prompt,
  chatHistory = [],
  temperature = 0.7,
}) {
  const model = AI_CONFIG.ollama.model;
  const messages = buildChatMessages(systemPrompt, chatHistory, prompt);

  try {
    const text = await ollamaChat({
      model,
      messages,
      temperature,
      timeoutMs: AI_CONFIG.ollama.timeoutMs,
      keepAlive: AI_CONFIG.ollama.keepAlive,
    });
    return { text, provider: "ollama", model };
  } catch (err) {
    console.warn(`[Ollama-LLM] Failed (${model}): ${err.message}`);
    return {
      text: `⚠️ *Local AI (Ollama) is unavailable.*\n\nMake sure Ollama is running (\`ollama serve\`) and model \`${model}\` is installed (\`ollama pull ${model}\`).`,
      provider: "offline-fallback",
      model,
    };
  }
}

export async function callFastLlm(
  prompt,
  systemPrompt = "You are a fast concise assistant.",
) {
  const model = AI_CONFIG.ollama.fastModel;
  const messages = buildChatMessages(systemPrompt, [], prompt);

  try {
    return await ollamaChat({
      model,
      messages,
      temperature: 0.3,
      timeoutMs: AI_CONFIG.ollama.fastTimeoutMs,
      keepAlive: AI_CONFIG.ollama.keepAlive,
    });
  } catch (err) {
    console.warn(`[Ollama-Fast] Failed (${model}): ${err.message}`);
    return "";
  }
}

export async function callVisionLlm({
  imageUrl,
  prompt = "Analyze this image in detail and explain what you see. If there is text, code, charts, diagrams, or errors, provide clear explanations and OCR.",
  systemPrompt = "You are Meta AI vision analyst running locally via Ollama. Provide helpful, concise visual analysis.",
}) {
  const model = AI_CONFIG.ollama.visionModel;
  const { buffer } = await fetchRemoteMediaBuffer(imageUrl, 20000);
  const imageBase64 = buffer.toString("base64");

  const messages = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  messages.push({
    role: "user",
    content: prompt,
    images: [imageBase64],
  });

  try {
    return await ollamaChat({
      model,
      messages,
      temperature: 0.4,
      timeoutMs: AI_CONFIG.ollama.visionTimeoutMs,
      keepAlive: AI_CONFIG.ollama.visionKeepAlive,
    });
  } catch (err) {
    const error = new Error(
      `Local Ollama vision model "${model}" failed: ${err.message}. Pull it with: ollama pull ${model}`,
    );
    error.status = 503;
    throw error;
  }
}

export default {
  callLlm,
  callFastLlm,
  callVisionLlm,
};
