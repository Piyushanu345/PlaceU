import type { InterviewFeedback, MockInterviewShape, TranscriptEntry } from "@/models/MockInterview";
import { generateJSON, generateText, isAIEnabled } from "../ai/client";
import { FEEDBACK_SYSTEM, feedbackPrompt, feedbackSchema, interviewerSystem } from "../ai/prompts/interview";

interface BankQ {
  q: string;
  keywords: string[];
}

const HR_BANK: BankQ[] = [
  { q: "Tell me about yourself.", keywords: ["student", "project", "skills", "interested", "goal", "experience", "internship"] },
  { q: "Why do you want to join our company?", keywords: ["culture", "growth", "learn", "product", "values", "impact", "role"] },
  { q: "Describe a time you worked in a team and faced a conflict. How did you handle it?", keywords: ["team", "conflict", "discuss", "resolved", "result", "listened", "agreed"] },
  { q: "What is your biggest weakness, and what are you doing about it?", keywords: ["weakness", "improve", "working", "practice", "learned", "feedback"] },
  { q: "Tell me about a project you're proud of. What was your role?", keywords: ["project", "built", "role", "challenge", "result", "users", "learned"] },
  { q: "Describe a failure or setback and what you learned from it.", keywords: ["failed", "mistake", "learned", "changed", "next time", "result"] },
  { q: "Where do you see yourself in five years?", keywords: ["grow", "learn", "lead", "skills", "contribute", "role"] },
  { q: "Are you willing to relocate or work in shifts? Why?", keywords: ["yes", "flexible", "open", "willing", "adapt"] },
];

const TECH_BANK: Record<string, BankQ[]> = {
  general: [
    { q: "Explain the difference between a process and a thread.", keywords: ["memory", "address space", "share", "lightweight", "context switch"] },
    { q: "What happens when you type a URL into the browser and press Enter?", keywords: ["dns", "tcp", "http", "server", "render", "ip", "handshake"] },
    { q: "Explain the four pillars of OOP with an example.", keywords: ["encapsulation", "inheritance", "polymorphism", "abstraction", "class", "object"] },
    { q: "What is database normalization and why is it useful?", keywords: ["redundancy", "1nf", "2nf", "3nf", "anomal", "dependency"] },
    { q: "How would you find a duplicate number in an array? Discuss time and space complexity.", keywords: ["hash", "set", "sort", "o(n)", "space", "floyd"] },
    { q: "Explain how a hash map works internally.", keywords: ["hash", "bucket", "collision", "chaining", "load factor", "o(1)"] },
  ],
  dsa: [
    { q: "How would you detect a cycle in a linked list?", keywords: ["fast", "slow", "pointer", "floyd", "o(1)", "meet"] },
    { q: "Explain BFS vs DFS and when you would use each.", keywords: ["queue", "stack", "level", "shortest", "recursion", "depth"] },
    { q: "Find the maximum sum subarray. Walk me through your approach.", keywords: ["kadane", "running", "max", "o(n)", "negative"] },
    { q: "How do you check if a binary tree is a valid BST?", keywords: ["range", "min", "max", "inorder", "sorted", "recursion"] },
    { q: "Explain dynamic programming using the coin change problem.", keywords: ["subproblem", "memo", "table", "min", "overlapping", "dp"] },
    { q: "How would you find the k-th largest element in an array?", keywords: ["heap", "quickselect", "sort", "log", "priority queue"] },
  ],
  frontend: [
    { q: "Explain the JavaScript event loop.", keywords: ["call stack", "queue", "microtask", "macrotask", "async", "promise"] },
    { q: "What is a closure? Give a practical use case.", keywords: ["scope", "function", "variable", "private", "inner", "outer"] },
    { q: "How does React decide when to re-render a component?", keywords: ["state", "props", "virtual dom", "reconciliation", "memo", "key"] },
    { q: "How would you improve the loading performance of a web page?", keywords: ["lazy", "cache", "bundle", "image", "cdn", "minify", "split"] },
    { q: "Explain the CSS box model.", keywords: ["margin", "border", "padding", "content", "box-sizing"] },
  ],
  backend: [
    { q: "Design a REST API for a to-do app. What endpoints and status codes would you use?", keywords: ["get", "post", "put", "delete", "201", "404", "resource"] },
    { q: "How would you store user passwords securely?", keywords: ["hash", "salt", "bcrypt", "argon", "never plain"] },
    { q: "Explain the difference between SQL and NoSQL databases.", keywords: ["schema", "relational", "document", "scale", "join", "acid"] },
    { q: "What is caching and where would you add it in a web app?", keywords: ["redis", "ttl", "invalidate", "memory", "cdn", "latency"] },
    { q: "How do you handle authentication in a stateless API?", keywords: ["jwt", "token", "header", "expiry", "refresh", "signature"] },
  ],
  data: [
    { q: "Explain the bias–variance trade-off.", keywords: ["bias", "variance", "overfit", "underfit", "complexity"] },
    { q: "How would you handle missing values in a dataset?", keywords: ["drop", "impute", "mean", "median", "model", "indicator"] },
    { q: "Write a SQL query (in words) to find the second-highest salary.", keywords: ["distinct", "order by", "limit", "offset", "dense_rank", "max"] },
    { q: "Which metrics would you use for an imbalanced classification problem?", keywords: ["precision", "recall", "f1", "auc", "confusion"] },
    { q: "Explain how a decision tree decides where to split.", keywords: ["gini", "entropy", "information gain", "feature", "threshold"] },
  ],
  devops: [
    { q: "What's the difference between a container and a virtual machine?", keywords: ["kernel", "hypervisor", "lightweight", "image", "isolation"] },
    { q: "Explain a CI/CD pipeline you would set up for a web app.", keywords: ["build", "test", "deploy", "pipeline", "actions", "stage"] },
    { q: "How would you debug a server with high CPU usage?", keywords: ["top", "htop", "process", "logs", "profile", "ps"] },
    { q: "What is a Kubernetes pod and why do we need deployments?", keywords: ["pod", "replica", "container", "rollout", "scale"] },
  ],
};

