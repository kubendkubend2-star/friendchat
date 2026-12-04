import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

/**
 * @desc    Search users by username or name (excluding current user) with relationship status
 * @route   GET /api/users/search?q=username
 * @access  Private
 */
export const searchUsers = async (req, res, next) => {
  try {
    const query = (req.query.q || "").trim();
    const currentUserId = req.user._id;

    const filter = {
      _id: { $ne: currentUserId },
    };

    if (query) {
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { username: { $regex: escaped, $options: "i" } },
        { name: { $regex: escaped, $options: "i" } },
      ];
    }

    const users = await User.find(filter)
      .select("name username profilePicture bio onlineStatus lastSeen createdAt")
      .sort({ onlineStatus: -1, username: 1 })
      .limit(25);

    const currentUser = await User.findById(currentUserId).select("friends");
    const friendSet = new Set(
      (currentUser?.friends || []).map((id) => id.toString())
    );

    const pendingRequests = await FriendRequest.find({
      status: "pending",
      $or: [{ sender: currentUserId }, { receiver: currentUserId }],
    });

    const enrichedUsers = users.map((u) => {
      const uid = u._id.toString();
      let relationship = "none";
      let requestId = null;

      if (friendSet.has(uid)) {
        relationship = "friends";
      } else {
        const sent = pendingRequests.find(
          (r) =>
            r.sender.toString() === currentUserId.toString() &&
            r.receiver.toString() === uid
        );
        const received = pendingRequests.find(
          (r) =>
            r.receiver.toString() === currentUserId.toString() &&
            r.sender.toString() === uid
        );

        if (sent) {
          relationship = "request_sent";
          requestId = sent._id;
        } else if (received) {
          relationship = "request_received";
          requestId = received._id;
        }
      }

      return {
        _id: u._id,
        name: u.name,
        username: u.username,
        profilePicture: u.profilePicture,
        bio: u.bio,
        onlineStatus: u.onlineStatus,
        lastSeen: u.lastSeen,
        createdAt: u.createdAt,
        relationship,
        requestId,
      };
    });

    res.status(200).json({
      success: true,
      users: enrichedUsers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    View a user's public profile
 * @route   GET /api/users/:id
 * @access  Private
 */
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(
      "name username profilePicture bio onlineStatus lastSeen createdAt friends"
    );

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    const isFriend = user.friends.some(
      (id) => id.toString() === req.user._id.toString()
    );

    let relationship = "none";
    let requestId = null;

    if (req.user._id.toString() === user._id.toString()) {
      relationship = "self";
    } else if (isFriend) {
      relationship = "friends";
    } else {
      const pending = await FriendRequest.findOne({
        status: "pending",
        $or: [
          { sender: req.user._id, receiver: user._id },
          { sender: user._id, receiver: req.user._id },
        ],
      });
      if (pending) {
        relationship =
          pending.sender.toString() === req.user._id.toString()
            ? "request_sent"
            : "request_received";
        requestId = pending._id;
      }
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        profilePicture: user.profilePicture,
        bio: user.bio,
        onlineStatus: user.onlineStatus,
        lastSeen: user.lastSeen,
        createdAt: user.createdAt,
        friendCount: user.friends.length,
        relationship,
        requestId,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user's profile (name, bio, profilePicture)
 * @route   PUT /api/users/profile
 * @access  Private
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, bio, profilePicture } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    if (typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }
    if (typeof bio === "string") {
      user.bio = bio.trim();
    }
    if (req.file) {
      user.profilePicture = `/uploads/${req.file.filename}`;
    } else if (typeof profilePicture === "string") {
      user.profilePicture = profilePicture.trim();
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: user.toPublicJSON(),
    });
  } catch (error) {
    next(error);
  }
};
