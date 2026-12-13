
import express from "express";

import {
  getMatches,
  getTeamAnalysis,
  getMatchPrediction,
  getHeadToHead,
  getTopToday
} from "../controllers/matchController.js";
import { getMatchLeagues } from "../controllers/leagueController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/top-today", getTopToday);
router.use(requireAuth);
router.get("/leagues", getMatchLeagues);
router.get("/", getMatches);
router.get("/leagues/:leagueId/analysis/:teamId", getTeamAnalysis);
router.get("/analysis/:teamId", getTeamAnalysis);
router.get(
  "/leagues/:leagueId/prediction/:homeTeamId/:awayTeamId",
  getMatchPrediction,
);
router.get("/prediction/:homeTeamId/:awayTeamId", getMatchPrediction);
router.get(
  "/leagues/:leagueId/head-to-head/:homeTeamId/:awayTeamId",
  getHeadToHead,
);
router.get("/head-to-head/:homeTeamId/:awayTeamId", getHeadToHead);

export default router;
