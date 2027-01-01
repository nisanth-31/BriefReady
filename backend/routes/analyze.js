import { Router } from "express";
import { analyzeRequest } from "../services/llm.js";
import { verifyEvidence } from "../services/evidenceCheck.js";

const router = Router();
const MAX_INPUT_LENGTH = 10000;
const ALLOWED_TYPES = ["auto", "website", "ecommerce", "mobile_app", "web_app"];

router.post("/", async (req, res) => {
  try {
    const rawText = typeof req.body?.rawText === "string" ? req.body.rawText.trim() : "";
    const requestedType =
      typeof req.body?.projectType === "string" ? req.body.projectType : "auto";
    const projectType = ALLOWED_TYPES.includes(requestedType) ? requestedType : "auto";

    if (rawText.length < 10) {
      return res.status(400).json({
        error: "Please paste a client request of at least 10 characters.",
      });
    }

    if (rawText.length > MAX_INPUT_LENGTH) {
      return res.status(400).json({
        error: `Request is too long. Please keep it under ${MAX_INPUT_LENGTH} characters.`,
      });
    }

    const analysis = await analyzeRequest(rawText, projectType);
    const verified = verifyEvidence(rawText, analysis);

    return res.json({
      rawText,
      projectType,
      ...verified,
      analyzedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("POST /api/analyze error:", err);
    return res.status(502).json({
      error: "Could not analyze the request right now. Please try again.",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

export default router;
