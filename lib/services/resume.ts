import type { ResumeSections } from "@/models/Resume";
import { generateJSON, isAIEnabled } from "../ai/client";
import { ATS_SYSTEM, atsPrompt, atsSuggestionsSchema, ENHANCE_SYSTEM, enhancePrompt, enhanceSchema, type EnhanceResult } from "../ai/prompts/resume";
import { uid } from "../utils/ids";
import { fetchGithubRepos } from "./external";

export function emptySections(p: Partial<ResumeSections["personal"]> = {}): ResumeSections {
  return {
    personal: { fullName: "", email: "", phone: "", location: "", linkedin: "", github: "", website: "", summary: "", ...p },
    education: [],
    experience: [],
    projects: [],
    skills: [],
    achievements: [],
    certifications: [],
  };
}

// ------------------------------------------------------------------ bullet enhancer

const WEAK_STARTS: [RegExp, string][] = [
  [/^(i\s+)?(was\s+)?responsible for\s+/i, "Owned "],
  [/^(i\s+)?worked on\s+/i, "Developed "],
  [/^(i\s+)?helped (to\s+)?/i, "Contributed to "],
  [/^(i\s+)?(made|did)\s+/i, "Built "],
  [/^(i\s+)?was involved in\s+/i, "Contributed to "],
  [/^(i\s+)?handled\s+/i, "Managed "],
  [/^(i\s+)?used\s+/i, "Leveraged "],
  [/^(i\s+)?tried to\s+/i, ""],
  [/^i\s+/i, ""],
];

const ACTION_VERBS = ["Built", "Developed", "Designed", "Implemented", "Led", "Optimized", "Automated", "Reduced", "Increased", "Created", "Launched", "Owned", "Engineered", "Integrated", "Deployed", "Refactored", "Analyzed", "Contributed", "Leveraged", "Managed", "Architected", "Streamlined", "Improved", "Migrated", "Trained", "Collaborated", "Mentored", "Won", "Published", "Delivered"];

const FILLERS = /\b(basically|actually|various|very|really|successfully|a lot of|etc\.?)\s*/gi;

function numbersIn(s: string): string[] {
  return s.match(/\d+(?:[.,]\d+)?/g) ?? [];
}

function ruleEnhance(bullet: string): EnhanceResult {
  let text = bullet.trim().replace(/^[-•*]\s*/, "").replace(/\s+/g, " ");
  for (const [re, rep] of WEAK_STARTS) {
    if (re.test(text)) {
      text = text.replace(re, rep);
      break;
    }
  }
  text = text.replace(FILLERS, "").replace(/\s+/g, " ").trim().replace(/[.;]+$/, "");
  if (text) text = text[0].toUpperCase() + text.slice(1);
  const firstWord = text.split(" ")[0]?.replace(/[^a-z]/gi, "");
  const startsWithVerb = ACTION_VERBS.some((v) => v.toLowerCase() === firstWord?.toLowerCase()) || /ed$/i.test(firstWord ?? "");
  if (!startsWithVerb && text) text = `Built ${text[0].toLowerCase()}${text.slice(1)}`;

  const hasMetric = numbersIn(text).length > 0;
  const questions: string[] = [];
  if (!hasMetric) {
    if (/(app|website|platform|tool|portal|bot|system)/i.test(text)) questions.push("How many users, visitors or requests did it handle?");
    if (/(optimi|improv|fast|reduc|speed|perform)/i.test(text)) questions.push("By roughly what % or how many ms/seconds did it improve?");
    if (/(automat|script|pipeline)/i.test(text)) questions.push("How much time per week did the automation save?");
    if (!questions.length) questions.push("Can you quantify the result (users, %, time saved, rank, accuracy)?");
  }
  return { improved: text, needsMetric: !hasMetric, questions: questions.slice(0, 3) };
}

/**
 * Improves a bullet with Claude when available. Any number in the output that
 * isn't in the original bullet or the student's facts is treated as fabricated,
 * and the rule-based rewrite is used instead.
 */
