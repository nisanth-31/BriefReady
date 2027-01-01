import { z } from "zod";

export const AnalysisSchema = z.object({
  confirmed: z.array(
    z.object({
      category: z.string().min(1),
      item: z.string().min(1),
      evidence: z.string().min(1),
    })
  ),
  unclear: z.array(
    z.object({
      item: z.string().min(1),
      evidence: z.string().min(1),
      reason: z.string().min(1),
    })
  ),
  missing: z.array(
    z.object({
      field: z.string().min(1),
      value: z.string().default("To be confirmed"),
    })
  ),
  questions: z.array(
    z.object({
      priority: z.enum(["P1 HIGH", "P2 MED", "P3 SCOPE"]),
      text: z.string().min(1),
      gap: z.string().min(1),
    })
  ),
  checklist: z.array(
    z.object({
      label: z.string().min(1),
      status: z.enum(["confirmed", "unclear", "tbd"]),
    })
  ),
  brief: z.object({
    summary: z.string().min(1),
    fields: z.array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
      })
    ),
  }),
});
