import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { isDBConnected } from "../config/db.js";
import { signToken, requireAuth } from "../middleware/auth.js";

const router = Router();

export const JUDGE_EMAIL = "judge@briefready.demo";
export const JUDGE_PASSWORD = "BriefReady@2027";
export const JUDGE_TEAM_CODE = "JUDGE-TEAM";

function sanitizeTeamCode(code) {
  if (typeof code !== "string") return "";
  return code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    jobTitle: user.jobTitle || "Developer",
    teamCode: user.teamCode || "",
    createdAt: user.createdAt,
  };
}

export async function seedJudgeAccount() {
  if (!isDBConnected()) return;
  try {
    const existing = await User.findOne({ email: JUDGE_EMAIL });
    if (!existing) {
      const passwordHash = await bcrypt.hash(JUDGE_PASSWORD, 10);
      await User.create({
        name: "Hackathon Judge",
        email: JUDGE_EMAIL,
        passwordHash,
        role: "judge",
        jobTitle: "Hackathon Judge",
        teamCode: JUDGE_TEAM_CODE,
      });
      console.log(`Seeded sample judge account: ${JUDGE_EMAIL} (team: ${JUDGE_TEAM_CODE})`);
    } else if (!existing.teamCode) {
      existing.teamCode = JUDGE_TEAM_CODE;
      await existing.save();
    }
  } catch (err) {
    console.error("Failed to seed judge account:", err.message);
  }
}

function ensureDB(req, res, next) {
  if (!isDBConnected()) {
    return res.status(503).json({
      error: "Database is not connected. Please configure MONGODB_URI.",
    });
  }
  next();
}

// POST /api/auth/register
router.post("/register", ensureDB, async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const teamCode = sanitizeTeamCode(req.body?.teamCode);

    if (name.length < 2) {
      return res.status(400).json({ error: "Please enter your full name." });
    }
    if (!email.includes("@")) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "user",
      teamCode,
    });
    const token = signToken(user);

    return res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return res.status(500).json({ error: "Could not register account." });
  }
});

// POST /api/auth/login
router.post("/login", ensureDB, async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return res.status(500).json({ error: "Could not log in right now." });
  }
});

// GET /api/auth/me
router.get("/me", ensureDB, requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    return res.json({ user: serializeUser(user) });
  } catch {
    return res.status(500).json({ error: "Could not fetch profile." });
  }
});

// PUT /api/auth/team
router.put("/team", ensureDB, requireAuth, async (req, res) => {
  try {
    const teamCode = sanitizeTeamCode(req.body?.teamCode);
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { teamCode } },
      { returnDocument: "after" }
    );
    if (!user) return res.status(404).json({ error: "User not found." });
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error("PUT /api/auth/team error:", err);
    return res.status(500).json({ error: "Could not update team code." });
  }
});

// PUT /api/auth/profile — update name, jobTitle, and teamCode
router.put("/profile", ensureDB, requireAuth, async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
    const jobTitle =
      typeof req.body?.jobTitle === "string" ? req.body.jobTitle.trim().slice(0, 60) : "";
    const teamCode = sanitizeTeamCode(req.body?.teamCode);

    if (name.length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters." });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name, jobTitle: jobTitle || "Developer", teamCode } },
      { returnDocument: "after" }
    );
    if (!user) return res.status(404).json({ error: "User not found." });

    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error("PUT /api/auth/profile error:", err);
    return res.status(500).json({ error: "Could not update profile." });
  }
});

export default router;