export async function enhanceBullet(bullet: string, context: string, facts: string): Promise<EnhanceResult & { source: "ai" | "rules" }> {
  if (isAIEnabled()) {
    const ai = await generateJSON(enhanceSchema, ENHANCE_SYSTEM, enhancePrompt({ bullet, context, facts }), 500);
    if (ai) {
      const allowed = new Set([...numbersIn(bullet), ...numbersIn(facts)]);
      const fabricated = numbersIn(ai.improved).some((n) => !allowed.has(n));
      if (!fabricated) return { ...ai, source: "ai" };
    }
  }
  const base = ruleEnhance(facts ? `${bullet} (${facts})` : bullet);
  return { ...base, source: "rules" };
}

// ------------------------------------------------------------------ ATS checker

const SKILL_TERMS = [
  "java", "python", "c++", "c#", "javascript", "typescript", "go", "golang", "rust", "kotlin", "swift", "sql", "nosql", "html", "css", "react", "next.js", "angular", "vue", "node.js", "express", "django", "flask", "spring", "spring boot", "fastapi", "mongodb", "mysql", "postgresql", "redis", "kafka", "rabbitmq", "graphql", "rest", "rest api", "microservices", "docker", "kubernetes", "aws", "azure", "gcp", "linux", "git", "ci/cd", "jenkins", "terraform", "tailwind", "redux", "jest", "selenium", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "machine learning", "deep learning", "nlp", "computer vision", "power bi", "tableau", "excel", "statistics", "data structures", "algorithms", "oop", "object oriented", "system design", "dbms", "operating systems", "computer networks", "agile", "scrum", "jira", "unit testing", "testing", "debugging", "problem solving", "communication", "teamwork", "leadership", "android", "ios", "flutter", "react native", "figma", "api", "cloud", "devops", "etl", "spark", "hadoop", "airflow", "llm", "generative ai", "security", "networking", "shell", "bash", "php", "laravel", ".net", "firebase",
];

const STOP = new Set("a an and are as at be been but by can for from has have in into is it its of on or our shall should that the their this to was we will with you your who what when where which while within without able about across after all also any based both candidate candidates company etc experience good including job knowledge looking must new other per preferred required requirements responsibilities role skills strong such team understanding using work working years year plus well like least ability".split(" "));

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function contains(text: string, term: string) {
  // Allow simple plurals ("REST APIs" matches "rest api").
  return new RegExp(`(^|[^a-z0-9+#.])${escapeRe(term)}(e?s)?($|[^a-z0-9+#])`, "i").test(text);
}

export function resumeToText(s: ResumeSections): string {
  const parts: string[] = [];
  const p = s.personal ?? emptySections().personal;
  parts.push(p.fullName, p.summary);
  for (const e of s.education ?? []) parts.push(e.institution, e.degree, e.field);
  for (const e of s.experience ?? []) parts.push(e.role, e.company, ...(e.bullets ?? []).map((b) => b.text));
  for (const pr of s.projects ?? []) parts.push(pr.name, pr.techStack, ...(pr.bullets ?? []).map((b) => b.text));
  for (const sk of s.skills ?? []) parts.push(sk.category, sk.items);
  for (const a of s.achievements ?? []) parts.push(a.text);
  for (const c of s.certifications ?? []) parts.push(c.name, c.issuer);
  return parts.filter(Boolean).join("\n");
}

