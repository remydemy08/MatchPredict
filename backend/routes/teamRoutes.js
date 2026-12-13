
import express from "express";
import {
  getTeams,
  getTeamById
} from "../controllers/teamController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", getTeams);
router.get("/:id", getTeamById);

export default router;
