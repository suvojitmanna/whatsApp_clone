import express from "express";
import fs from "fs";
import path from "path";
import connectDb from "../../config/dbConnect.js";
import authMiddleware from "../../middleware/authMiddleware.js";
import {
  askMetaAi,
  summarizeConversation,
  translateText,
  getSmartReplies,
  magicRewrite,
  transcribeAudio,
  analyzeImage,
  triggerMetaAiResponse,
} from "../../controllers/chatController.js";
import { ensureMetaAiUser } from "../../services/aiService.js";
import { AI_CONFIG } from "../../services/ai/index.js";
import { PORTS, SERVER_ROOT } from "../shared/env.js";
import {
  createServiceApp,
  startServiceServer,
  verifyInternalRequest,
} from "../shared/createServiceApp.js";
import { createRealtimeClient } from "../shared/realtimeClient.js";

const aiGeneratedDir = path.join(SERVER_ROOT, "uploads/ai-generated");
fs.mkdirSync(aiGeneratedDir, { recursive: true });

const realtime = createRealtimeClient("ai-service");
const { app, logger } = createServiceApp({
  serviceName: "ai-service",
  port: PORTS.ai,
  routes: [
    "/api/chat/meta-ai",
    "/api/chat/summarize",
    "/api/chat/translate",
    "/api/chat/smart-replies",
    "/api/chat/magic-rewrite",
    "/api/chat/transcribe-audio",
    "/api/chat/analyze-image",
    "/uploads/ai-generated/*",
  ],
  requiresDb: true,
  healthExtra: () => ({
    engines: {
      ollama: AI_CONFIG.ollama.baseUrl,
      imageGen: AI_CONFIG.imageGen.baseUrl,
      whisper: AI_CONFIG.whisper.baseUrl,
      searxng: AI_CONFIG.searxng.baseUrl,
    },
  }),
});

app.set("io", realtime.io);
app.use(realtime.middleware);
app.use("/uploads/ai-generated", express.static(aiGeneratedDir));

const router = express.Router();
router.post("/meta-ai", authMiddleware, askMetaAi);
router.post("/summarize", authMiddleware, summarizeConversation);
router.post("/translate", authMiddleware, translateText);
router.post("/smart-replies", authMiddleware, getSmartReplies);
router.post("/magic-rewrite", authMiddleware, magicRewrite);
router.post("/transcribe-audio", authMiddleware, transcribeAudio);
router.post("/analyze-image", authMiddleware, analyzeImage);
app.use("/api/chat", router);

app.post("/internal/ai/ensure-user", verifyInternalRequest, async (req, res) => {
  try {
    const user = await ensureMetaAiUser();
    return res.status(200).json({ ok: true, userId: user?._id?.toString() || null });
  } catch (err) {
    logger.error("ensure-user error:", err.message);
    return res.status(500).json({ ok: false, message: err.message });
  }
});

app.post("/internal/ai/respond", verifyInternalRequest, (req, res) => {
  const {
    senderId,
    effectiveReceiverId,
    conversationId,
    userMessageId,
    content,
    deliveredAt,
    isDirectToMetaAi,
    isMetaAiMention,
    metaAiPersona = "default",
    publicBaseUrl = "",
  } = req.body || {};

  if (!senderId || !conversationId) {
    return res.status(400).json({ ok: false, message: "senderId and conversationId are required" });
  }

  triggerMetaAiResponse({
    io: realtime.io,
    senderId,
    effectiveReceiverId,
    conversationId,
    userMessage: {
      _id: userMessageId,
      content: content || "",
      deliveredAt: deliveredAt ? new Date(deliveredAt) : null,
    },
    isDirectToMetaAi: Boolean(isDirectToMetaAi),
    isMetaAiMention: Boolean(isMetaAiMention),
    metaAiPersona,
    publicBaseUrl,
  }).catch((err) => logger.error("Async Meta AI response error:", err.message));

  return res.status(202).json({ ok: true, accepted: true });
});

connectDb();

startServiceServer({
  app,
  serviceName: "ai-service",
  port: PORTS.ai,
  onShutdown: () => realtime.close(),
});
