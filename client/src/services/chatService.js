import { io } from "socket.io-client";
import useUserStore from "../store/useUserStore";
import useLayoutStore from "../store/layoutStore";
import useServerStatusStore from "../store/serverStatusStore";
import { BACKEND_URL, getAuthToken } from "./url.services";

let socket = null;

export const initializeSocket = () => {
  if (socket) {
    socket.disconnect();
  }

  socket = io(BACKEND_URL, {
    transports: ["websocket", "polling"],
    withCredentials: true,
    auth: (cb) => {
      const token = getAuthToken();
      cb(token ? { token } : {});
    },
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on("connect", () => {
    console.log(" Connected:", socket.id);
    if (typeof window !== "undefined") {
      window.__whatsapp_socket = socket;
    }
    useServerStatusStore.getState().reportConnectionSuccess();
    emitUserConnected();
  });

  socket.on("profile_updated", (data) => {
    console.log("PROFILE UPDATED:", data);
    const currentUser = useUserStore.getState().user;

    if (currentUser?._id === data.userId) {
      useUserStore.getState().updateUser({
        username: data.username,
        about: data.about,
        aboutUpdatedAt: data.aboutUpdatedAt,
        profilePicture: data.profilePicture,
      });
    }
    const selectedContact = useLayoutStore.getState().selectedContact;

    if (selectedContact?._id === data.userId) {
      useLayoutStore.getState().updateSelectedContact({
        username: data.username,
        about: data.about,
        aboutUpdatedAt: data.aboutUpdatedAt,
        profilePicture: data.profilePicture,
      });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("❌ Disconnected:", reason);
    if (reason !== "io client disconnect") {
      useServerStatusStore.getState().reportConnectionFailure({
        errorCode: "SOCKET_DISCONNECTED",
        message: "Real-time connection to the server was lost.",
      });
    }
  });

  socket.on("connect_error", (error) => {
    console.error("❌ Socket error:", error.message);
    useServerStatusStore.getState().reportConnectionFailure({
      errorCode: "SOCKET_CONNECT_ERROR",
      message: error?.message || "Unable to establish real-time connection.",
    });
  });

  return socket;
};

export const reconnectSocket = () => {
  if (socket) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }
  return initializeSocket();
};

const emitUserConnected = () => {
  if (!socket) return;

  const user = useUserStore.getState().user;

  if (user?._id) {
    socket.emit("user_connected", user._id);
  }
};

export const getSocket = () => {
  return socket || initializeSocket();
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
