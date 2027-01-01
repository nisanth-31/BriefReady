import "dotenv/config";
import express from "express";
import cors from "cors";
import analyzeRouter from "./routes/analyze.js";
import briefsRouter from "./routes/briefs.js";
import publicClarifyRouter from "./routes/publicClarify.js";
import authRouter, { seedJudgeAccount } from "./routes/auth.js";
import { connectDB, isDBConnected } from "./config/db.js";

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Blocked by CORS"));
    },
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "BriefReady Backend",
    database: isDBConnected() ? "connected" : "disabled",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/analyze", analyzeRouter);
app.use("/api/briefs", briefsRouter);
app.use("/api/public/clarify", publicClarifyRouter);

async function start() {
  await connectDB();
  await seedJudgeAccount();
  app.listen(PORT, () => {
    console.log(`BriefReady backend running on http://localhost:${PORT}`);
  });
}

start();
