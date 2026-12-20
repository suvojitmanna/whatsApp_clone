import { Server } from "socket.io";
import { EventEmitter } from "events";
import mongoose from "mongoose";
import User from "../models/user.js";
import Message from "../models/message.js";
import Conversation from "../models/ConverSation.js";
import "../models/status.js";
import handleVideoCallEvent, {
  handleUserCallDisconnect,
} from "./videoCallService.js";
import socketMiddleware from "../middleware/socketMiddleware.js";
import { deleteFileFromCloudinary } from "../config/cloudinary.js";
import {
  onUserConnectedGroupDelivery,
  processMultipleGroupReceipts,
} from "./groupStatusService.js";
import corsOptions from "../config/corsConfig.js";

const onlineUsers = new Map();
const typingUsers = new Map();

function initializeSocket(server) {
  const io = new Server(server, {
    cors: corsOptions,
    pingTimeout: 60000,
  });
  const presenceEvents = new EventEmitter();
  io.presenceEvents = presenceEvents;
  io.use(socketMiddleware);
  io.on("connection", (socket) => {
    let userId;
    socket.on("user_connected", async (connectingUserId) => {
      try {
        if (!connectingUserId) return;
        userId = connectingUserId.toString();
        socket.userId = userId;
        onlineUsers.set(userId, socket.id);
        presenceEvents.emit("change", {
          type: "online",
          userId,
          socketId: socket.id,
        });
        socket.join(userId);
        await User.findByIdAndUpdate(userId, {
          isOnline: true,
          lastSeen: new Date(),
        });

        io.emit("user_status", { userId, isOnline: true });

        const now = new Date();

        await Message.deleteMany({
          receiver: userId,
          isKept: { $ne: true },
          isDisappearing: true,
          disappearingExpiresAt: { $ne: null, $lte: now },
        });

        const pendingMessages = await Message.find({
          receiver: userId,
          messageStatus: "send",
          blockedDelivery: { $ne: true },
          deletedFor: { $ne: userId },
        });

        if (pendingMessages.length > 0) {
          const pendingIds = pendingMessages.map((m) => m._id);
          await Message.updateMany(
            { _id: { $in: pendingIds } },
            { $set: { messageStatus: "delivered", deliveredAt: now } },
          );

          const senderMap = new Map();
          pendingMessages.forEach((msg) => {
            const sId = msg.sender?.toString();
            if (sId) {
              if (!senderMap.has(sId)) senderMap.set(sId, []);
              senderMap.get(sId).push(msg._id.toString());
            }
          });

          for (const [sId, msgIds] of senderMap.entries()) {
            const payload = {
              messageIds: msgIds,
              messageStatus: "delivered",
              deliveredAt: now.toISOString(),
            };
            io.to(sId).emit("message_status_update_bulk", payload);
            if (onlineUsers.has(sId)) {
              io.to(onlineUsers.get(sId)).emit(
                "message_status_update_bulk",
                payload,
              );
            }
          }
        }

        await onUserConnectedGroupDelivery(userId, io, onlineUsers);
      } catch (error) {
        console.error("Error in user_connected:", error);
      }
    });

    socket.on("get_user_status", (requestingUserId, callback) => {
      const isOnline = onlineUsers.has(requestingUserId);

      callback({
        userId: requestingUserId,
        isOnline,
        lastSeen: isOnline ? new Date() : null,
      });
    });

    socket.on("send_message", async (message) => {
      try {
        const receiverId = message.receiver?._id?.toString();
        if (receiverId) {
          io.to(receiverId).emit("receive_message", message);
        }
      } catch (error) {
        console.error("Error sending message:", error);
        socket.emit("message_error", "Failed to send message");
      }
    });

    socket.on("message_read", async ({ messageIds }) => {
      try {
        if (!messageIds || !messageIds.length) return;
        const currentUserId = (userId || socket.userId)?.toString();
        const now = new Date();
        const messages = await Message.find({
          _id: { $in: messageIds },
          sender: { $ne: currentUserId },
        });

        if (!messages.length) return;

        const groupMessages = messages.filter((m) => !m.receiver);
        const directMessages = messages.filter(
          (m) => m.receiver && m.receiver.toString() === currentUserId,
        );

        if (groupMessages.length > 0 && currentUserId) {
          const groupIds = groupMessages.map((m) => m._id.toString());
          await processMultipleGroupReceipts(
            groupIds,
            currentUserId,
            "read",
            io,
            onlineUsers,
          );
        }

        if (directMessages.length > 0) {
          const directIds = directMessages.map((m) => m._id);
          const senderIds = [
            ...new Set(
              directMessages
                .map((msg) => msg.sender?.toString())
                .filter(Boolean),
            ),
          ];

          await Message.updateMany(
            { _id: { $in: directIds } },
            { $set: { messageStatus: "read", readAt: now } },
          );
          await Message.updateMany(
            { _id: { $in: directIds }, deliveredAt: null },
            { $set: { deliveredAt: now } },
          );

          senderIds.forEach((senderId) => {
            const sId = senderId.toString();
            const payload = {
              messageIds: directIds.map(String),
              messageStatus: "read",
              readAt: now.toISOString(),
              deliveredAt: now.toISOString(),
            };
            io.to(sId).emit("message_status_update_bulk", payload);
            io.to(sId).emit("message_read", payload);
            if (onlineUsers.has(sId)) {
              const socketId = onlineUsers.get(sId);
              io.to(socketId).emit("message_status_update_bulk", payload);
              io.to(socketId).emit("message_read", payload);
            }
          });
        }
      } catch (error) {
        console.error("Error marking message as read:", error);
      }
    });

    socket.on("message_delivered", async ({ messageIds }) => {
      try {
        if (!messageIds || !messageIds.length) return;
        const currentUserId = (userId || socket.userId)?.toString();
        const now = new Date();
        const messages = await Message.find({
          _id: { $in: messageIds },
          sender: { $ne: currentUserId },
        });

        if (!messages.length) return;

        const groupMessages = messages.filter((m) => !m.receiver);
        const directMessages = messages.filter(
          (m) =>
            m.receiver &&
            m.receiver.toString() === currentUserId &&
            m.messageStatus === "send",
        );

        if (groupMessages.length > 0 && currentUserId) {
          const groupIds = groupMessages.map((m) => m._id.toString());
          await processMultipleGroupReceipts(
            groupIds,
            currentUserId,
            "delivered",
            io,
            onlineUsers,
          );
        }

        if (directMessages.length > 0) {
          const directIds = directMessages.map((m) => m._id);
          const senderIds = [
            ...new Set(
              directMessages
                .map((msg) => msg.sender?.toString())
                .filter(Boolean),
            ),
          ];

          await Message.updateMany(
            { _id: { $in: directIds }, messageStatus: "send" },
            { $set: { messageStatus: "delivered", deliveredAt: now } },
          );

          senderIds.forEach((senderId) => {
            const sId = senderId.toString();
            const payload = {
              messageIds: directIds.map(String),
              messageStatus: "delivered",
              deliveredAt: now.toISOString(),
            };
            io.to(sId).emit("message_status_update_bulk", payload);
            if (onlineUsers.has(sId)) {
              const socketId = onlineUsers.get(sId);
              io.to(socketId).emit("message_status_update_bulk", payload);
            }
          });
        }
      } catch (error) {
        console.error("Error in message_delivered:", error);
      }
    });
    socket.on("typing_start", ({ conversationId, receiverId }) => {
      if (!userId || !conversationId || !receiverId) return;
      if (!typingUsers.has(userId)) typingUsers.set(userId, {});
      const userTyping = typingUsers.get(userId);
      userTyping[conversationId] = true;
      if (userTyping[`${conversationId}_timeout`]) {
        clearTimeout(userTyping[`${conversationId}_timeout`]);
      }
      userTyping[`${conversationId}_timeout`] = setTimeout(() => {
        userTyping[conversationId] = false;

        io.to(receiverId).emit("user_typing", {
          userId,
          conversationId,
          isTyping: false,
        });
      }, 3000);

      io.to(receiverId).emit("user_typing", {
        userId,
        conversationId,
        isTyping: true,
      });
    });

    socket.on("typing_stop", ({ conversationId, receiverId }) => {
      if (!typingUsers.has(userId)) return;
      const userTyping = typingUsers.get(userId);
      userTyping[conversationId] = false;
      if (userTyping[`${conversationId}_timeout`]) {
        clearTimeout(userTyping[`${conversationId}_timeout`]);
        delete userTyping[`${conversationId}_timeout`];
      }

      io.to(receiverId).emit("user_typing", {
        userId,
        conversationId,
        isTyping: false,
      });
    });

    socket.on("add_reaction", async ({ messageId, emoji, reactionUserId }) => {
      try {
        if (!messageId || !reactionUserId) return;

        let userObjectId = null;
        try {
          userObjectId = new mongoose.Types.ObjectId(reactionUserId);
        } catch (e) {
          userObjectId = null;
        }

        const matchIds = [reactionUserId.toString()];
        if (userObjectId) {
          matchIds.push(userObjectId);
        }

        await Message.updateOne(
          { _id: messageId },
          {
            $pull: {
              reactions: {
                $or: [
                  { userId: { $in: matchIds } },
                  { emoji: null },
                  { emoji: "" },
                  { emoji: { $exists: false } },
                ],
              },
            },
          },
        );

        if (emoji) {
          await Message.updateOne(
            { _id: messageId },
            {
              $push: {
                reactions: {
                  userId: userObjectId || reactionUserId,
                  emoji,
                },
              },
            },
          );
        }

        const updated = await Message.findById(messageId)
          .populate("sender", "username profilePicture")
          .populate("receiver", "username profilePicture")
          .populate("reactions.userId", "username profilePicture");

        if (!updated) return;

        const validReactions = (updated.reactions || []).filter((r) =>
          Boolean(r && r.emoji),
        );

        const targets = new Set();
        if (updated?.sender?._id) targets.add(updated.sender._id.toString());
        if (updated?.receiver?._id)
          targets.add(updated.receiver._id.toString());
        targets.add(reactionUserId.toString());

        targets.forEach((targetId) => {
          io.to(targetId).emit("reaction_update", {
            messageId,
            reactions: validReactions,
          });
        });
      } catch (error) {
        console.error("Error updating reaction:", error);
      }
    });

    socket.on("vote_poll", async ({ messageId, optionIndex, voterId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message || message.contentType !== "poll" || !message.pollData)
          return;
        const voterObjectId = new mongoose.Types.ObjectId(voterId);

        if (!message.pollData.allowMultiple) {
          message.pollData.options.forEach((opt, idx) => {
            if (idx !== optionIndex) {
              opt.votes = opt.votes.filter(
                (v) => v.toString() !== voterId.toString(),
              );
            }
          });
        }

        const targetOption = message.pollData.options[optionIndex];
        if (targetOption) {
          const alreadyVoted = targetOption.votes.some(
            (v) => v.toString() === voterId.toString(),
          );
          if (alreadyVoted) {
            targetOption.votes = targetOption.votes.filter(
              (v) => v.toString() !== voterId.toString(),
            );
          } else {
            targetOption.votes.push(voterObjectId);
          }
        }

        message.markModified("pollData");
        await message.save();

        const populated = await Message.findById(message._id).populate(
          "pollData.options.votes",
          "username profilePicture",
        );

        const payload = {
          messageId: message._id.toString(),
          pollData: populated.pollData,
        };
        socket.emit("poll_update", payload);
        const conv = await Conversation.findById(message.conversation).select(
          "isGroup participants",
        );
        if (conv?.isGroup) {
          conv.participants?.forEach((p) => {
            io.to((p._id || p).toString()).emit("poll_update", payload);
          });
        } else {
          if (message.sender) {
            io.to(message.sender.toString()).emit("poll_update", payload);
          }
          if (message.receiver) {
            io.to(message.receiver.toString()).emit("poll_update", payload);
          }
        }
      } catch (error) {
        console.error("VOTE POLL ERROR:", error);
      }
    });

    socket.on(
      "pin_message",
      async ({
        conversationId,
        message,
        duration,
        pinnedBy,
        receiverId,
        secondaryId,
      }) => {
        try {
          const pinnedAt = Date.now();
          let durationMs = 7 * 24 * 60 * 60 * 1000;
          if (duration === "24 hours") durationMs = 24 * 60 * 60 * 1000;
          if (duration === "30 days") durationMs = 30 * 24 * 60 * 60 * 1000;
          const expiresAt = pinnedAt + durationMs;

          let resolvedConvId = conversationId;
          const targets = new Set();
          if (receiverId)
            targets.add((receiverId._id || receiverId).toString());
          if (pinnedBy) targets.add((pinnedBy._id || pinnedBy).toString());
          if (secondaryId)
            targets.add((secondaryId._id || secondaryId).toString());

          if (message?.sender) {
            const sId = (message.sender._id || message.sender).toString();
            targets.add(sId);
          }
          if (message?.receiver) {
            const rId = (message.receiver._id || message.receiver).toString();
            targets.add(rId);
          }

          if (!resolvedConvId && (receiverId || secondaryId) && pinnedBy) {
            try {
              const otherId = (receiverId || secondaryId).toString();
              const foundConv = await Conversation.findOne({
                participants: { $all: [pinnedBy.toString(), otherId] },
              });
              if (foundConv) {
                resolvedConvId = foundConv._id.toString();
              }
            } catch (e) {}
          }

          if (resolvedConvId) {
            try {
              const conv = await Conversation.findById(resolvedConvId);
              if (conv && conv.participants) {
                conv.participants.forEach((p) => targets.add(p.toString()));
              }
              const pinnedByUserId = pinnedBy?._id || pinnedBy;
              await Conversation.findByIdAndUpdate(resolvedConvId, {
                pinnedMessage: {
                  message: message?._id || message,
                  pinnedBy: pinnedByUserId,
                  duration: duration || "7 days",
                  pinnedAt: new Date(pinnedAt),
                  expiresAt: new Date(expiresAt),
                },
              });
            } catch (e) {
              console.error("Error saving pinned message to conversation:", e);
            }
          }

          let pinnedByPayload = pinnedBy;
          const pinnedByUserId = (
            pinnedBy?._id ||
            pinnedBy?.id ||
            pinnedBy
          )?.toString();
          if (pinnedByUserId) {
            try {
              const userDoc = await User.findById(pinnedByUserId).select(
                "username profilePicture",
              );
              if (userDoc) {
                pinnedByPayload = {
                  _id: userDoc._id.toString(),
                  username: userDoc.username,
                  profilePicture: userDoc.profilePicture,
                };
              }
            } catch (e) {
              console.error("Error resolving pinnedBy user for socket:", e);
            }
          }

          const payload = {
            conversationId: resolvedConvId || conversationId,
            message,
            duration,
            pinnedBy: pinnedByPayload,
            secondaryId,
            receiverId,
            pinnedAt,
            expiresAt,
          };

          targets.forEach((targetId) => {
            io.to(targetId).emit("message_pinned", payload);
            const socketId = onlineUsers.get(targetId);
            if (socketId) {
              io.to(socketId).emit("message_pinned", payload);
            }
          });
        } catch (error) {
          console.error("Error in pin_message socket event:", error);
        }
      },
    );

    socket.on(
      "unpin_message",
      async ({ conversationId, receiverId, secondaryId, unpinnedBy }) => {
        try {
          let resolvedConvId = conversationId;
          const targets = new Set();
          if (receiverId)
            targets.add((receiverId._id || receiverId).toString());
          if (unpinnedBy)
            targets.add((unpinnedBy._id || unpinnedBy).toString());
          if (secondaryId)
            targets.add((secondaryId._id || secondaryId).toString());

          if (!resolvedConvId && (receiverId || secondaryId) && unpinnedBy) {
            try {
              const otherId = (receiverId || secondaryId).toString();
              const foundConv = await Conversation.findOne({
                participants: { $all: [unpinnedBy.toString(), otherId] },
              });
              if (foundConv) {
                resolvedConvId = foundConv._id.toString();
              }
            } catch (e) {}
          }

          if (resolvedConvId) {
            try {
              const conv = await Conversation.findById(resolvedConvId);
              if (conv && conv.participants) {
                conv.participants.forEach((p) => targets.add(p.toString()));
              }
              await Conversation.findByIdAndUpdate(resolvedConvId, {
                $unset: { pinnedMessage: 1 },
              });
            } catch (e) {
              console.error(
                "Error unsetting pinned message from conversation:",
                e,
              );
            }
          }

          const payload = {
            conversationId: resolvedConvId || conversationId,
            secondaryId,
            receiverId,
            unpinnedBy,
          };

          targets.forEach((targetId) => {
            io.to(targetId).emit("message_unpinned", payload);
            const socketId = onlineUsers.get(targetId);
            if (socketId) {
              io.to(socketId).emit("message_unpinned", payload);
            }
          });
        } catch (error) {
          console.error("Error in unpin_message socket event:", error);
        }
      },
    );

    socket.on(
      "disappearing_update",
      async ({
        chatId,
        conversationId,
        secondaryId,
        receiverId,
        duration,
        event,
        setBy,
      }) => {
        try {
          let resolvedConvId = conversationId;
          const targets = new Set();
          if (receiverId)
            targets.add((receiverId._id || receiverId).toString());
          if (secondaryId)
            targets.add((secondaryId._id || secondaryId).toString());
          if (setBy) targets.add((setBy._id || setBy).toString());

          if (!resolvedConvId && chatId) {
            try {
              const convById = await Conversation.findById(chatId);
              if (convById) {
                resolvedConvId = convById._id.toString();
              } else {
                targets.add(chatId.toString());
                if (setBy) {
                  const foundConv = await Conversation.findOne({
                    participants: {
                      $all: [setBy.toString(), chatId.toString()],
                    },
                  });
                  if (foundConv) {
                    resolvedConvId = foundConv._id.toString();
                  }
                }
              }
            } catch (e) {}
          }

          if (!resolvedConvId && setBy) {
            const otherId = (receiverId || secondaryId || chatId)?.toString();
            if (otherId && otherId !== setBy.toString()) {
              try {
                let foundConv = await Conversation.findOne({
                  participants: { $all: [setBy.toString(), otherId] },
                });
                if (!foundConv) {
                  foundConv = await Conversation.create({
                    participants: [setBy.toString(), otherId].sort(),
                    disappearingDuration: duration || "Off",
                    disappearingSetBy: setBy || null,
                    disappearingUpdatedAt: new Date(),
                  });
                }
                if (foundConv) {
                  resolvedConvId = foundConv._id.toString();
                }
              } catch (e) {}
            }
          }

          if (resolvedConvId) {
            try {
              const conv = await Conversation.findById(resolvedConvId);
              if (conv && conv.participants) {
                conv.participants.forEach((p) => targets.add(p.toString()));
              }
              await Conversation.findByIdAndUpdate(resolvedConvId, {
                disappearingDuration: duration || "Off",
                disappearingSetBy: setBy || null,
                disappearingUpdatedAt: new Date(),
              });
            } catch (e) {
              console.error(
                "Error saving disappearing update to conversation:",
                e,
              );
            }
          }

          const payload = {
            chatId: resolvedConvId || conversationId || chatId || secondaryId,
            conversationId: resolvedConvId || conversationId,
            secondaryId,
            receiverId,
            duration,
            event,
            setBy,
          };

          targets.forEach((targetId) => {
            io.to(targetId).emit("disappearing_update", payload);
            const socketId = onlineUsers.get(targetId);
            if (socketId) {
              io.to(socketId).emit("disappearing_update", payload);
            }
          });

          if (resolvedConvId) {
            socket.to(resolvedConvId).emit("disappearing_update", payload);
          }
        } catch (error) {
          console.error("Error in disappearing_update socket event:", error);
        }
      },
    );

    handleVideoCallEvent(socket, io, onlineUsers);

    const handleDisconnected = async () => {
      if (!userId) return;

      try {
        if (typeof handleUserCallDisconnect === "function") {
          handleUserCallDisconnect(userId, io, onlineUsers);
        }
        onlineUsers.delete(userId);
        presenceEvents.emit("change", {
          type: "offline",
          userId,
        });
        const lastSeen = new Date().toISOString();
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen,
        });

        io.emit("user_status", {
          userId,
          isOnline: false,
          lastSeen,
        });

        socket.leave(userId);
      } catch (error) {
        console.error("Error handling disconnect:", error);
      }
    };

    socket.on("request_reencrypt_message", (data) => {
      try {
        const {
          messageId,
          conversationId,
          senderId,
          receiverId,
          receiverPublicKey,
        } = data || {};
        if (!senderId || !messageId) return;
        const sId = senderId.toString();
        const payload = {
          messageId,
          conversationId,
          senderId: sId,
          receiverId: receiverId?.toString(),
          receiverPublicKey,
        };
        io.to(sId).emit("request_reencrypt_message", payload);
        const senderSocketId = onlineUsers.get(sId);
        if (senderSocketId && senderSocketId !== sId) {
          io.to(senderSocketId).emit("request_reencrypt_message", payload);
        }
      } catch (err) {
        console.error("Error routing request_reencrypt_message:", err);
      }
    });

    socket.on("reencrypt_message_response", async (data) => {
      try {
        const { messageId, conversationId, receiverId, content, iv } =
          data || {};
        if (!messageId || !content || !iv) return;

        const updatedMsg = await Message.findByIdAndUpdate(
          messageId,
          { content, iv, isEncrypted: true },
          { new: true },
        )
          .populate("sender", "username profilePicture publicKey")
          .populate("receiver", "username profilePicture publicKey")
          .populate("replyTo");

        if (updatedMsg && receiverId) {
          const rId = receiverId.toString();
          const payload = {
            message: updatedMsg.toObject(),
            messageId: messageId.toString(),
            conversationId: conversationId?.toString(),
            content,
            iv,
          };
          io.to(rId).emit("message_reencrypted", payload);
          const receiverSocketId = onlineUsers.get(rId);
          if (receiverSocketId && receiverSocketId !== rId) {
            io.to(receiverSocketId).emit("message_reencrypted", payload);
          }
        }
      } catch (err) {
        console.error("Error handling reencrypt_message_response:", err);
      }
    });

    socket.on("disconnect", handleDisconnected);
  });

  setInterval(async () => {
    try {
      const now = new Date();
      const expiredMsgs = await Message.find({
        isKept: { $ne: true },
        deletedForEveryone: { $ne: true },
        isDisappearing: true,
        disappearingExpiresAt: { $ne: null, $lte: now },
      })
        .select(
          "_id conversation sender receiver imageOrVideoUrl mediaPublicId mediaResourceType",
        )
        .lean();

      if (expiredMsgs && expiredMsgs.length > 0) {
        for (const m of expiredMsgs) {
          if (m.imageOrVideoUrl) {
            deleteFileFromCloudinary({
              url: m.imageOrVideoUrl,
              publicId: m.mediaPublicId,
              resourceType: m.mediaResourceType,
            }).catch((e) =>
              console.error("Cloudinary expiring message delete error:", e),
            );
          }
        }

        const expiredIds = expiredMsgs.map((m) => m._id);
        await Message.deleteMany({ _id: { $in: expiredIds } });
        const convGroups = new Map();
        expiredMsgs.forEach((m) => {
          const cId = m.conversation?.toString();
          if (cId) {
            if (!convGroups.has(cId)) convGroups.set(cId, []);
            convGroups.get(cId).push(m);
          }
        });

        for (const [cId, msgs] of convGroups.entries()) {
          const conv = await Conversation.findById(cId).select(
            "participants lastMessage",
          );
          const latestRemaining = await Message.findOne({ conversation: cId })
            .sort({ createdAt: -1 })
            .lean();

          if (conv) {
            if (
              conv.lastMessage &&
              expiredIds.some(
                (id) => id.toString() === conv.lastMessage.toString(),
              )
            ) {
              conv.lastMessage = latestRemaining?._id || null;
              await conv.save();
            }

            const participants = conv.participants || [];
            msgs.forEach((m) => {
              const msgIdStr = m._id.toString();
              participants.forEach((p) => {
                const targetId = (p._id || p).toString();
                const payload = {
                  deletedMessageId: msgIdStr,
                  conversationId: cId,
                  lastMessage: latestRemaining || null,
                  deletedForEveryone: false,
                  isDisappearingExpiry: true,
                };
                io.to(targetId).emit("message_deleted", payload);
                const sockId = onlineUsers.get(targetId);
                if (sockId) {
                  io.to(sockId).emit("message_deleted", payload);
                }
              });
            });
          }
        }
      }
    } catch (err) {
      console.error("Error in background disappearing cleanup interval:", err);
    }
  }, 3000);

  setInterval(async () => {
    try {
      const now = new Date();
      const dueMessages = await Message.find({
        isScheduled: true,
        scheduledFor: { $lte: now },
      })
        .populate("sender", "username profilePicture publicKey")
        .populate("receiver", "username profilePicture publicKey")
        .populate("replyTo")
        .populate(
          "deliveredTo.user",
          "username profilePicture phoneNumber about",
        )
        .populate("readBy.user", "username profilePicture phoneNumber about")
        .populate({
          path: "statusId",
          populate: { path: "user", select: "username profilePicture" },
        });

      if (!dueMessages || dueMessages.length === 0) return;

      for (const msg of dueMessages) {
        msg.isScheduled = false;
        const targetSentTime = msg.scheduledFor
          ? new Date(msg.scheduledFor)
          : now;
        msg.createdAt = targetSentTime;
        const receiverId = (msg.receiver?._id || msg.receiver)?.toString();
        const senderId = (msg.sender?._id || msg.sender)?.toString();

        if (msg.isGroup) {
          msg.messageStatus = "send";
          await msg.save();

          if (msg.conversation) {
            await Conversation.findByIdAndUpdate(msg.conversation, {
              lastMessage: msg._id,
            });
            const conv = await Conversation.findById(msg.conversation)
              .select("participants")
              .lean();
            if (conv && conv.participants) {
              const payload = {
                ...msg.toObject(),
                conversationId: msg.conversation.toString(),
                isScheduled: false,
              };
              conv.participants.forEach((p) => {
                const pId = (p._id || p).toString();
                io.to(pId).emit("receive_message", payload);
                if (onlineUsers.has(pId)) {
                  io.to(onlineUsers.get(pId)).emit("receive_message", payload);
                }
              });
            }
          }
        } else {
          const isReceiverOnline = receiverId
            ? onlineUsers.has(receiverId)
            : false;
          msg.messageStatus = isReceiverOnline ? "delivered" : "send";
          if (isReceiverOnline) {
            msg.deliveredAt = now;
          }
          await msg.save();

          if (msg.conversation) {
            await Conversation.findByIdAndUpdate(msg.conversation, {
              lastMessage: msg._id,
            });
          }

          const payload = {
            ...msg.toObject(),
            conversationId: msg.conversation?.toString(),
            isScheduled: false,
          };

          if (senderId) {
            io.to(senderId).emit("receive_message", payload);
            io.to(senderId).emit("message_status_update", {
              messageId: msg._id.toString(),
              messageStatus: msg.messageStatus,
              deliveredAt: msg.deliveredAt?.toISOString(),
              isScheduled: false,
            });
            if (onlineUsers.has(senderId)) {
              io.to(onlineUsers.get(senderId)).emit("receive_message", payload);
              io.to(onlineUsers.get(senderId)).emit("message_status_update", {
                messageId: msg._id.toString(),
                messageStatus: msg.messageStatus,
                deliveredAt: msg.deliveredAt?.toISOString(),
                isScheduled: false,
              });
            }
          }

          if (receiverId) {
            io.to(receiverId).emit("receive_message", payload);
            if (onlineUsers.has(receiverId)) {
              io.to(onlineUsers.get(receiverId)).emit(
                "receive_message",
                payload,
              );
            }
          }
        }
      }
    } catch (err) {
      console.error("Error in scheduled messages runner:", err);
    }
  }, 2000);

  io.socketUserMap = onlineUsers;
  return io;
}

export { initializeSocket };
export default { initializeSocket };
