import express from "express";
import fs from "fs";
import path from "path";
import connectDb from "../../config/dbConnect.js";
import * as chatController from "../../controllers/chatController.js";
import authMiddleware from "../../middleware/authMiddleware.js";
import { multerMiddleware } from "../../config/cloudinary.js";
import { INTERNAL_SECRET, PORTS, SERVER_ROOT, SERVICE_URLS } from "../shared/env.js";
import { createServiceApp, startServiceServer } from "../shared/createServiceApp.js";
import { createRealtimeClient } from "../shared/realtimeClient.js";

process.env.MICROSERVICE_CHAT = "true";
process.env.AI_SERVICE_URL = SERVICE_URLS.ai;
process.env.INTERNAL_SERVICE_SECRET = INTERNAL_SECRET;

fs.mkdirSync(path.join(SERVER_ROOT, "uploads"), { recursive: true });

const realtime = createRealtimeClient("chat-service");
const { app } = createServiceApp({
  serviceName: "chat-service",
  port: PORTS.chat,
  routes: [
    "/api/chat/send-message",
    "/api/chat/group*",
    "/api/chat/conversation*",
    "/api/chat/messages/*",
    "/api/chat/block-user",
    "/api/chat/unblock-user",
    "/api/chat/blocked-users",
    "/api/chat/clear-chat",
    "/api/chat/delete-chat",
    "/api/chat/media",
    "/api/chat/disappearing-duration",
  ],
  requiresDb: true,
});

app.set("io", realtime.io);
app.use(realtime.middleware);

const router = express.Router();
router.post("/send-message", authMiddleware, multerMiddleware, chatController.sendMessage);
router.post("/group", authMiddleware, multerMiddleware, chatController.createGroup);
router.put("/group/:conversationId", authMiddleware, multerMiddleware, chatController.updateGroup);
router.get("/group/:conversationId/member-changes", authMiddleware, chatController.getMemberChanges);
router.get("/conversation", authMiddleware, chatController.getConversation);
router.get("/conversation/:conversationId/messages", authMiddleware, chatController.getMessages);
router.put("/messages/read", authMiddleware, chatController.markAsRead);
router.delete("/messages/:messageId", authMiddleware, chatController.deleteMessage);
router.post("/messages/:messageId/send-now", authMiddleware, chatController.sendScheduledNow);
router.post("/messages/:messageId/view-once-open", authMiddleware, chatController.openViewOnceMessage);
router.post("/messages/:messageId/split-bill/toggle", authMiddleware, chatController.toggleSplitBillPayment);
router.post("/messages/:messageId/access-location", authMiddleware, chatController.accessLocation);
router.post("/messages/:messageId/revoke-location", authMiddleware, chatController.revokeLocation);
router.get("/conversation/:conversationId/analytics", authMiddleware, chatController.getChatAnalytics);
router.put("/messages/:messageId", authMiddleware, chatController.editMessage);
router.post("/messages/:messageId/vote", authMiddleware, chatController.votePoll);
router.post("/block-user", authMiddleware, chatController.blockUser);
router.post("/unblock-user", authMiddleware, chatController.unblockUser);
router.get("/blocked-users", authMiddleware, chatController.getBlockedUsers);
router.post("/clear-chat", authMiddleware, chatController.clearChat);
router.post("/delete-chat", authMiddleware, chatController.deleteChat);
router.get("/media", authMiddleware, chatController.getChatMedia);
router.put("/conversation/:conversationId/disappearing", authMiddleware, chatController.setDisappearingDuration);
router.post("/disappearing-duration", authMiddleware, chatController.setDisappearingDuration);

app.use("/api/chat", router);

connectDb();

startServiceServer({
  app,
  serviceName: "chat-service",
  port: PORTS.chat,
  onShutdown: () => realtime.close(),
});
