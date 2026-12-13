
import express from "express";
import { syncLeagueData } from "../controllers/syncController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth);
router.post("/league", syncLeagueData);

export default router;
