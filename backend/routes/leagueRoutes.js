
import express from "express";
import { getLeagues } from "../controllers/leagueController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", getLeagues);

export default router;