export const TECH_TOPICS = [
  { key: "general", label: "Core CS (mixed)" },
  { key: "dsa", label: "Data Structures & Algorithms" },
  { key: "frontend", label: "Frontend / JavaScript" },
  { key: "backend", label: "Backend & APIs" },
  { key: "data", label: "Data Science / ML" },
  { key: "devops", label: "DevOps & Cloud" },
];

function bankFor(type: string, topic: string): BankQ[] {
  return type === "ai_hr" ? HR_BANK : (TECH_BANK[topic] ?? TECH_BANK.general);
}

const OPENERS = ["Thanks for that.", "Got it.", "Okay, interesting.", "Thanks.", "Alright."];

/** Returns the interviewer's next message (a single question). */
export async function nextInterviewerMessage(iv: Pick<MockInterviewShape, "type" | "topic" | "company" | "transcript" | "questionCount" | "maxQuestions">): Promise<string> {
  if (isAIEnabled()) {
    try {
      const messages = iv.transcript.map((t) => ({ role: t.speaker === "interviewer" ? ("assistant" as const) : ("user" as const), content: t.text }));
      if (!messages.length || messages[0].role === "assistant") messages.unshift({ role: "user", content: "Hi, I'm ready to start the interview." });
      if (messages[messages.length - 1].role === "assistant") messages.push({ role: "user", content: "(continue)" });
      const text = await generateText(
        interviewerSystem({ type: iv.type === "ai_hr" ? "ai_hr" : "ai_technical", topic: iv.topic, company: iv.company, maxQuestions: iv.maxQuestions }),
        messages,
        300,
      );
      if (text) return text;
    } catch (e) {
      console.warn("[interview] AI question failed, using bank", e);
    }
  }
  const bank = bankFor(iv.type, iv.topic);
  const q = bank[iv.questionCount % bank.length].q;
  if (iv.questionCount === 0) return iv.type === "ai_hr" ? `Hi! Thanks for joining. Let's begin. ${q}` : `Hi! Let's get started with the technical round. ${q}`;
  return `${OPENERS[iv.questionCount % OPENERS.length]} ${q}`;
}

const FILLER_RE = /\b(um+|uh+|erm|like|basically|actually|literally|you know|kind of|sort of|i mean|so yeah)\b/gi;

export function countFillers(text: string): number {
  return (text.match(FILLER_RE) ?? []).length;
}

function pairs(transcript: TranscriptEntry[]) {
  const out: { question: string; answer: string }[] = [];
  for (let i = 0; i < transcript.length; i++) {
    if (transcript[i].speaker === "interviewer") {
      const ans = transcript[i + 1]?.speaker === "candidate" ? transcript[i + 1].text : "";
      out.push({ question: transcript[i].text, answer: ans });
    }
  }
  return out.filter((p) => p.answer);
}

