import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";

let ioInstance = null;
const userSocketMap = new Map(); // userId (string) -> Set<socketId>

/**
 * Emit an event to every active socket belonging to a specific user.
 */
export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  const sockets = userSocketMap.get(userId.toString());
  if (!sockets) return;
  sockets.forEach((socketId) => {
    ioInstance.to(socketId).emit(event, payload);
  });
};

/**
 * Return array of currently connected user IDs.
 */
export const getOnlineUserIds = () => Array.from(userSocketMap.keys());

/**
 * Initialize Socket.IO server with JWT authentication and real-time chat events.
 */
export const initSocket = (httpServer, clientOrigin) => {
  const allowedOrigins = (clientOrigin || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim());

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate every socket connection via JWT
  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace("Bearer ", "");

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("_id username name");
      if (!user) {
        return next(new Error("User not found"));
      }

      socket.userId = user._id.toString();
      next();
    } catch (error) {
      next(new Error("Invalid or expired socket token"));
    }
  });

  ioInstance.on("connection", async (socket) => {
    const userId = socket.userId;

    if (!userSocketMap.has(userId)) {
      userSocketMap.set(userId, new Set());
    }
    const userSockets = userSocketMap.get(userId);
    const wasOffline = userSockets.size === 0;
    userSockets.add(socket.id);

    if (wasOffline) {
      await User.findByIdAndUpdate(userId, { onlineStatus: true });
      ioInstance.emit("userStatusChanged", {
        userId,
        onlineStatus: true,
        lastSeen: new Date(),
      });
    }

    // Send currently online user IDs to newly connected socket
    socket.emit("onlineUsers", getOnlineUserIds());

    // Typing indicators
    socket.on("typing", ({ receiverId }) => {
      if (!receiverId) return;
      emitToUser(receiverId, "typing", { senderId: userId });
    });

    socket.on("stopTyping", ({ receiverId }) => {
      if (!receiverId) return;
      emitToUser(receiverId, "stopTyping", { senderId: userId });
    });

    // Real-time read receipt synchronization
    socket.on("markMessagesRead", async ({ friendId }) => {
      try {
        if (!friendId) return;
        const result = await Message.updateMany(
          { sender: friendId, receiver: userId, isRead: false },
          { $set: { isRead: true } }
        );
        if (result.modifiedCount > 0) {
          emitToUser(friendId, "messagesRead", { readerId: userId });
        }
      } catch (err) {
        console.error("Socket markMessagesRead error:", err.message);
      }
    });

    // Direct socket message sending (persists to MongoDB and relays in real time)
    socket.on("sendMessage", async ({ receiverId, message }, callback) => {
      try {
        const trimmed = typeof message === "string" ? message.trim() : "";
        if (!receiverId || !trimmed) {
          if (typeof callback === "function") {
            callback({ success: false, message: "Receiver and message are required" });
          }
          return;
        }

        const senderUser = await User.findById(userId).select("friends");
        const isFriend = senderUser?.friends.some(
          (id) => id.toString() === receiverId.toString()
        );

        if (!isFriend) {
          if (typeof callback === "function") {
            callback({ success: false, message: "You can only message accepted friends" });
          }
          return;
        }

        const saved = await Message.create({
          sender: userId,
          receiver: receiverId,
          message: trimmed,
        });

        emitToUser(receiverId, "newMessage", saved);
        emitToUser(userId, "newMessage", saved);

        if (typeof callback === "function") {
          callback({ success: true, data: saved });
        }
      } catch (err) {
        if (typeof callback === "function") {
          callback({ success: false, message: err.message });
        }
      }
    });

    socket.on("disconnect", async () => {
      const sockets = userSocketMap.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          userSocketMap.delete(userId);
          const lastSeen = new Date();
          await User.findByIdAndUpdate(userId, {
            onlineStatus: false,
            lastSeen,
          });
          ioInstance.emit("userStatusChanged", {
            userId,
            onlineStatus: false,
            lastSeen,
          });
        }
      }
    });
  });

  return ioInstance;
};
