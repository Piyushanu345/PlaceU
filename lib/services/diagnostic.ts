import { Types } from "mongoose";
import { Quiz, type QuizShape } from "@/models/Quiz";
import type { TargetRole } from "@/models/constants";
import { ROLE_DIAGNOSTIC_TOPIC } from "../topics";
import { ensureSeeded } from "./seed";

type Category = "dsa" | "core" | "aptitude" | "role";
type Difficulty = "easy" | "medium" | "hard";

/** 15 questions: 6 DSA, 4 core CS, 2 aptitude, 3 role-specific, interleaved. */
const SCHEDULE: Category[] = ["dsa", "core", "aptitude", "dsa", "role", "core", "dsa", "aptitude", "role", "dsa", "core", "dsa", "role", "core", "dsa"];
export const DIAGNOSTIC_LENGTH = SCHEDULE.length;

const CATEGORY_TOPICS: Record<Exclude<Category, "role">, string[]> = {
  dsa: ["arrays", "strings", "linked-lists", "stacks-queues", "trees", "graphs", "dp"],
  core: ["oop", "dbms", "os", "cn"],
  aptitude: ["aptitude"],
};

const WEIGHT: Record<Difficulty, number> = { easy: 1, medium: 1.5, hard: 2 };
const LADDER: Difficulty[] = ["easy", "medium", "hard"];

export interface DiagnosticAnswer {
  questionId: string;
  answerIndex: number;
}

export interface PublicQuestion {
  id: string;
  prompt: string;
  options: string[];
  topic: string;
  category: Category;
  difficulty: Difficulty;
  index: number;
  total: number;
}

interface FlatQuestion {
  id: string;
  topic: string;
  category: Category;
  prompt: string;
  options: string[];
  correctIndex: number;
  difficulty: Difficulty;
}

async function loadBank(role: TargetRole): Promise<{ bank: Map<string, FlatQuestion>; topicsFor: Record<Category, string[]> }> {
  await ensureSeeded();
  const roleTopic = ROLE_DIAGNOSTIC_TOPIC[role];
  const topicsFor: Record<Category, string[]> = { ...CATEGORY_TOPICS, role: [roleTopic] };
  const allTopics = Object.values(topicsFor).flat();
  const quizzes = await Quiz.find({ topic: { $in: allTopics } }).lean<QuizShape[]>();
  const bank = new Map<string, FlatQuestion>();
  for (const qz of quizzes) {
    const category: Category = topicsFor.role.includes(qz.topic) ? "role" : (qz.category as Category);
    for (const qq of qz.questions) {
      bank.set(qq._id.toString(), {
        id: qq._id.toString(),
        topic: qz.topic,
        category,
        prompt: qq.prompt,
        options: qq.options,
        correctIndex: qq.correctIndex,
        difficulty: qq.difficulty,
      });
    }
  }
  return { bank, topicsFor };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Stateless adaptive step: given the answers so far, returns the next question
 * (difficulty moves up after a correct answer, down after a wrong one, per category)
 * or null when the test is complete.
 */
export async function nextDiagnosticQuestion(role: TargetRole, answers: DiagnosticAnswer[]): Promise<PublicQuestion | null> {
  if (answers.length >= SCHEDULE.length) return null;
  const { bank, topicsFor } = await loadBank(role);
  const category = SCHEDULE[answers.length];

  let level = 1;
  const usedIds = new Set<string>();
  const usedTopics: string[] = [];
  for (const a of answers) {
    const qq = bank.get(a.questionId);
    usedIds.add(a.questionId);
    if (!qq || qq.category !== category) continue;
    usedTopics.push(qq.topic);
    level = Math.max(0, Math.min(2, level + (a.answerIndex === qq.correctIndex ? 1 : -1)));
  }

  const topics = topicsFor[category];
  const freshTopics = topics.filter((t) => !usedTopics.includes(t));
  const topicOrder = shuffle(freshTopics.length ? freshTopics : topics);
  const target = LADDER[level];
  const candidates = [...bank.values()].filter((qq) => qq.category === category && !usedIds.has(qq.id));
  if (!candidates.length) return null;

  const byPreference = [target, LADDER[Math.max(0, level - 1)], LADDER[Math.min(2, level + 1)], ...LADDER];
  let pick: FlatQuestion | undefined;
  outer: for (const diff of byPreference) {
    for (const topic of topicOrder) {
      const options = candidates.filter((c) => c.topic === topic && c.difficulty === diff);
      if (options.length) {
        pick = options[Math.floor(Math.random() * options.length)];
        break outer;
      }
    }
  }
  pick ??= candidates[0];

  return {
    id: pick.id,
    prompt: pick.prompt,
    options: pick.options,
    topic: pick.topic,
    category: pick.category,
    difficulty: pick.difficulty,
    index: answers.length,
    total: SCHEDULE.length,
  };
}

export interface DiagnosticResult {
  categoryScores: Record<Category, number>;
  topicScores: Record<string, number>;
  correct: number;
  total: number;
}

export async function gradeDiagnostic(role: TargetRole, answers: DiagnosticAnswer[]): Promise<DiagnosticResult> {
  const { bank } = await loadBank(role);
  const cat: Record<string, { got: number; max: number }> = {};
  const top: Record<string, { got: number; max: number }> = {};
  let correct = 0;
  let total = 0;
  const seen = new Set<string>();
  for (const a of answers) {
    if (seen.has(a.questionId) || !Types.ObjectId.isValid(a.questionId)) continue;
    seen.add(a.questionId);
    const qq = bank.get(a.questionId);
    if (!qq) continue;
    total++;
    const w = WEIGHT[qq.difficulty];
    const ok = a.answerIndex === qq.correctIndex;
    if (ok) correct++;
    cat[qq.category] ??= { got: 0, max: 0 };
    top[qq.topic] ??= { got: 0, max: 0 };
    cat[qq.category].max += w;
    top[qq.topic].max += w;
    if (ok) {
      cat[qq.category].got += w;
      top[qq.topic].got += w;
    }
  }
  const pct = (x?: { got: number; max: number }) => (x && x.max ? Math.round((x.got / x.max) * 100) : 0);
  return {
    categoryScores: { dsa: pct(cat.dsa), core: pct(cat.core), aptitude: pct(cat.aptitude), role: pct(cat.role) },
    topicScores: Object.fromEntries(Object.entries(top).map(([k, v]) => [k, pct(v)])),
    correct,
    total,
  };
}
