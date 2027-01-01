import { GoogleGenAI } from "@google/genai";
import { AnalysisSchema } from "./schema.js";

const PROJECT_TYPE_LABELS = {
  auto: null,
  website: "Marketing / Business Website",
  ecommerce: "E-commerce Online Store",
  mobile_app: "Mobile App (iOS / Android)",
  web_app: "Custom Web Application / SaaS",
};

const SYSTEM_PROMPT = `
You are BriefReady, an evidence-first software requirements analyst.
Your job is to convert a raw, messy client message (in English, Tamil, Hindi, or mixed Tanglish/Hinglish) into a structured JSON project brief WITHOUT guessing or filling in blanks.

CORE RULES:
1. NEVER invent features, pages, budgets, deadlines, tech stacks, or payment methods that are not explicitly stated.
2. MULTILINGUAL RULE: Always write "item", "reason", "field", "text", "gap", "label", and "summary" in clear, professional ENGLISH. However, keep EVERY "evidence" string as an EXACT verbatim substring copied directly from the original client message (do NOT translate "evidence") so backend quote verification matches character-for-character.
3. Classify every requirement strictly into:
   - "confirmed": Explicitly stated deliverables, features, dates, or constraints. Must include an EXACT verbatim quote from the client message in "evidence".
   - "unclear": Vague or subjective words (e.g., "modern", "simple", "ASAP", "clean", or equivalent vague words in Tamil/Hindi). Must include the EXACT verbatim quote in "evidence" and explain why it is ambiguous in "reason".
   - "missing": Critical project decisions completely omitted (e.g., payment method, deadline, content owner, page count, admin dashboard, definition of done). Set "value" to "To be confirmed".
4. "questions": Generate 3 to 6 short, polite, ranked clarification questions in English directly tied to the unclear/missing gaps. Priority must be exactly "P1 HIGH", "P2 MED", or "P3 SCOPE".
5. "checklist": Separate agreed deliverables ("confirmed"), ambiguous items ("unclear"), and open decisions ("tbd").
6. "brief": Write a concise English summary using ONLY confirmed details, and list key project fields (marking any unstated detail as "To be confirmed").
7. Return ONLY valid JSON matching this exact structure:
{
  "confirmed": [{ "category": "deliverable", "item": "...", "evidence": "exact substring from input" }],
  "unclear": [{ "item": "...", "evidence": "exact substring from input", "reason": "..." }],
  "missing": [{ "field": "...", "value": "To be confirmed" }],
  "questions": [{ "priority": "P1 HIGH", "text": "...", "gap": "..." }],
  "checklist": [{ "label": "...", "status": "confirmed" }],
  "brief": {
    "summary": "...",
    "fields": [{ "label": "...", "value": "..." }]
  }
}
`.trim();

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

export async function analyzeRequest(rawText, projectType = "auto") {
  const ai = getClient();
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const typeLabel = PROJECT_TYPE_LABELS[projectType];
  const typeHint = typeLabel
    ? `\nProject type selected by user: ${typeLabel}. Focus missing-requirement detection on critical decisions for this project type.\n`
    : "";

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: `Analyze this client request:${typeHint}\n"""\n${rawText}\n"""`,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const rawJson = response.text?.trim();
      if (!rawJson) throw new Error("Empty response from LLM");

      const parsed = JSON.parse(rawJson);
      return AnalysisSchema.parse(parsed);
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(`Analysis failed after 2 attempts: ${lastError?.message}`);
}
