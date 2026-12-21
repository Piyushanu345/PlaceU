import { z } from "zod";

export const roadmapPlanSchema = z.object({
  summary: z.string().min(10).max(800),
  strengths: z.array(z.string().max(120)).max(8),
  weaknesses: z.array(z.string().max(120)).max(8),
  modules: z
    .array(
      z.object({
        topic: z.string(),
        days: z.number().int().min(1).max(10),
        kind: z.enum(["topic", "project", "advanced"]),
        focus: z.string().max(160).optional(),
      }),
    )
    .min(1)
    .max(80),
  weekThemes: z.array(z.object({ theme: z.string().max(80), goals: z.array(z.string().max(140)).max(5) })).max(30),
});
export type RoadmapPlan = z.infer<typeof roadmapPlanSchema>;

export const ROADMAP_SYSTEM = `You are PlaceU's placement coach for Indian engineering students.
You design practical, week-by-week placement preparation plans. Practical over theoretical:
every module must end in something the student does (problems, quiz, mini project or mock).
You only choose topics and durations; you never write URLs or invent resources.`;

export function roadmapPrompt(input: {
  role: string;
  companyType: string;
  companies: string[];
  hoursPerDay: number;
  studyDays: number;
  weeks: number;
  allowedTopics: { key: string; label: string; hasProject: boolean }[];
  categoryScores: Record<string, number>;
  topicScores: Record<string, number>;
  leetcodeSolved: number | null;
  githubRepos: number | null;
}) {
  return `Create a placement prep plan.

Student:
- Target role: ${input.role}
- Target company type: ${input.companyType}; companies: ${input.companies.join(", ") || "not specified"}
- Hours per day: ${input.hoursPerDay}
- Study days available: ${input.studyDays} (over ${input.weeks} weeks; one revision/mock day per week is added automatically, don't plan it)
- Diagnostic category scores (%): ${JSON.stringify(input.categoryScores)}
- Diagnostic topic scores (%): ${JSON.stringify(input.topicScores)}
- LeetCode problems solved: ${input.leetcodeSolved ?? "unknown"}
- Public GitHub repos: ${input.githubRepos ?? "unknown"}

Allowed topic keys (use ONLY these exact keys):
${input.allowedTopics.map((t) => `- ${t.key}: ${t.label}${t.hasProject ? " (has a mini project)" : ""}`).join("\n")}

Rules:
- "modules" is the ordered list of study modules. The sum of "days" must be close to ${input.studyDays} (never more).
- kind "topic" = learn + practice + checkpoint; kind "project" = build that topic's mini project (only for topics marked as having one); kind "advanced" = harder practice on a topic already covered.
- Put weak fundamentals first. Give weak topics more days and strong topics fewer.
- ${input.companyType === "service" ? "Service companies weigh aptitude and core CS heavily; include aptitude early." : input.companyType === "product" ? "Product companies weigh DSA heavily; give DSA the most days and include advanced DSA modules." : "Balance DSA, aptitude and core CS."}
- "weekThemes" has one entry per week (${input.weeks}), each with a short motivating theme and 2-4 concrete goals.
- strengths/weaknesses: short phrases grounded in the data above. summary: 2-3 sentences addressed to the student.

Return JSON: {"summary": string, "strengths": string[], "weaknesses": string[], "modules": [{"topic": string, "days": number, "kind": "topic"|"project"|"advanced", "focus": string}], "weekThemes": [{"theme": string, "goals": string[]}]}`;
}
