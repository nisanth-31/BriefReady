import mongoose from "mongoose";

const BriefSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdByName: { type: String, default: "Team Member", trim: true },
    teamCode: { type: String, default: "", uppercase: true, trim: true, maxlength: 24, index: true },
    clarifyToken: { type: String, unique: true, sparse: true, index: true },
    rawText: { type: String, required: true, trim: true, maxlength: 10000 },
    projectType: { type: String, default: "auto" },
    status: { type: String, enum: ["draft", "awaiting_client", "ready_for_dev"], default: "draft" },
    assignee: { type: String, default: "", trim: true, maxlength: 80 },
    teamNotes: [
      {
        author: { type: String, required: true },
        text: { type: String, required: true, maxlength: 500 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    confirmed: [{ category: String, item: String, evidence: String, verified: Boolean }],
    unclear: [{ item: String, evidence: String, reason: String, verified: Boolean }],
    missing: [{ field: String, value: { type: String, default: "To be confirmed" } }],
    questions: [
      {
        priority: String,
        text: String,
        gap: String,
        answer: { type: String, default: "" },
        answeredBy: { type: String, default: "" },
        answeredAt: { type: Date, default: null },
      },
    ],
    scopeChecks: [
      {
        newMessage: { type: String, required: true },
        impactLevel: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "LOW" },
        summary: { type: String, default: "" },
        added: [{ item: String, quote: String }],
        removed: [{ item: String, quote: String }],
        changed: [{ item: String, before: String, after: String }],
        checkedBy: { type: String, default: "Team Member" },
        checkedAt: { type: Date, default: Date.now },
      },
    ],
    activityLog: [
      {
        action: { type: String, required: true },
        actor: { type: String, required: true },
        detail: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    checklist: [
      {
        label: String,
        status: { type: String, enum: ["confirmed", "unclear", "tbd"] },
        checked: { type: Boolean, default: false },
      },
    ],
    brief: {
      summary: { type: String, required: true },
      fields: [{ label: String, value: String }],
    },
    verificationSummary: {
      totalChecked: Number,
      verifiedCount: Number,
      flaggedCount: Number,
    },
  },
  { timestamps: true }
);

export const Brief = mongoose.model("Brief", BriefSchema);
