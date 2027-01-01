import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const ScopeCheckSchema = z.object({
  impactLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
  summary: z.string().min(1),
  added: z.array(z.object({ item: z.string(), quote: z.string() })),
  removed: z.array(z.object({ item: z.string(), quote: z.string() })),
  changed: z.array(
    z.object({ item: z.string(), before: z.string(), after: z.string() })
  ),
});

const SCOPE_PROMPT = `
You are BriefReady's Scope Change Detector.
Compare the ORIGINAL client request against the NEW follow-up client message.
Identify ONLY concrete scope differences:
- "added": New features, deliverables, pages, integrations, or requirements NOT in the original message.
- "removed": Requirements present in the original message that are cancelled or dropped in the new message.
- "changed": Existing requirements modified (e.g., tighter deadline, different platform, expanded scope).
- "impactLevel": "HIGH" if timeline/payments/major features change; "MEDIUM" if minor features or design changes; "LOW" if trivial clarification.
- "summary": 1 concise sentence summarizing the scope change.
Never invent changes that are not stated. Return ONLY valid JSON:
{
  "impactLevel": "LOW" | "MEDIUM" | "HIGH",
  "summary": "...",
  "added": [{ "item": "...", "quote": "..." }],
  "removed": [{ "item": "...", "quote": "..." }],
  "changed": [{ "item": "...", "before": "...", "after": "..." }]
}
`.trim();

export async function detectScopeChange(originalText, newMessage) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const response = await ai.models.generateContent({
    model,
    contents: `ORIGINAL REQUEST:\n"""\n${originalText}\n"""\n\nNEW FOLLOW-UP MESSAGE:\n"""\n${newMessage}\n"""`,
    config: {
      systemInstruction: SCOPE_PROMPT,
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  const rawJson = response.text?.trim();
  if (!rawJson) throw new Error("Empty scope check response from LLM");
  return ScopeCheckSchema.parse(JSON.parse(rawJson));
}
