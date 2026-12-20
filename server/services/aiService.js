import User from "../models/user.js";
import {
  META_AI_USER_ID,
  META_AI_AVATAR,
  executeMetaAiWorkflow,
} from "./ai/index.js";

export async function ensureMetaAiUser() {
  try {
    let aiUser = await User.findById(META_AI_USER_ID);
    if (!aiUser) {
      aiUser = await User.findOne({ username: "Meta AI" });
    }
    if (!aiUser) {
      aiUser = new User({
        _id: META_AI_USER_ID,
        username: "Meta AI",
        about:
          "Responses are generated locally by AI. Some may be inaccurate or inappropriate.",
        isVerified: true,
        isAI: true,
        isOnline: true,
        profilePicture: META_AI_AVATAR,
      });
      await aiUser.save();
    } else {
      let changed = false;
      if (!aiUser.isAI) {
        aiUser.isAI = true;
        changed = true;
      }
      if (!aiUser.isVerified) {
        aiUser.isVerified = true;
        changed = true;
      }
      if (!aiUser.isOnline) {
        aiUser.isOnline = true;
        changed = true;
      }
      if (
        !aiUser.about ||
        aiUser.about.includes("Ask me anything") ||
        aiUser.about.includes("Always here to help")
      ) {
        aiUser.about =
          "Responses are generated locally by AI. Some may be inaccurate or inappropriate.";
        changed = true;
      }
      if (
        !aiUser.profilePicture ||
        aiUser.profilePicture.includes("wikimedia.org")
      ) {
        aiUser.profilePicture = META_AI_AVATAR;
        changed = true;
      }
      if (changed) await aiUser.save();
    }
    return aiUser;
  } catch (err) {
    console.error("Error ensuring Meta AI user:", err?.message);
    return null;
  }
}

export async function processMetaAiQuery(
  prompt,
  chatHistory = [],
  persona = "default",
  options = {},
) {
  return executeMetaAiWorkflow(prompt, chatHistory, persona, options);
}

export { META_AI_USER_ID, META_AI_AVATAR };

export default {
  META_AI_USER_ID,
  META_AI_AVATAR,
  ensureMetaAiUser,
  processMetaAiQuery,
};
