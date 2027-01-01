import crypto from "crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { Brief } from "../models/Brief.js";
import { User } from "../models/User.js";
import { isDBConnected } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { detectScopeChange } from "../services/scopeCheck.js";

const router = Router();
const ALLOWED_STATUSES = ["draft", "awaiting_client", "ready_for_dev"];
const STATUS_LABELS = {
  draft: "Draft",
  awaiting_client: "Awaiting Client",
  ready_for_dev: "Ready for Dev",
};

function ensureDB(req, res, next) {
  if (!isDBConnected()) {
    return res.status(503).json({
      error: "Database persistence is not configured on this server.",
      persistenceEnabled: false,
    });
  }
  next();
}

router.use(ensureDB, requireAuth);

async function getAccessFilter(req, briefId) {
  const user = await User.findById(req.user.id).select("teamCode").lean();
  const teamCode = user?.teamCode || "";
  if (teamCode) {
    return { _id: briefId, $or: [{ userId: req.user.id }, { teamCode }] };
  }
  return { _id: briefId, userId: req.user.id };
}

// GET /api/briefs/stats
router.get("/stats", async (req, res) => {
  try {
    const scope = req.query.scope === "team" ? "team" : "mine";
    const user = await User.findById(req.user.id).select("teamCode").lean();
    const teamCode = user?.teamCode || "";

    const filter =
      scope === "team" && teamCode ? { teamCode } : { userId: req.user.id };

    const docs = await Brief.find(filter)
      .select("status confirmed unclear missing verificationSummary")
      .lean();

    const byStatus = { draft: 0, awaiting_client: 0, ready_for_dev: 0 };
    const missingCounts = {};
    let totalCompleteness = 0;
    let totalChecked = 0;
    let totalVerified = 0;

    for (const d of docs) {
      byStatus[d.status || "draft"] = (byStatus[d.status || "draft"] || 0) + 1;
      const c = d.confirmed?.length || 0;
      const u = d.unclear?.length || 0;
      const m = d.missing?.length || 0;
      const denom = c + u + m;
      totalCompleteness += denom > 0 ? (c / denom) * 100 : 0;

      totalChecked += d.verificationSummary?.totalChecked || 0;
      totalVerified += d.verificationSummary?.verifiedCount || 0;

      for (const item of d.missing || []) {
        const key = (item.field || "").trim();
        if (key) missingCounts[key] = (missingCounts[key] || 0) + 1;
      }
    }

    const topMissing = Object.entries(missingCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([field, count]) => ({ field, count }));

    return res.json({
      scope: scope === "team" && teamCode ? "team" : "mine",
      totalBriefs: docs.length,
      avgCompleteness: docs.length ? Math.round(totalCompleteness / docs.length) : 0,
      verificationRate: totalChecked ? Math.round((totalVerified / totalChecked) * 100) : 100,
      byStatus,
      topMissing,
    });
  } catch (err) {
    console.error("GET /api/briefs/stats error:", err);
    return res.status(500).json({ error: "Could not load analytics." });
  }
});

// GET /api/briefs?scope=mine|team
router.get("/", async (req, res) => {
  try {
    const scope = req.query.scope === "team" ? "team" : "mine";
    const user = await User.findById(req.user.id).select("teamCode").lean();
    const teamCode = user?.teamCode || "";

    let filter = { userId: req.user.id };
    if (scope === "team") {
      if (!teamCode) return res.json([]);
      filter = { teamCode };
    }

    const briefs = await Brief.find(filter)
      .sort({ createdAt: -1 })
      .limit(30)
      .select(
        "brief.summary projectType status assignee createdByName teamCode confirmed unclear missing verificationSummary createdAt updatedAt"
      )
      .lean();

    const formatted = briefs.map((b) => {
      const total =
        (b.confirmed?.length || 0) +
        (b.unclear?.length || 0) +
        (b.missing?.length || 0);
      const completeness =
        total > 0 ? Math.round(((b.confirmed?.length || 0) / total) * 100) : 0;

      return {
        id: b._id.toString(),
        summary: b.brief?.summary || "Untitled brief",
        projectType: b.projectType || "auto",
        status: b.status || "draft",
        assignee: b.assignee || "",
        createdByName: b.createdByName || "Team Member",
        teamCode: b.teamCode || "",
        completeness,
        verifiedCount: b.verificationSummary?.verifiedCount || 0,
        totalChecked: b.verificationSummary?.totalChecked || 0,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
      };
    });

    return res.json(formatted);
  } catch (err) {
    console.error("GET /api/briefs error:", err);
    return res.status(500).json({ error: "Could not load saved briefs." });
  }
});

