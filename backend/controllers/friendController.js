import User from "../models/User.js";
import Message from "../models/Message.js";
import FriendRequest from "../models/FriendRequest.js";
import { emitToUser } from "../socket/socketHandler.js";

/**
 * @desc    Get accepted friends list with unread counts, last message, and shared message totals
 * @route   GET /api/friends
 * @access  Private
 */
export const getFriendsList = async (req, res, next) => {
  try {
    const currentUserId = req.user._id;
    const user = await User.findById(currentUserId).populate(
      "friends",
      "name username profilePicture bio onlineStatus lastSeen createdAt"
    );

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    const friendsWithMeta = await Promise.all(
      user.friends.map(async (friend) => {
        const [unreadCount, lastMessage, totalMessages] = await Promise.all([
          Message.countDocuments({
            sender: friend._id,
            receiver: currentUserId,
            isRead: false,
          }),
          Message.findOne({
            $or: [
              { sender: currentUserId, receiver: friend._id },
              { sender: friend._id, receiver: currentUserId },
            ],
          }).sort({ createdAt: -1 }),
          Message.countDocuments({
            $or: [
              { sender: currentUserId, receiver: friend._id },
              { sender: friend._id, receiver: currentUserId },
            ],
          }),
        ]);

        return {
          _id: friend._id,
          name: friend.name,
          username: friend.username,
          profilePicture: friend.profilePicture,
          bio: friend.bio,
          onlineStatus: friend.onlineStatus,
          lastSeen: friend.lastSeen,
          createdAt: friend.createdAt,
          unreadCount,
          totalMessages,
          lastMessage: lastMessage || null,
        };
      })
    );

    // Sort friends by most recent message activity, then online status, then name
    friendsWithMeta.sort((a, b) => {
      const timeA = a.lastMessage
        ? new Date(a.lastMessage.createdAt).getTime()
        : 0;
      const timeB = b.lastMessage
        ? new Date(b.lastMessage.createdAt).getTime()
        : 0;
      if (timeB !== timeA) return timeB - timeA;
      if (a.onlineStatus !== b.onlineStatus) return a.onlineStatus ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    res.status(200).json({
      success: true,
      friends: friendsWithMeta,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a friend from both users' friends lists
 * @route   DELETE /api/friends/:friendId
 * @access  Private
 */
export const removeFriend = async (req, res, next) => {
  try {
    const currentUserId = req.user._id;
    const { friendId } = req.params;

    const friend = await User.findById(friendId);
    if (!friend) {
      res.status(404);
      throw new Error("Friend user not found");
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $pull: { friends: friendId },
      }),
      User.findByIdAndUpdate(friendId, {
        $pull: { friends: currentUserId },
      }),
      // Clean up accepted request records so users can reconnect in the future
      FriendRequest.deleteMany({
        status: "accepted",
        $or: [
          { sender: currentUserId, receiver: friendId },
          { sender: friendId, receiver: currentUserId },
        ],
      }),
    ]);

    emitToUser(friendId, "friendRemoved", { userId: currentUserId.toString() });
    emitToUser(currentUserId, "friendRemoved", { userId: friendId.toString() });

    res.status(200).json({
      success: true,
      message: "Friend removed successfully",
      friendId,
    });
  } catch (error) {
    next(error);
  }
};