export function extractKeywords(jd: string): string[] {
  const lower = jd.toLowerCase();
  const found = SKILL_TERMS.filter((t) => contains(lower, t));
  // Frequent meaningful words not in the dictionary (e.g. domain terms).
  const counts = new Map<string, number>();
  for (const w of lower.match(/[a-z][a-z+#.]{3,}/g) ?? []) {
    const word = w.replace(/\.+$/, "");
    if (STOP.has(word) || word.length < 4) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const frequent = [...counts.entries()]
    .filter(([w, c]) => c >= 2 && !found.some((f) => f.includes(w) || w.includes(f)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);
  // Collapse aliases.
  const set = new Set([...found, ...frequent]);
  if (set.has("golang")) set.delete("go");
  // Drop terms already covered by a longer phrase ("api" ⊂ "rest api", "spring" ⊂ "spring boot").
  for (const t of [...set]) {
    if ([...set].some((o) => o !== t && o.split(/\s+/).includes(t))) set.delete(t);
  }
  return [...set];
}

export interface AtsResult {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
}

export async function checkAts(sections: ResumeSections, jd: string): Promise<AtsResult> {
  const text = resumeToText(sections);
  const keywords = extractKeywords(jd);
  const matched = keywords.filter((k) => contains(text, k));
  const missing = keywords.filter((k) => !matched.includes(k));
  const keywordScore = keywords.length ? matched.length / keywords.length : 0.5;

  const suggestions: string[] = [];
  const p = sections.personal;
  let structure = 0;
  const checks: [boolean, string][] = [
    [Boolean(p?.email && p?.phone), "Contact: add both an email and a phone number at the top."],
    [Boolean(p?.summary && p.summary.length > 40), "Summary: add a 2–3 line summary that names your target role and top skills."],
    [(sections.skills ?? []).some((s) => s.items.trim()), "Skills: add a skills section grouped by category (Languages, Frameworks, Tools)."],
    [(sections.projects ?? []).length > 0, "Projects: add at least 2 projects with tech stack and impact-focused bullets."],
    [(sections.education ?? []).length > 0, "Education: add your degree, college, graduation year and CGPA."],
  ];
  for (const [okay, tip] of checks) {
    if (okay) structure++;
    else suggestions.push(tip);
  }
  const bullets = [...(sections.experience ?? []).flatMap((e) => e.bullets ?? []), ...(sections.projects ?? []).flatMap((pr) => pr.bullets ?? [])];
  const noMetric = bullets.filter((b) => b.text && !/\d/.test(b.text)).length;
  if (bullets.length && noMetric / bullets.length > 0.5) suggestions.push(`Impact: ${noMetric} of ${bullets.length} bullets have no numbers. Use the AI enhancer to add real metrics (users, %, time saved).`);
  const long = bullets.filter((b) => b.text.split(/\s+/).length > 35).length;
  if (long) suggestions.push(`Readability: ${long} bullet(s) are over 35 words. Keep each bullet to 1–2 lines.`);
  if (missing.length) suggestions.push(`Keywords: the JD mentions ${missing.slice(0, 6).join(", ")}. If you genuinely have these skills, add them to Skills or a relevant bullet.`);

  if (isAIEnabled() && jd.trim().length > 50) {
    const ai = await generateJSON(atsSuggestionsSchema, ATS_SYSTEM, atsPrompt({ jd, resume: text, missing }), 900);
    if (ai?.suggestions.length) suggestions.unshift(...ai.suggestions);
  }

  const score = Math.round(keywordScore * 75 + (structure / checks.length) * 25);
  return { score: Math.min(100, score), matchedKeywords: matched, missingKeywords: missing, suggestions: [...new Set(suggestions)].slice(0, 10) };
}

// ------------------------------------------------------------------ GitHub import

export async function githubProjects(username: string) {
  const repos = await fetchGithubRepos(username, true);
  if (!repos) return null;
  return repos
    .filter((r) => !r.fork)
    .sort((a, b) => b.stars - a.stars || +new Date(b.pushedAt) - +new Date(a.pushedAt))
    .slice(0, 12)
    .map((r) => ({
      id: uid(),
      name: r.name.replace(/[-_]/g, " "),
      techStack: [r.language, ...r.topics.slice(0, 4)].filter(Boolean).join(", "),
      link: r.url,
      bullets: r.description ? [{ id: uid(), text: r.description }] : [],
      stars: r.stars,
    }));
}