// POST /api/briefs
router.post("/", async (req, res) => {
  try {
    const {
      rawText,
      projectType,
      status,
      assignee,
      confirmed = [],
      unclear = [],
      missing = [],
      questions = [],
      checklist = [],
      brief,
      verificationSummary,
    } = req.body || {};

    if (!rawText || typeof rawText !== "string" || !brief?.summary) {
      return res.status(400).json({
        error: "Invalid brief payload: rawText and brief.summary are required.",
      });
    }

    const user = await User.findById(req.user.id).select("name teamCode").lean();
    const actor = user?.name || req.user.name || "Team Member";
    const clarifyToken = crypto.randomBytes(12).toString("hex");

    const saved = await Brief.create({
      userId: req.user.id,
      createdByName: actor,
      teamCode: user?.teamCode || "",
      clarifyToken,
      rawText: rawText.trim().slice(0, 10000),
      projectType: projectType || "auto",
      status: ALLOWED_STATUSES.includes(status) ? status : "draft",
      assignee: typeof assignee === "string" ? assignee.trim().slice(0, 80) : "",
      teamNotes: [],
      scopeChecks: [],
      activityLog: [
        {
          action: "Brief Created",
          actor,
          detail: `Verified ${verificationSummary?.verifiedCount || 0}/${verificationSummary?.totalChecked || 0} source quotes`,
        },
      ],
      confirmed,
      unclear,
      missing,
      questions: questions.map((q) => ({ ...q, answer: "", answeredBy: "", answeredAt: null })),
      checklist,
      brief,
      verificationSummary,
    });

    return res.status(201).json({
      id: saved._id.toString(),
      clarifyToken: saved.clarifyToken,
      createdAt: saved.createdAt,
      activityLog: saved.activityLog,
      data: saved,
    });
  } catch (err) {
    console.error("POST /api/briefs error:", err);
    return res.status(500).json({ error: "Could not save brief right now." });
  }
});

// PUT /api/briefs/:id
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid brief ID format." });
    }

    const updates = {};
    const actor = req.user.name || "Team Member";
    let logEntry = null;

    if (req.body.checklist !== undefined) updates.checklist = req.body.checklist;
    if (req.body.brief !== undefined) {
      updates.brief = req.body.brief;
      logEntry = { action: "Brief Updated", actor, detail: "Saved brief & checklist edits" };
    }
    if (ALLOWED_STATUSES.includes(req.body.status)) {
      updates.status = req.body.status;
      logEntry = {
        action: "Status Changed",
        actor,
        detail: `Moved to ${STATUS_LABELS[req.body.status]}`,
      };
    }
    if (typeof req.body.assignee === "string") {
      updates.assignee = req.body.assignee.trim().slice(0, 80);
    }

    const filter = await getAccessFilter(req, id);
    const updateDoc = logEntry
      ? { $set: updates, $push: { activityLog: logEntry } }
      : { $set: updates };

    const updated = await Brief.findOneAndUpdate(filter, updateDoc, {
      returnDocument: "after",
    }).lean();
    if (!updated) return res.status(404).json({ error: "Brief not found." });

    return res.json({
      id: updated._id.toString(),
      status: updated.status,
      assignee: updated.assignee,
      activityLog: updated.activityLog || [],
      updatedAt: updated.updatedAt,
    });
  } catch (err) {
    console.error("PUT /api/briefs/:id error:", err);
    return res.status(500).json({ error: "Could not update brief right now." });
  }
});

