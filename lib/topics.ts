import type { TargetRole } from "@/models/constants";

export type TopicCategory = "dsa" | "core" | "aptitude" | "role";

export interface TopicDef {
  key: string;
  label: string;
  category: TopicCategory;
  /** Number of study days a module on this topic normally needs. */
  days: number;
  subtopics: string[];
  /** A mini project students can build to prove the topic (optional). */
  project?: string;
  hasQuiz: boolean;
  /** Whether practice is LeetCode-style problem solving. */
  leetcode: boolean;
}

export const TOPICS: TopicDef[] = [
  { key: "arrays", label: "Arrays & Hashing", category: "dsa", days: 4, subtopics: ["two pointers", "prefix sums", "sliding window", "hash maps"], hasQuiz: true, leetcode: true },
  { key: "strings", label: "Strings", category: "dsa", days: 3, subtopics: ["palindromes", "anagrams", "pattern matching"], hasQuiz: true, leetcode: true },
  { key: "linked-lists", label: "Linked Lists", category: "dsa", days: 3, subtopics: ["reversal", "fast & slow pointers", "merging"], hasQuiz: true, leetcode: true },
  { key: "stacks-queues", label: "Stacks & Queues", category: "dsa", days: 3, subtopics: ["monotonic stack", "queue via stacks", "expression evaluation"], hasQuiz: true, leetcode: true },
  { key: "trees", label: "Trees & BST", category: "dsa", days: 4, subtopics: ["traversals", "BST operations", "LCA", "level order"], hasQuiz: true, leetcode: true },
  { key: "graphs", label: "Graphs", category: "dsa", days: 4, subtopics: ["BFS", "DFS", "topological sort", "shortest paths"], hasQuiz: true, leetcode: true },
  { key: "dp", label: "Dynamic Programming", category: "dsa", days: 5, subtopics: ["1D DP", "2D DP", "knapsack", "LIS/LCS"], hasQuiz: true, leetcode: true },
  { key: "oop", label: "Object-Oriented Programming", category: "core", days: 2, subtopics: ["encapsulation", "inheritance", "polymorphism", "SOLID"], project: "Build a small library-management console app using classes, inheritance and interfaces.", hasQuiz: true, leetcode: false },
  { key: "dbms", label: "DBMS & SQL", category: "core", days: 3, subtopics: ["normalization", "joins", "transactions & ACID", "indexing"], hasQuiz: true, leetcode: false },
  { key: "os", label: "Operating Systems", category: "core", days: 3, subtopics: ["processes & threads", "scheduling", "deadlocks", "memory management"], hasQuiz: true, leetcode: false },
  { key: "cn", label: "Computer Networks", category: "core", days: 2, subtopics: ["OSI & TCP/IP", "TCP vs UDP", "HTTP/DNS", "subnetting"], hasQuiz: true, leetcode: false },
  { key: "aptitude", label: "Quantitative Aptitude & Reasoning", category: "aptitude", days: 3, subtopics: ["percentages", "time & work", "probability", "logical reasoning"], hasQuiz: true, leetcode: false },
  { key: "javascript", label: "JavaScript Fundamentals", category: "role", days: 3, subtopics: ["closures", "event loop", "promises & async", "DOM"], project: "Build a to-do app with vanilla JS and localStorage, and push it to GitHub.", hasQuiz: true, leetcode: false },
  { key: "react", label: "React", category: "role", days: 3, subtopics: ["components & props", "hooks", "state management", "routing"], project: "Build a React app that fetches from a public API with loading and error states.", hasQuiz: false, leetcode: false },
  { key: "backend", label: "Backend & REST APIs", category: "role", days: 3, subtopics: ["HTTP & REST", "auth", "databases", "Node/Express"], project: "Build a REST API with CRUD endpoints, validation and a database.", hasQuiz: true, leetcode: false },
  { key: "sql", label: "SQL for Analysis", category: "role", days: 3, subtopics: ["GROUP BY", "window functions", "subqueries", "CTEs"], hasQuiz: true, leetcode: false },
  { key: "python-data", label: "Python for Data (pandas)", category: "role", days: 3, subtopics: ["pandas", "numpy", "visualisation", "cleaning data"], project: "Analyse a public Kaggle dataset in a notebook and publish it on GitHub.", hasQuiz: false, leetcode: false },
  { key: "ml", label: "Machine Learning Basics", category: "role", days: 4, subtopics: ["regression", "classification", "overfitting", "evaluation metrics"], project: "Train and evaluate a classifier on a public dataset; document results in a README.", hasQuiz: true, leetcode: false },
  { key: "devops", label: "DevOps & Cloud Basics", category: "role", days: 3, subtopics: ["Linux", "Docker", "CI/CD", "Kubernetes basics"], project: "Dockerise a small app and add a GitHub Actions CI workflow.", hasQuiz: true, leetcode: false },
  { key: "system-design", label: "System Design Basics", category: "role", days: 3, subtopics: ["scalability", "caching", "load balancing", "databases at scale"], hasQuiz: true, leetcode: false },
];

export const TOPIC_MAP: Record<string, TopicDef> = Object.fromEntries(TOPICS.map((t) => [t.key, t]));

export function topicLabel(key: string): string {
  return TOPIC_MAP[key]?.label ?? key;
}

const DSA = ["arrays", "strings", "linked-lists", "stacks-queues", "trees", "graphs", "dp"];
const CORE = ["oop", "dbms", "os", "cn"];

/** Ordered topic plan per role. Earlier = more fundamental. */
export const ROLE_TOPICS: Record<TargetRole, string[]> = {
  SDE: [...DSA, ...CORE, "aptitude", "system-design"],
  Frontend: ["arrays", "strings", "javascript", "react", "linked-lists", "stacks-queues", "trees", "oop", "dbms", "cn", "aptitude"],
  Backend: ["arrays", "strings", "linked-lists", "stacks-queues", "trees", "backend", "dbms", "os", "cn", "oop", "system-design", "graphs", "aptitude"],
  FullStack: ["arrays", "strings", "javascript", "react", "backend", "linked-lists", "stacks-queues", "trees", "dbms", "oop", "cn", "aptitude"],
  DataAnalyst: ["sql", "python-data", "aptitude", "arrays", "strings", "dbms", "ml"],
  DataScience: ["python-data", "sql", "ml", "arrays", "strings", "dbms", "aptitude", "dp"],
  ML: ["python-data", "ml", "arrays", "strings", "trees", "graphs", "dp", "sql", "oop", "aptitude"],
  DevOps: ["devops", "os", "cn", "arrays", "strings", "backend", "dbms", "linked-lists", "aptitude"],
};

/** Topic used for role-specific diagnostic questions. */
export const ROLE_DIAGNOSTIC_TOPIC: Record<TargetRole, string> = {
  SDE: "system-design",
  Frontend: "javascript",
  Backend: "backend",
  FullStack: "javascript",
  DataAnalyst: "sql",
  DataScience: "ml",
  ML: "ml",
  DevOps: "devops",
};

export const CATEGORY_LABELS: Record<string, string> = {
  dsa: "DSA",
  aptitude: "Aptitude",
  core: "Core CS",
  role: "Role skills",
};
