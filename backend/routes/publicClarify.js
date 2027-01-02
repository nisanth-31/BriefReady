import { Router } from "express";
import { Brief } from "../models/Brief.js";
import { isDBConnected } from "../config/db.js";

const router = Router();

router.use((req, res, next) => {
  if (!isDBConnected()) {
    return res.status(503).json({ error: "Database is unavailable right now." });
  }
  next();
});

// GET /api/public/clarify/:token — zero-login read-only question list for client
router.get("/:token", async (req, res) => {
  try {
    const doc = await Brief.findOne({ clarifyToken: req.params.token })
      .select("brief.summary questions status updatedAt")
      .lean();

    if (!doc) {
      return res.status(404).json({ error: "Clarification link is invalid or expired." });
    }

    return res.json({
      summary: doc.brief?.summary || "Project Clarification",
      questions: Array.isArray(doc.questions) ? doc.questions : [],
      status: doc.status,
      updatedAt: doc.updatedAt,
    });
  } catch (err) {
    console.error("GET /api/public/clarify/:token error:", err);
    return res.status(500).json({ error: "Could not load clarification questions." });
  }
});

// POST /api/public/clarify/:token/answers — client submits replies without login
router.post("/:token/answers", async (req, res) => {
  try {
    const doc = await Brief.findOne({ clarifyToken: req.params.token });
    if (!doc) {
      return res.status(404).json({ error: "Clarification link is invalid or expired." });
    }

    const clientName =
      typeof req.body?.clientName === "string" && req.body.clientName.trim()
        ? req.body.clientName.trim().slice(0, 60)
        : "Client";
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const questions = Array.isArray(doc.questions) ? [...doc.questions] : [];

    let updatedCount = 0;
    answers.forEach((ans, idx) => {
      if (typeof ans === "string" && questions[idx]) {
        const trimmed = ans.trim().slice(0, 1000);
        if (trimmed && trimmed !== questions[idx].answer) {
          questions[idx] = {
            ...(questions[idx].toObject ? questions[idx].toObject() : questions[idx]),
            answer: trimmed,
            answeredBy: `${clientName} (Client Link)`,
            answeredAt: new Date(),
          };
          updatedCount += 1;
        }
      }
    });

    if (updatedCount > 0) {
      doc.questions = questions;
      doc.markModified("questions");

      if (!Array.isArray(doc.activityLog)) doc.activityLog = [];
      doc.activityLog.push({
        action: "Client Submitted Replies",
        actor: clientName,
        detail: `Answered ${updatedCount} question(s) via public clarification link`,
        createdAt: new Date(),
      });
      doc.markModified("activityLog");

      await doc.save();
    }

    return res.json({
      updatedCount,
      questions: doc.questions,
    });
  } catch (err) {
    console.error("POST /api/public/clarify/:token/answers error:", err);
    return res.status(500).json({ error: "Could not submit your answers." });
  }
});

export default router;
