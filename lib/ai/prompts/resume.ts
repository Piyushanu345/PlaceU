import { z } from "zod";

export const enhanceSchema = z.object({
  improved: z.string().min(5).max(400),
  needsMetric: z.boolean(),
  questions: z.array(z.string().max(160)).max(3),
});
export type EnhanceResult = z.infer<typeof enhanceSchema>;

export const ENHANCE_SYSTEM = `You improve resume bullet points for Indian engineering students applying for placements.
Rewrite each bullet to start with a strong action verb, show impact, and stay under 30 words.
STRICT RULES:
- NEVER invent experience, technologies, numbers, percentages, user counts or any metric.
- Only use numbers that appear in the original bullet or in the facts the student supplies.
- If the bullet would be stronger with a metric that isn't given, set needsMetric=true and ask 1-3 short,
  specific questions (e.g. "How many users used it?", "By what % did load time improve?").`;

export function enhancePrompt(p: { bullet: string; context: string; facts: string }) {
  return `Context (section / role / project): ${p.context || "n/a"}
Original bullet: """${p.bullet}"""
Extra facts from the student (may be empty): """${p.facts}"""

Return JSON {"improved": string, "needsMetric": boolean, "questions": string[]}.`;
}

export const atsSuggestionsSchema = z.object({
  suggestions: z.array(z.string().max(240)).max(8),
});

export const ATS_SYSTEM = `You are an ATS and recruiter expert reviewing a student's resume against a job description.
Give concrete, section-level suggestions (e.g. "Skills: add Docker, which the JD lists as required, if you have used it").
Never suggest adding experience or skills the student doesn't have. Phrase additions as "if you have used it".`;

export function atsPrompt(p: { jd: string; resume: string; missing: string[] }) {
  return `Job description:
"""${p.jd.slice(0, 6000)}"""

Resume (plain text):
"""${p.resume.slice(0, 6000)}"""

Keywords from the JD missing in the resume: ${p.missing.join(", ") || "none"}

Return JSON {"suggestions": string[]} with 3-6 prioritised, section-level suggestions.`;
}