function heuristicFeedback(iv: Pick<MockInterviewShape, "type" | "topic" | "transcript">): InterviewFeedback {
  const qa = pairs(iv.transcript);
  const fillerWordCount = qa.reduce((s, p) => s + countFillers(p.answer), 0);
  if (!qa.length) {
    return { overallScore: 0, strengths: [], improvements: ["Answer at least one question to get feedback."], fillerWordCount: 0, betterAnswers: [], summary: "No answers were recorded." };
  }
  const bank = bankFor(iv.type, iv.topic);
  let total = 0;
  const shortAnswers: string[] = [];
  const betterAnswers: InterviewFeedback["betterAnswers"] = [];
  let starHits = 0;
  let keywordHits = 0;
  for (const p of qa) {
    const words = p.answer.split(/\s+/).filter(Boolean).length;
    const lengthScore = Math.min(1, words / 80);
    const match = bank.find((b) => p.question.includes(b.q));
    const kw = match ? match.keywords.filter((k) => p.answer.toLowerCase().includes(k)).length / Math.max(1, Math.min(4, match.keywords.length)) : 0.5;
    const star = /\b(situation|when i|task|i (led|built|decided|took|organised|organized)|result|as a result|outcome|learned)\b/i.test(p.answer);
    if (star) starHits++;
    if (kw >= 0.5) keywordHits++;
    const fillers = countFillers(p.answer);
    const fillerPenalty = Math.min(0.3, fillers / Math.max(20, words));
    const s = (lengthScore * 0.4 + Math.min(1, kw) * 0.4 + (iv.type === "ai_hr" ? (star ? 0.2 : 0.05) : 0.2) - fillerPenalty) * 100;
    total += Math.max(0, s);
    if (words < 30) shortAnswers.push(p.question);
    if (match && kw < 0.5) {
      const missing = match.keywords.filter((k) => !p.answer.toLowerCase().includes(k)).slice(0, 4);
      betterAnswers.push({
        question: match.q,
        suggestion:
          iv.type === "ai_hr"
            ? `Structure it with STAR: Situation (where), Task (your responsibility), Action (what *you* did), Result ([your metric] or outcome). Consider touching on: ${missing.join(", ")}.`
            : `A strong answer would cover: ${missing.join(", ")}. Start with a one-line definition, then an example, then the trade-offs or complexity.`,
      });
    }
  }
  const overallScore = Math.round(total / qa.length);
  const strengths: string[] = [];
  const improvements: string[] = [];
  if (qa.length - shortAnswers.length >= qa.length / 2) strengths.push("You gave reasonably detailed answers to most questions.");
  if (keywordHits >= qa.length / 2) strengths.push("You covered the key concepts interviewers listen for.");
  if (iv.type === "ai_hr" && starHits >= qa.length / 2) strengths.push("Good use of concrete situations and outcomes.");
  if (fillerWordCount <= qa.length) strengths.push("Clear delivery with few filler words.");
  if (shortAnswers.length) improvements.push(`${shortAnswers.length} answer(s) were very short. Aim for 45–90 seconds per answer.`);
  if (fillerWordCount > qa.length) improvements.push(`You used ${fillerWordCount} filler words (like "basically", "um", "like"). Pause briefly instead.`);
  if (iv.type === "ai_hr" && starHits < qa.length / 2) improvements.push("Use the STAR method (Situation, Task, Action, Result) for behavioural questions.");
  if (keywordHits < qa.length / 2) improvements.push("Name the core concepts explicitly and finish with trade-offs or complexity.");
  if (!strengths.length) strengths.push("You completed the interview. Showing up and practising is the hardest part!");
  return {
    overallScore,
    strengths,
    improvements,
    fillerWordCount,
    betterAnswers: betterAnswers.slice(0, 5),
    summary:
      overallScore >= 70
        ? "Strong performance. You'd likely clear this round. Polish the points below to stand out."
        : overallScore >= 50
          ? "Decent attempt. With more structure and depth you can clear this round."
          : "Keep practising. Focus on longer, structured answers that name the key concepts.",
  };
}

export async function generateFeedback(iv: Pick<MockInterviewShape, "type" | "topic" | "transcript">): Promise<InterviewFeedback> {
  const base = heuristicFeedback(iv);
  if (!isAIEnabled() || !pairs(iv.transcript).length) return base;
  const transcript = iv.transcript.map((t) => `${t.speaker === "interviewer" ? "Interviewer" : "Candidate"}: ${t.text}`).join("\n");
  const ai = await generateJSON(feedbackSchema, FEEDBACK_SYSTEM, feedbackPrompt(transcript, iv.type, iv.topic), 2500);
  if (!ai) return base;
  return { ...ai, overallScore: Math.round(ai.overallScore), fillerWordCount: base.fillerWordCount };
}
