import type { ResourceShape } from "@/models/Resource";

type Seed = Omit<ResourceShape, "_id" | "subtopics" | "tags" | "qualityScore"> & { tags?: string[]; qualityScore?: number };

const lc = (slug: string, title: string, topic: string, difficulty: Seed["difficulty"], minutes = 30): Seed => ({
  title,
  type: "problem",
  url: `https://leetcode.com/problems/${slug}/`,
  platform: "LeetCode",
  topic,
  difficulty,
  estimatedMinutes: minutes,
  tags: ["leetcode"],
});

export const RESOURCE_SEED: Seed[] = [
  // ---------- Arrays ----------
  { title: "Arrays & Hashing — NeetCode roadmap", type: "course", url: "https://neetcode.io/roadmap", platform: "NeetCode", topic: "arrays", difficulty: "easy", estimatedMinutes: 30, qualityScore: 9 },
  { title: "Striver's A2Z DSA Sheet", type: "course", url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2", platform: "takeUforward", topic: "arrays", difficulty: "easy", estimatedMinutes: 30, qualityScore: 9 },
  { title: "Array data structure guide", type: "article", url: "https://www.geeksforgeeks.org/array-data-structure-guide/", platform: "GeeksforGeeks", topic: "arrays", difficulty: "easy", estimatedMinutes: 25 },
  lc("two-sum", "Two Sum", "arrays", "easy", 20),
  lc("contains-duplicate", "Contains Duplicate", "arrays", "easy", 15),
  lc("best-time-to-buy-and-sell-stock", "Best Time to Buy and Sell Stock", "arrays", "easy", 20),
  lc("product-of-array-except-self", "Product of Array Except Self", "arrays", "medium", 30),
  lc("maximum-subarray", "Maximum Subarray (Kadane)", "arrays", "medium", 30),
  lc("3sum", "3Sum", "arrays", "medium", 40),
  lc("container-with-most-water", "Container With Most Water", "arrays", "medium", 30),
  // ---------- Strings ----------
  { title: "String data structure guide", type: "article", url: "https://www.geeksforgeeks.org/string-data-structure/", platform: "GeeksforGeeks", topic: "strings", difficulty: "easy", estimatedMinutes: 25 },
  { title: "Sliding window technique", type: "article", url: "https://www.geeksforgeeks.org/window-sliding-technique/", platform: "GeeksforGeeks", topic: "strings", difficulty: "medium", estimatedMinutes: 25 },
  lc("valid-anagram", "Valid Anagram", "strings", "easy", 15),
  lc("valid-palindrome", "Valid Palindrome", "strings", "easy", 15),
  lc("longest-substring-without-repeating-characters", "Longest Substring Without Repeating Characters", "strings", "medium", 35),
  lc("group-anagrams", "Group Anagrams", "strings", "medium", 30),
  lc("longest-palindromic-substring", "Longest Palindromic Substring", "strings", "medium", 40),
  // ---------- Linked lists ----------
  { title: "Linked list data structure", type: "article", url: "https://www.geeksforgeeks.org/linked-list-data-structure/", platform: "GeeksforGeeks", topic: "linked-lists", difficulty: "easy", estimatedMinutes: 25 },
  { title: "VisuAlgo — Linked list visualiser", type: "doc", url: "https://visualgo.net/en/list", platform: "VisuAlgo", topic: "linked-lists", difficulty: "easy", estimatedMinutes: 20 },
  lc("reverse-linked-list", "Reverse Linked List", "linked-lists", "easy", 20),
  lc("merge-two-sorted-lists", "Merge Two Sorted Lists", "linked-lists", "easy", 20),
  lc("linked-list-cycle", "Linked List Cycle", "linked-lists", "easy", 15),
  lc("remove-nth-node-from-end-of-list", "Remove Nth Node From End of List", "linked-lists", "medium", 30),
  lc("reorder-list", "Reorder List", "linked-lists", "medium", 35),
  // ---------- Stacks & queues ----------
  { title: "Stack data structure", type: "article", url: "https://www.geeksforgeeks.org/stack-data-structure/", platform: "GeeksforGeeks", topic: "stacks-queues", difficulty: "easy", estimatedMinutes: 20 },
  { title: "Queue data structure", type: "article", url: "https://www.geeksforgeeks.org/queue-data-structure/", platform: "GeeksforGeeks", topic: "stacks-queues", difficulty: "easy", estimatedMinutes: 20 },
  lc("valid-parentheses", "Valid Parentheses", "stacks-queues", "easy", 15),
  lc("min-stack", "Min Stack", "stacks-queues", "medium", 25),
  lc("implement-queue-using-stacks", "Implement Queue using Stacks", "stacks-queues", "easy", 20),
  lc("evaluate-reverse-polish-notation", "Evaluate Reverse Polish Notation", "stacks-queues", "medium", 25),
  lc("daily-temperatures", "Daily Temperatures (monotonic stack)", "stacks-queues", "medium", 30),
  // ---------- Trees ----------
  { title: "Binary tree data structure", type: "article", url: "https://www.geeksforgeeks.org/binary-tree-data-structure/", platform: "GeeksforGeeks", topic: "trees", difficulty: "easy", estimatedMinutes: 25 },
  { title: "VisuAlgo — BST visualiser", type: "doc", url: "https://visualgo.net/en/bst", platform: "VisuAlgo", topic: "trees", difficulty: "easy", estimatedMinutes: 20 },
  lc("maximum-depth-of-binary-tree", "Maximum Depth of Binary Tree", "trees", "easy", 15),
  lc("invert-binary-tree", "Invert Binary Tree", "trees", "easy", 15),
  lc("binary-tree-level-order-traversal", "Binary Tree Level Order Traversal", "trees", "medium", 25),
  lc("validate-binary-search-tree", "Validate Binary Search Tree", "trees", "medium", 30),
  lc("lowest-common-ancestor-of-a-binary-search-tree", "Lowest Common Ancestor of a BST", "trees", "medium", 25),
  // ---------- Graphs ----------
  { title: "Graph algorithms — CP-Algorithms", type: "doc", url: "https://cp-algorithms.com/graph/breadth-first-search.html", platform: "CP-Algorithms", topic: "graphs", difficulty: "medium", estimatedMinutes: 30, qualityScore: 9 },
  { title: "VisuAlgo — Graph traversal (BFS/DFS)", type: "doc", url: "https://visualgo.net/en/dfsbfs", platform: "VisuAlgo", topic: "graphs", difficulty: "easy", estimatedMinutes: 20 },
  lc("number-of-islands", "Number of Islands", "graphs", "medium", 30),
  lc("clone-graph", "Clone Graph", "graphs", "medium", 30),
  lc("course-schedule", "Course Schedule (topological sort)", "graphs", "medium", 35),
  lc("rotting-oranges", "Rotting Oranges (multi-source BFS)", "graphs", "medium", 30),
  lc("pacific-atlantic-water-flow", "Pacific Atlantic Water Flow", "graphs", "medium", 40),
  // ---------- DP ----------
  { title: "Dynamic Programming — CP-Algorithms intro", type: "doc", url: "https://cp-algorithms.com/dynamic_programming/intro-to-dp.html", platform: "CP-Algorithms", topic: "dp", difficulty: "medium", estimatedMinutes: 30 },
  { title: "Dynamic programming tutorial", type: "article", url: "https://www.geeksforgeeks.org/dynamic-programming/", platform: "GeeksforGeeks", topic: "dp", difficulty: "medium", estimatedMinutes: 30 },
  lc("climbing-stairs", "Climbing Stairs", "dp", "easy", 15),
  lc("house-robber", "House Robber", "dp", "medium", 25),
  lc("coin-change", "Coin Change", "dp", "medium", 35),
  lc("longest-increasing-subsequence", "Longest Increasing Subsequence", "dp", "medium", 35),
  lc("longest-common-subsequence", "Longest Common Subsequence", "dp", "medium", 35),
  lc("unique-paths", "Unique Paths", "dp", "medium", 25),
  lc("word-break", "Word Break", "dp", "medium", 40),
  // ---------- OOP ----------
  { title: "Java OOP concepts (official tutorial)", type: "doc", url: "https://docs.oracle.com/javase/tutorial/java/concepts/", platform: "Oracle", topic: "oop", difficulty: "easy", estimatedMinutes: 40 },
  { title: "C++ OOP", type: "article", url: "https://www.w3schools.com/cpp/cpp_oop.asp", platform: "W3Schools", topic: "oop", difficulty: "easy", estimatedMinutes: 25 },
  { title: "Design patterns & SOLID", type: "article", url: "https://refactoring.guru/design-patterns", platform: "Refactoring.Guru", topic: "oop", difficulty: "medium", estimatedMinutes: 40, qualityScore: 9 },
  // ---------- DBMS ----------
  { title: "SQLBolt — interactive SQL lessons", type: "course", url: "https://sqlbolt.com/", platform: "SQLBolt", topic: "dbms", difficulty: "easy", estimatedMinutes: 45, qualityScore: 9 },
  { title: "DBMS tutorial", type: "article", url: "https://www.geeksforgeeks.org/dbms/", platform: "GeeksforGeeks", topic: "dbms", difficulty: "easy", estimatedMinutes: 40 },
  { title: "Database System Concepts (book site)", type: "doc", url: "https://www.db-book.com/", platform: "Silberschatz", topic: "dbms", difficulty: "medium", estimatedMinutes: 40 },
  { title: "LeetCode database problems", type: "problem", url: "https://leetcode.com/problemset/database/", platform: "LeetCode", topic: "dbms", difficulty: "medium", estimatedMinutes: 45, tags: ["leetcode"] },
  // ---------- OS ----------
  { title: "Operating Systems: Three Easy Pieces (free book)", type: "doc", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", platform: "OSTEP", topic: "os", difficulty: "medium", estimatedMinutes: 45, qualityScore: 10 },
  { title: "Operating systems tutorial", type: "article", url: "https://www.geeksforgeeks.org/operating-systems/", platform: "GeeksforGeeks", topic: "os", difficulty: "easy", estimatedMinutes: 40 },
  // ---------- CN ----------
  { title: "Computer networks tutorial", type: "article", url: "https://www.geeksforgeeks.org/computer-network-tutorials/", platform: "GeeksforGeeks", topic: "cn", difficulty: "easy", estimatedMinutes: 40 },
  { title: "How DNS works (MDN)", type: "doc", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name", platform: "MDN", topic: "cn", difficulty: "easy", estimatedMinutes: 15 },
  { title: "An overview of HTTP (MDN)", type: "doc", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview", platform: "MDN", topic: "cn", difficulty: "easy", estimatedMinutes: 25 },
  // ---------- Aptitude ----------
  { title: "IndiaBix — Aptitude questions", type: "problem", url: "https://www.indiabix.com/aptitude/questions-and-answers/", platform: "IndiaBix", topic: "aptitude", difficulty: "easy", estimatedMinutes: 40, qualityScore: 8 },
  { title: "IndiaBix — Logical reasoning", type: "problem", url: "https://www.indiabix.com/logical-reasoning/questions-and-answers/", platform: "IndiaBix", topic: "aptitude", difficulty: "easy", estimatedMinutes: 40 },
  { title: "IndiaBix — Verbal ability", type: "problem", url: "https://www.indiabix.com/verbal-ability/questions-and-answers/", platform: "IndiaBix", topic: "aptitude", difficulty: "easy", estimatedMinutes: 30 },
  // ---------- JavaScript ----------
  { title: "The Modern JavaScript Tutorial", type: "course", url: "https://javascript.info/", platform: "javascript.info", topic: "javascript", difficulty: "easy", estimatedMinutes: 45, qualityScore: 10 },
  { title: "JavaScript guide (MDN)", type: "doc", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", platform: "MDN", topic: "javascript", difficulty: "easy", estimatedMinutes: 40 },
  { title: "30 Days of JavaScript (LeetCode)", type: "problem", url: "https://leetcode.com/studyplan/30-days-of-javascript/", platform: "LeetCode", topic: "javascript", difficulty: "easy", estimatedMinutes: 40, tags: ["leetcode"] },
  // ---------- React ----------
  { title: "Learn React (official docs)", type: "course", url: "https://react.dev/learn", platform: "react.dev", topic: "react", difficulty: "easy", estimatedMinutes: 45, qualityScore: 10 },
  { title: "Thinking in React", type: "doc", url: "https://react.dev/learn/thinking-in-react", platform: "react.dev", topic: "react", difficulty: "easy", estimatedMinutes: 25 },
  // ---------- Backend ----------
  { title: "Node.js — Learn", type: "doc", url: "https://nodejs.org/en/learn", platform: "Node.js", topic: "backend", difficulty: "easy", estimatedMinutes: 40 },
  { title: "Backend developer roadmap", type: "doc", url: "https://roadmap.sh/backend", platform: "roadmap.sh", topic: "backend", difficulty: "easy", estimatedMinutes: 20 },
  { title: "Express — Getting started", type: "doc", url: "https://expressjs.com/en/starter/installing.html", platform: "Express", topic: "backend", difficulty: "easy", estimatedMinutes: 30 },
  // ---------- SQL ----------
  { title: "SQLBolt — interactive SQL lessons", type: "course", url: "https://sqlbolt.com/lesson/select_queries_introduction", platform: "SQLBolt", topic: "sql", difficulty: "easy", estimatedMinutes: 40 },
  { title: "Window functions (Mode SQL tutorial)", type: "article", url: "https://mode.com/sql-tutorial/sql-window-functions", platform: "Mode", topic: "sql", difficulty: "medium", estimatedMinutes: 30 },
  { title: "Top SQL 50 (LeetCode)", type: "problem", url: "https://leetcode.com/studyplan/top-sql-50/", platform: "LeetCode", topic: "sql", difficulty: "medium", estimatedMinutes: 45, tags: ["leetcode"] },
  // ---------- Python for data ----------
  { title: "10 minutes to pandas", type: "doc", url: "https://pandas.pydata.org/docs/user_guide/10min.html", platform: "pandas", topic: "python-data", difficulty: "easy", estimatedMinutes: 30 },
  { title: "Kaggle Learn — Pandas", type: "course", url: "https://www.kaggle.com/learn/pandas", platform: "Kaggle", topic: "python-data", difficulty: "easy", estimatedMinutes: 45, qualityScore: 9 },
  { title: "Kaggle Learn — Data Visualization", type: "course", url: "https://www.kaggle.com/learn/data-visualization", platform: "Kaggle", topic: "python-data", difficulty: "easy", estimatedMinutes: 45 },
  // ---------- ML ----------
  { title: "Kaggle Learn — Intro to Machine Learning", type: "course", url: "https://www.kaggle.com/learn/intro-to-machine-learning", platform: "Kaggle", topic: "ml", difficulty: "easy", estimatedMinutes: 45, qualityScore: 9 },
  { title: "scikit-learn tutorials", type: "doc", url: "https://scikit-learn.org/stable/tutorial/index.html", platform: "scikit-learn", topic: "ml", difficulty: "medium", estimatedMinutes: 40 },
  { title: "Google Machine Learning Crash Course", type: "course", url: "https://developers.google.com/machine-learning/crash-course", platform: "Google", topic: "ml", difficulty: "easy", estimatedMinutes: 60, qualityScore: 9 },
  // ---------- DevOps ----------
  { title: "Docker — Get started", type: "doc", url: "https://docs.docker.com/get-started/", platform: "Docker", topic: "devops", difficulty: "easy", estimatedMinutes: 45 },
  { title: "Kubernetes basics", type: "doc", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/", platform: "Kubernetes", topic: "devops", difficulty: "medium", estimatedMinutes: 45 },
  { title: "Linux Journey", type: "course", url: "https://linuxjourney.com/", platform: "Linux Journey", topic: "devops", difficulty: "easy", estimatedMinutes: 40 },
  { title: "GitHub Actions quickstart", type: "doc", url: "https://docs.github.com/en/actions/writing-workflows/quickstart", platform: "GitHub", topic: "devops", difficulty: "easy", estimatedMinutes: 25 },
  // ---------- System design ----------
  { title: "The System Design Primer", type: "doc", url: "https://github.com/donnemartin/system-design-primer", platform: "GitHub", topic: "system-design", difficulty: "medium", estimatedMinutes: 60, qualityScore: 10 },
  { title: "System design roadmap", type: "doc", url: "https://roadmap.sh/system-design", platform: "roadmap.sh", topic: "system-design", difficulty: "easy", estimatedMinutes: 20 },
  // ---------- Git (used by project tasks) ----------
  { title: "Learn Git Branching (interactive)", type: "course", url: "https://learngitbranching.js.org/", platform: "learngitbranching", topic: "git", difficulty: "easy", estimatedMinutes: 30 },
];
