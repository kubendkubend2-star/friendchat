import FriendRequest from "../models/FriendRequest.js";
import User from "../models/User.js";
import { emitToUser } from "../socket/socketHandler.js";

/**
 * @desc    Send a friend request
 * @route   POST /api/friend-requests/send/:receiverId
 * @access  Private
 */
export const sendFriendRequest = async (req, res, next) => {
  try {
    const senderId = req.user._id;
    const { receiverId } = req.params;

    if (senderId.toString() === receiverId) {
      res.status(400);
      throw new Error("You cannot send a friend request to yourself");
    }

    const receiver = await User.findById(receiverId).select(
      "name username profilePicture friends"
    );
    if (!receiver) {
      res.status(404);
      throw new Error("Target user not found");
    }

    const alreadyFriends = receiver.friends.some(
      (id) => id.toString() === senderId.toString()
    );
    if (alreadyFriends) {
      res.status(400);
      throw new Error("You are already friends with this user");
    }

    // Prevent duplicate pending requests in either direction
    const existingPending = await FriendRequest.findOne({
      status: "pending",
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    });

    if (existingPending) {
      res.status(400);
      if (existingPending.sender.toString() === senderId.toString()) {
        throw new Error("Friend request already sent");
      }
      throw new Error(
        "This user already sent you a friend request. Check your incoming requests!"
      );
    }

    const request = await FriendRequest.create({
      sender: senderId,
      receiver: receiverId,
      status: "pending",
    });

    const populated = await FriendRequest.findById(request._id)
      .populate("sender", "name username profilePicture bio onlineStatus")
      .populate("receiver", "name username profilePicture bio onlineStatus");

    emitToUser(receiverId, "friendRequestReceived", populated);

    res.status(201).json({
      success: true,
      message: "Friend request sent",
      request: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get incoming and sent pending friend requests
 * @route   GET /api/friend-requests
 * @access  Private
 */
export const getFriendRequests = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [incoming, sent] = await Promise.all([
      FriendRequest.find({ receiver: userId, status: "pending" })
        .populate("sender", "name username profilePicture bio onlineStatus")
        .sort({ createdAt: -1 }),
      FriendRequest.find({ sender: userId, status: "pending" })
        .populate("receiver", "name username profilePicture bio onlineStatus")
        .sort({ createdAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      incoming,
      sent,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Accept a received friend request
 * @route   PUT /api/friend-requests/accept/:requestId
 * @access  Private
 */
export const acceptFriendRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    const request = await FriendRequest.findById(requestId);
    if (!request) {
      res.status(404);
      throw new Error("Friend request not found");
    }

    if (request.receiver.toString() !== userId.toString()) {
      res.status(403);
      throw new Error("You are not authorized to accept this request");
    }

    if (request.status !== "pending") {
      res.status(400);
      throw new Error(`Friend request has already been ${request.status}`);
    }

    request.status = "accepted";
    await request.save();

    // Add both users to each other's friends list atomically
    await Promise.all([
      User.findByIdAndUpdate(request.sender, {
        $addToSet: { friends: request.receiver },
      }),
      User.findByIdAndUpdate(request.receiver, {
        $addToSet: { friends: request.sender },
      }),
    ]);

    const [senderUser, receiverUser] = await Promise.all([
      User.findById(request.sender).select(
        "name username profilePicture bio onlineStatus lastSeen createdAt"
      ),
      User.findById(request.receiver).select(
        "name username profilePicture bio onlineStatus lastSeen createdAt"
      ),
    ]);

    emitToUser(request.sender, "friendRequestAccepted", {
      requestId: request._id,
      friend: receiverUser,
    });
    emitToUser(request.receiver, "friendRequestAccepted", {
      requestId: request._id,
      friend: senderUser,
    });

    res.status(200).json({
      success: true,
      message: "Friend request accepted",
      friend: senderUser,
      requestId: request._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a received friend request
 * @route   PUT /api/friend-requests/reject/:requestId
 * @access  Private
 */
export const rejectFriendRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    const request = await FriendRequest.findById(requestId);
    if (!request) {
      res.status(404);
      throw new Error("Friend request not found");
    }

    if (request.receiver.toString() !== userId.toString()) {
      res.status(403);
      throw new Error("You are not authorized to reject this request");
    }

    if (request.status !== "pending") {
      res.status(400);
      throw new Error(`Friend request has already been ${request.status}`);
    }

    request.status = "rejected";
    await request.save();

    emitToUser(request.sender, "friendRequestRejected", {
      requestId: request._id,
      receiverId: userId,
    });

    res.status(200).json({
      success: true,
      message: "Friend request rejected",
      requestId: request._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel a sent pending friend request
 * @route   DELETE /api/friend-requests/cancel/:requestId
 * @access  Private
 */
export const cancelFriendRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    const request = await FriendRequest.findById(requestId);
    if (!request) {
      res.status(404);
      throw new Error("Friend request not found");
    }

    if (request.sender.toString() !== userId.toString()) {
      res.status(403);
      throw new Error("You are not authorized to cancel this request");
    }

    if (request.status !== "pending") {
      res.status(400);
      throw new Error("Only pending friend requests can be cancelled");
    }

    const receiverId = request.receiver;
    await request.deleteOne();

    emitToUser(receiverId, "friendRequestCancelled", {
      requestId: request._id,
      senderId: userId,
    });

    res.status(200).json({
      success: true,
      message: "Friend request cancelled",
      requestId: request._id,
    });
  } catch (error) {
    next(error);
  }
};
