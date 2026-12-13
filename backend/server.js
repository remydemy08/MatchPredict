
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./config/db.js";
import matchRoutes from "./routes/matchRoutes.js";
import leagueRoutes from "./routes/leagueRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import syncRoutes from "./routes/syncRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { ensureAuthSchema } from "./services/authSchema.js";
dotenv.config();

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed."));
  },
  credentials: true,
  exposedHeaders: ["Retry-After"],
}));
app.use(express.json({ limit: "32kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/leagues", leagueRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/sync", syncRoutes);
app.get("/", (req, res) => {
  res.json({
    message: "MatchPredict AI Backend is running!"
  });
});

app.use((error, req, res, next) => {
  console.error("Unhandled API error:", error);
  if (res.headersSent) return next(error);
  return res.status(500).json({
    message: "An unexpected server error occurred.",
  });
});

async function startServer() {
  try {
    const connection = await db.getConnection();
    console.log("MySQL Connected Successfully!");
    connection.release();

    await ensureAuthSchema();

    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
  }
}

startServer();
