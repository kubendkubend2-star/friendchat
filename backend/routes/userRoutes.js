import express from "express";
import {
  searchUsers,
  getUserProfile,
  updateProfile,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadAvatar } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/search", searchUsers);
router.put("/profile", uploadAvatar.single("profilePicture"), updateProfile);
router.get("/:id", getUserProfile);

export default router;
