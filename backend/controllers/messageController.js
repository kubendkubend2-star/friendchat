import Message from "../models/Message.js";
import User from "../models/User.js";
import { emitToUser } from "../socket/socketHandler.js";

/**
 * @desc    Get private chat history between current user and a friend
 * @route   GET /api/messages/:friendId
 * @access  Private
 */
export const getMessages = async (req, res, next) => {
  try {
    const currentUserId = req.user._id;
    const { friendId } = req.params;

    const currentUser = await User.findById(currentUserId).select("friends");
    const isFriend = currentUser?.friends.some(
      (id) => id.toString() === friendId
    );

    if (!isFriend) {
      res.status(403);
      throw new Error("You can only view messages with accepted friends");
    }

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: friendId },
        { sender: friendId, receiver: currentUserId },
      ],
    }).sort({ createdAt: 1 });

    // Mark incoming unread messages as read when opening conversation
    const updateResult = await Message.updateMany(
      { sender: friendId, receiver: currentUserId, isRead: false },
      { $set: { isRead: true } }
    );

    if (updateResult.modifiedCount > 0) {
      emitToUser(friendId, "messagesRead", {
        readerId: currentUserId.toString(),
      });
    }

    res.status(200).json({
      success: true,
      messages,
      totalMessages: messages.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send a private message to a friend
 * @route   POST /api/messages/:receiverId
 * @access  Private
 */
export const sendMessage = async (req, res, next) => {
  try {
    const senderId = req.user._id;
    const { receiverId } = req.params;
    const { message } = req.body;

    if (!message || !message.trim()) {
      res.status(400);
      throw new Error("Message text cannot be empty");
    }

    const senderUser = await User.findById(senderId).select("friends");
    const isFriend = senderUser?.friends.some(
      (id) => id.toString() === receiverId
    );

    if (!isFriend) {
      res.status(403);
      throw new Error("You can only send messages to accepted friends");
    }

    const newMessage = await Message.create({
      sender: senderId,
      receiver: receiverId,
      message: message.trim(),
    });

    // Real-time delivery to receiver and sender's other active tabs
    emitToUser(receiverId, "newMessage", newMessage);
    emitToUser(senderId, "newMessage", newMessage);

    res.status(201).json({
      success: true,
      data: newMessage,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all messages from a friend as read
 * @route   PUT /api/messages/read/:friendId
 * @access  Private
 */
export const markMessagesAsRead = async (req, res, next) => {
  try {
    const currentUserId = req.user._id;
    const { friendId } = req.params;

    const result = await Message.updateMany(
      { sender: friendId, receiver: currentUserId, isRead: false },
      { $set: { isRead: true } }
    );

    if (result.modifiedCount > 0) {
      emitToUser(friendId, "messagesRead", {
        readerId: currentUserId.toString(),
      });
    }

    res.status(200).json({
      success: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};
