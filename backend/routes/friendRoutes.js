import express from "express";
import {
  getFriendsList,
  removeFriend,
} from "../controllers/friendController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", getFriendsList);
router.delete("/:friendId", removeFriend);

export default router;