// PUT /api/briefs/:id/questions/:index
router.put("/:id/questions/:index", async (req, res) => {
  try {
    const { id, index } = req.params;
    const qIndex = Number(index);
    if (!mongoose.Types.ObjectId.isValid(id) || Number.isNaN(qIndex) || qIndex < 0) {
      return res.status(400).json({ error: "Invalid brief ID or question index." });
    }

    const answer = typeof req.body?.answer === "string" ? req.body.answer.trim() : "";
    const filter = await getAccessFilter(req, id);
    const doc = await Brief.findOne(filter);
    if (!doc) return res.status(404).json({ error: "Brief not found." });
    if (!doc.questions[qIndex]) return res.status(404).json({ error: "Question not found." });

    const actor = req.user.name || "Team Member";
    doc.questions[qIndex].answer = answer;
    doc.questions[qIndex].answeredBy = answer ? actor : "";
    doc.questions[qIndex].answeredAt = answer ? new Date() : null;
    doc.activityLog.push({
      action: answer ? "Client Answer Logged" : "Answer Cleared",
      actor,
      detail: `Q${qIndex + 1}: ${doc.questions[qIndex].gap}`,
    });

    await doc.save();
    return res.json({ questions: doc.questions, activityLog: doc.activityLog });
  } catch (err) {
    console.error("PUT /api/briefs/:id/questions/:index error:", err);
    return res.status(500).json({ error: "Could not save client response." });
  }
});

// POST /api/briefs/:id/scope-check
router.post("/:id/scope-check", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid brief ID format." });
    }

    const newMessage =
      typeof req.body?.newMessage === "string" ? req.body.newMessage.trim() : "";
    if (newMessage.length < 10) {
      return res.status(400).json({
        error: "Please paste a follow-up client message of at least 10 characters.",
      });
    }

    const filter = await getAccessFilter(req, id);
    const doc = await Brief.findOne(filter);
    if (!doc) return res.status(404).json({ error: "Brief not found." });

    const actor = req.user.name || "Team Member";
    const result = await detectScopeChange(doc.rawText, newMessage);
    doc.scopeChecks.unshift({
      newMessage: newMessage.slice(0, 5000),
      ...result,
      checkedBy: actor,
      checkedAt: new Date(),
    });
    doc.activityLog.push({
      action: "Scope Check Run",
      actor,
      detail: `Impact: ${result.impactLevel} (+${result.added.length} added, -${result.removed.length} removed, ~${result.changed.length} changed)`,
    });

    await doc.save();
    return res.status(201).json({
      scopeChecks: doc.scopeChecks,
      activityLog: doc.activityLog,
    });
  } catch (err) {
    console.error("POST /api/briefs/:id/scope-check error:", err);
    return res.status(502).json({ error: "Could not run scope check right now." });
  }
});

// POST /api/briefs/:id/notes
router.post("/:id/notes", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid brief ID format." });
    }

    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ error: "Note text cannot be empty." });

    const actor = req.user.name || "Team Member";
    const filter = await getAccessFilter(req, id);
    const updated = await Brief.findOneAndUpdate(
      filter,
      {
        $push: {
          teamNotes: { author: actor, text: text.slice(0, 500), createdAt: new Date() },
          activityLog: { action: "Team Note Added", actor, detail: text.slice(0, 80) },
        },
      },
      { returnDocument: "after" }
    ).lean();

    if (!updated) return res.status(404).json({ error: "Brief not found." });
    return res.status(201).json({
      teamNotes: updated.teamNotes,
      activityLog: updated.activityLog || [],
    });
  } catch (err) {
    console.error("POST /api/briefs/:id/notes error:", err);
    return res.status(500).json({ error: "Could not add note right now." });
  }
});

// GET /api/briefs/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid brief ID format." });
    }

    const filter = await getAccessFilter(req, id);
    const found = await Brief.findOne(filter);
    if (!found) return res.status(404).json({ error: "Brief not found." });

    if (!found.clarifyToken) {
      found.clarifyToken = crypto.randomBytes(12).toString("hex");
      await found.save();
    }

    const obj = found.toObject();
    return res.json({ id: obj._id.toString(), ...obj });
  } catch (err) {
    console.error("GET /api/briefs/:id error:", err);
    return res.status(500).json({ error: "Could not retrieve brief right now." });
  }
});

// DELETE /api/briefs/:id
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid brief ID format." });
    }

    const deleted = await Brief.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!deleted) {
      return res.status(404).json({ error: "Only the brief creator can delete this brief." });
    }
    return res.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/briefs/:id error:", err);
    return res.status(500).json({ error: "Could not delete brief right now." });
  }
});

export default router;
