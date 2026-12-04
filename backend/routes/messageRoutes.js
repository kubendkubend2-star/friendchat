import express from "express";
import {
  getMessages,
  sendMessage,
  markMessagesAsRead,
} from "../controllers/messageController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.put("/read/:friendId", markMessagesAsRead);
router.get("/:friendId", getMessages);
router.post("/:receiverId", sendMessage);

export default router;
