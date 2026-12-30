
import express from "express";

import {
  getUsers,
  toggleBanUser,
  getReports,
  updateReport
} from "../controllers/adminController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/users", getUsers);
router.patch("/users/:id/ban", toggleBanUser);

router.get("/reports", getReports);
router.patch("/reports/:id", updateReport);

export default router;
