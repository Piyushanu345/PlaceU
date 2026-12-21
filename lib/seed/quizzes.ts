type D = "easy" | "medium" | "hard";
export interface SeedQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: D;
}
export interface SeedQuiz {
  topic: string;
  category: "dsa" | "aptitude" | "core" | "role";
  questions: SeedQuestion[];
}

const q = (prompt: string, options: string[], correctIndex: number, explanation: string, difficulty: D = "medium"): SeedQuestion => ({
  prompt,
  options,
  correctIndex,
  explanation,
  difficulty,
});

export const QUIZ_SEED: SeedQuiz[] = [
  {
    topic: "arrays",
    category: "dsa",
    questions: [
      q("What is the time complexity of accessing an element by index in an array?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 0, "Arrays use contiguous memory, so the address is computed directly from the index.", "easy"),
      q("Which technique solves 'Two Sum' on an unsorted array in O(n) time?", ["Sorting + binary search", "Hash map of seen values", "Nested loops", "Recursion"], 1, "Store each value's index in a hash map and look up target − x in O(1).", "easy"),
      q("Kadane's algorithm is used to find:", ["The majority element", "The maximum sum contiguous subarray", "The longest increasing subsequence", "The median of two arrays"], 1, "Kadane keeps a running best sum ending at each index.", "medium"),
      q("Prefix sums let you answer 'sum of range [l, r]' queries in:", ["O(1) after O(n) preprocessing", "O(log n) per query", "O(n) per query", "O(n²) preprocessing"], 0, "sum(l..r) = prefix[r+1] − prefix[l].", "medium"),
      q("For a sorted array, which approach finds a pair summing to a target in O(n) time and O(1) space?", ["Hash set", "Two pointers from both ends", "Binary search for every element", "Sliding window of fixed size"], 1, "Move the left pointer up if the sum is small, the right pointer down if it is large.", "medium"),
      q("What is the worst-case time to insert an element at the beginning of a dynamic array of size n?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 2, "Every existing element has to shift one position to the right.", "hard"),
    ],
  },
  {
    topic: "strings",
    category: "dsa",
    questions: [
      q("Two strings are anagrams if:", ["They have the same length", "They contain the same characters with the same counts", "One is the reverse of the other", "They share a common prefix"], 1, "Compare character frequency counts.", "easy"),
      q("In Java, why is repeated string concatenation inside a loop slow?", ["Strings are mutable", "Strings are immutable, so each concatenation creates a new object", "The JVM disallows it", "Concatenation is O(1)"], 1, "Use StringBuilder to avoid O(n²) copying.", "easy"),
      q("Which technique best finds the longest substring without repeating characters?", ["Divide and conquer", "Sliding window with a set/map", "Dynamic programming over all pairs", "Sorting"], 1, "Expand the right end; shrink the left end when a duplicate appears.", "medium"),
      q("The KMP algorithm improves pattern matching by using:", ["Hashing", "A longest-proper-prefix-which-is-also-suffix (LPS) table", "Suffix trees", "Backtracking"], 1, "The LPS table avoids re-checking characters after a mismatch, giving O(n + m).", "hard"),
      q("Checking whether a string is a palindrome with two pointers takes:", ["O(1) time", "O(n) time, O(1) extra space", "O(n²) time", "O(n log n) time"], 1, "Compare characters from both ends moving inward.", "easy"),
      q("Expand-around-center finds the longest palindromic substring in:", ["O(n)", "O(n log n)", "O(n²)", "O(n³)"], 2, "There are 2n−1 centers and each expansion is O(n).", "medium"),
    ],
  },
  {
    topic: "linked-lists",
    category: "dsa",
    questions: [
      q("What is the time complexity of inserting at the head of a singly linked list?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 0, "Point the new node to the old head and update head.", "easy"),
      q("Floyd's cycle detection algorithm uses:", ["A hash set", "Two pointers moving at different speeds", "Recursion", "A stack"], 1, "If a cycle exists, the fast pointer eventually meets the slow one.", "easy"),
      q("To find the middle of a linked list in one pass you:", ["Count nodes then walk n/2", "Move slow by 1 and fast by 2 until fast ends", "Reverse the list", "Use binary search"], 1, "When fast reaches the end, slow is at the middle.", "medium"),
      q("Reversing a singly linked list iteratively needs how many pointers?", ["1", "2", "3 (prev, curr, next)", "n"], 2, "Track prev, current and next to re-link without losing the rest of the list.", "medium"),
      q("Which operation is O(n) in a singly linked list but O(1) in an array?", ["Insert at head", "Delete head", "Access the k-th element", "Traverse all elements"], 2, "Linked lists don't support random access.", "easy"),
      q("Removing the n-th node from the end in one pass uses:", ["A gap of n between two pointers", "Sorting", "A queue", "Recursion only"], 0, "Advance the first pointer n steps, then move both until the first reaches the end.", "hard"),
    ],
  },
  {
    topic: "stacks-queues",
    category: "dsa",
    questions: [
      q("A stack follows which order?", ["FIFO", "LIFO", "Priority order", "Random"], 1, "Last In, First Out.", "easy"),
      q("Which data structure is used for BFS?", ["Stack", "Queue", "Heap", "Tree"], 1, "BFS processes nodes level by level in FIFO order.", "easy"),
      q("Checking balanced parentheses is best done with:", ["A queue", "A stack", "A hash map only", "Sorting"], 1, "Push openers and pop on matching closers.", "easy"),
      q("A monotonic stack is typically used to solve:", ["Shortest path", "Next greater element", "Minimum spanning tree", "Binary search"], 1, "It keeps elements in sorted order so each element is pushed and popped once.", "medium"),
      q("Implementing a queue with two stacks gives what amortised cost per operation?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 0, "Each element moves between stacks at most once.", "medium"),
      q("Evaluating a postfix (Reverse Polish) expression uses:", ["A queue", "A stack of operands", "Recursion on the tree", "A deque of operators"], 1, "Push numbers; on an operator, pop two operands and push the result.", "medium"),
    ],
  },
  {
    topic: "trees",
    category: "dsa",
    questions: [
      q("In-order traversal of a BST visits nodes in:", ["Random order", "Sorted (ascending) order", "Level order", "Reverse insertion order"], 1, "Left, node, right yields ascending keys in a BST.", "easy"),
      q("What is the height of a balanced binary tree with n nodes?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 1, "Each level roughly doubles the number of nodes.", "easy"),
      q("Level-order traversal of a tree uses:", ["A stack", "A queue", "A heap", "Recursion only"], 1, "It's BFS on the tree.", "easy"),
      q("The worst-case search time in an unbalanced BST is:", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 2, "A skewed BST degenerates into a linked list.", "medium"),
      q("To validate a BST correctly you should:", ["Compare each node only with its children", "Pass down a valid (min, max) range", "Check that the tree is complete", "Count nodes on each side"], 1, "Every node must lie within bounds set by all its ancestors.", "medium"),
      q("Which traversal is used to delete a tree safely (children before parent)?", ["Pre-order", "In-order", "Post-order", "Level-order"], 2, "Post-order processes both subtrees before the node itself.", "hard"),
    ],
  },
  {
    topic: "graphs",
    category: "dsa",
    questions: [
      q("BFS on an unweighted graph finds:", ["The minimum spanning tree", "Shortest paths by number of edges", "Strongly connected components", "Articulation points"], 1, "BFS explores in increasing distance from the source.", "easy"),
      q("Topological sort is only possible on:", ["Undirected graphs", "Directed acyclic graphs (DAGs)", "Complete graphs", "Weighted graphs"], 1, "A cycle makes a linear ordering impossible.", "medium"),
      q("Dijkstra's algorithm fails with:", ["Undirected edges", "Negative edge weights", "Disconnected graphs", "Dense graphs"], 1, "It assumes a settled node's distance never decreases. Use Bellman-Ford instead.", "medium"),
      q("The time complexity of BFS/DFS with an adjacency list is:", ["O(V)", "O(E)", "O(V + E)", "O(V × E)"], 2, "Each vertex and edge is processed a constant number of times.", "easy"),
      q("'Number of Islands' on a grid is typically solved with:", ["Dynamic programming", "DFS/BFS flood fill", "Binary search", "Greedy sorting"], 1, "Each unvisited land cell starts a flood fill that marks its island.", "medium"),
      q("Union-Find (Disjoint Set Union) is used in:", ["Dijkstra", "Kruskal's MST", "Topological sort", "Floyd-Warshall"], 1, "Kruskal uses DSU to check whether an edge would form a cycle.", "hard"),
    ],
  },
  {
    topic: "dp",
    category: "dsa",
    questions: [
      q("Dynamic programming applies when a problem has:", ["Only greedy choices", "Overlapping subproblems and optimal substructure", "No recursion", "Sorted input"], 1, "These two properties make it worth caching subproblem results.", "easy"),
      q("The number of ways to climb n stairs taking 1 or 2 steps follows:", ["Factorials", "The Fibonacci sequence", "Powers of 2", "Catalan numbers"], 1, "ways(n) = ways(n−1) + ways(n−2).", "easy"),
      q("Memoisation is:", ["Bottom-up tabulation", "Top-down recursion with caching", "A greedy technique", "A sorting technique"], 1, "Store results of recursive calls to avoid recomputation.", "easy"),
      q("The classic 0/1 knapsack DP runs in:", ["O(n)", "O(n log n)", "O(n × W)", "O(2ⁿ)"], 2, "n items × W capacity states, O(1) work each (pseudo-polynomial).", "medium"),
      q("Coin Change (minimum coins) recurrence is:", ["dp[a] = dp[a−1] + 1", "dp[a] = min over coins c of dp[a−c] + 1", "dp[a] = max(dp[a−c])", "dp[a] = dp[a/2]"], 1, "Try each coin as the last coin used.", "medium"),
      q("LCS of two strings of lengths m and n can be computed in:", ["O(m + n)", "O(m × n)", "O(2^(m+n))", "O(log(mn))"], 1, "A 2D table over prefixes of both strings.", "hard"),
    ],
  },
  {
    topic: "oop",
    category: "core",
    questions: [
      q("Encapsulation means:", ["Inheriting from multiple classes", "Bundling data with methods and restricting direct access", "Having many forms", "Overloading operators"], 1, "Hide internal state behind a public interface.", "easy"),
      q("Method overriding is an example of:", ["Compile-time polymorphism", "Runtime polymorphism", "Encapsulation", "Abstraction only"], 1, "The method that runs is chosen from the object's runtime type.", "easy"),
      q("Which SOLID principle says a class should have only one reason to change?", ["Open/Closed", "Single Responsibility", "Liskov Substitution", "Dependency Inversion"], 1, "SRP: one responsibility per class.", "medium"),
      q("An abstract class differs from an interface (Java 8+) mainly because it:", ["Cannot have methods", "Can have state (fields) and constructors", "Cannot be extended", "Must be final"], 1, "Interfaces can't hold instance state; abstract classes can.", "medium"),
      q("The Liskov Substitution Principle says:", ["Subclasses should be replaceable for their base class without breaking behaviour", "Classes should be open for extension", "Depend on abstractions", "Prefer many small interfaces"], 0, "A subtype must honour the base type's contract.", "hard"),
      q("Method overloading is resolved at:", ["Runtime", "Compile time", "Link time", "Never"], 1, "The compiler picks the overload from the argument types.", "easy"),
    ],
  },
  {
    topic: "dbms",
    category: "core",
    questions: [
      q("Which SQL clause filters groups after aggregation?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, "WHERE filters rows before grouping; HAVING filters groups after.", "easy"),
      q("A table is in 2NF if it is in 1NF and:", ["Has no transitive dependencies", "Has no partial dependency on a composite key", "Has only one column", "Has no NULLs"], 1, "Every non-key attribute must depend on the whole key.", "medium"),
      q("The 'I' in ACID stands for:", ["Integrity", "Isolation", "Indexing", "Idempotency"], 1, "Concurrent transactions must not interfere with each other.", "easy"),
      q("A LEFT JOIN returns:", ["Only matching rows", "All rows from the left table plus matches from the right", "All rows from both tables", "Only non-matching rows"], 1, "Unmatched left rows get NULLs for the right table's columns.", "easy"),
      q("Indexes mainly speed up:", ["INSERTs", "Reads/lookups, at the cost of slower writes", "Schema changes", "Backups"], 1, "B-tree indexes allow O(log n) lookups, but writes must update them too.", "medium"),
      q("A dirty read happens when a transaction:", ["Reads data committed long ago", "Reads uncommitted changes from another transaction", "Reads a deleted table", "Reads the same row twice"], 1, "It's allowed only at the READ UNCOMMITTED isolation level.", "hard"),
    ],
  },
  {
    topic: "os",
    category: "core",
    questions: [
      q("A process differs from a thread because:", ["Threads have separate address spaces", "Processes have separate address spaces; threads share their process's memory", "They are identical", "Threads can't run concurrently"], 1, "Threads of one process share code, data and heap.", "easy"),
      q("Which is NOT one of the four necessary conditions for deadlock?", ["Mutual exclusion", "Hold and wait", "Preemption", "Circular wait"], 2, "The condition is *no* preemption.", "medium"),
      q("Round Robin scheduling uses:", ["Priorities only", "A fixed time quantum per process", "Shortest job first", "No preemption"], 1, "Each process gets a time slice in turn.", "easy"),
      q("Thrashing occurs when:", ["The CPU is idle", "The system spends more time paging than executing", "Disk space is full", "Too many threads are created"], 1, "Working sets don't fit in memory, so page faults dominate.", "medium"),
      q("A semaphore initialised to 1 behaves like a:", ["Counting semaphore", "Mutex (binary lock)", "Condition variable", "Pipe"], 1, "Only one holder at a time.", "medium"),
      q("Belady's anomaly is seen with which page replacement policy?", ["LRU", "Optimal", "FIFO", "LFU"], 2, "With FIFO, more frames can sometimes cause more page faults.", "hard"),
    ],
  },
  {
    topic: "cn",
    category: "core",
    questions: [
      q("TCP differs from UDP in that TCP is:", ["Connectionless", "Connection-oriented and reliable", "Faster with no overhead", "Used only for video"], 1, "TCP does a handshake, acknowledges data and retransmits lost segments.", "easy"),
      q("Which layer of the OSI model handles routing?", ["Data link", "Network", "Transport", "Session"], 1, "Layer 3 (IP) routes packets.", "easy"),
      q("DNS translates:", ["IP addresses to MAC addresses", "Domain names to IP addresses", "Ports to services", "HTTP to HTTPS"], 1, "It resolves human-readable names to IP addresses.", "easy"),
      q("How many usable host addresses does a /24 IPv4 subnet have?", ["256", "254", "255", "128"], 1, "256 addresses minus the network and broadcast addresses.", "medium"),
      q("The TCP three-way handshake is:", ["SYN, ACK, FIN", "SYN, SYN-ACK, ACK", "ACK, SYN, FIN", "HELLO, ACK, DONE"], 1, "The client sends SYN, the server replies SYN-ACK, and the client ACKs.", "medium"),
      q("Which protocol maps an IP address to a MAC address on a LAN?", ["DHCP", "ARP", "ICMP", "NAT"], 1, "ARP (Address Resolution Protocol).", "hard"),
    ],
  },
  {
    topic: "aptitude",
    category: "aptitude",
    questions: [
      q("A price rises 20% and then falls 20%. The net change is:", ["0%", "4% decrease", "4% increase", "2% decrease"], 1, "1.2 × 0.8 = 0.96, a 4% decrease.", "easy"),
      q("A can finish a job in 10 days and B in 15 days. Together they take:", ["5 days", "6 days", "8 days", "12.5 days"], 1, "1/10 + 1/15 = 1/6, so 6 days.", "easy"),
      q("Two dice are rolled. What is the probability that the sum is 7?", ["1/6", "1/12", "5/36", "7/36"], 0, "6 favourable outcomes out of 36.", "medium"),
      q("A train 120 m long crosses a pole in 6 s. Its speed is:", ["20 km/h", "72 km/h", "60 km/h", "36 km/h"], 1, "120/6 = 20 m/s = 72 km/h.", "medium"),
      q("Find the next number: 2, 6, 12, 20, 30, ?", ["40", "42", "44", "36"], 1, "The differences are 4, 6, 8, 10, 12, so 30 + 12 = 42.", "easy"),
      q("The simple interest on ₹5000 at 8% per annum for 3 years is:", ["₹1000", "₹1200", "₹1500", "₹800"], 1, "5000 × 8 × 3 / 100 = 1200.", "easy"),
    ],
  },
  {
    topic: "javascript",
    category: "role",
    questions: [
      q("What does `typeof null` return in JavaScript?", ["'null'", "'object'", "'undefined'", "'number'"], 1, "A long-standing quirk of the language.", "easy"),
      q("A closure is:", ["A function bundled with references to its surrounding scope", "A way to end a loop", "An immediately-invoked function only", "A class with private fields"], 0, "Inner functions keep access to outer variables after the outer function returns.", "medium"),
      q("Which runs first: a resolved Promise's `.then` callback or a `setTimeout(fn, 0)` callback?", ["setTimeout", "Promise .then (microtask)", "They run at the same time", "It is random"], 1, "Microtasks drain before the next macrotask.", "medium"),
      q("`===` differs from `==` because it:", ["Converts types before comparing", "Compares without type coercion", "Compares only numbers", "Is slower"], 1, "Strict equality: same type and same value.", "easy"),
      q("`let` and `const` differ from `var` in that they are:", ["Function-scoped", "Block-scoped and not usable before declaration (temporal dead zone)", "Global only", "Hoisted with value undefined"], 1, "var is function-scoped and hoisted as undefined.", "medium"),
    ],
  },
  {
    topic: "backend",
    category: "role",
    questions: [
      q("Which HTTP method is idempotent and used to fully replace a resource?", ["POST", "PUT", "PATCH", "CONNECT"], 1, "Repeating a PUT gives the same result.", "easy"),
      q("Status code 401 means:", ["Not found", "Unauthenticated", "Forbidden even when authenticated", "Server error"], 1, "403 is forbidden; 401 means credentials are missing or invalid.", "easy"),
      q("Passwords should be stored as:", ["Plain text", "Base64", "Salted slow hashes (bcrypt/scrypt/argon2)", "MD5 hashes"], 2, "Slow, salted hashes resist brute-force attacks.", "medium"),
      q("Which helps prevent SQL injection?", ["String concatenation", "Parameterised queries", "Client-side validation only", "Longer table names"], 1, "Parameters are never interpreted as SQL.", "medium"),
      q("A JWT is typically used to:", ["Encrypt the database", "Carry signed claims for stateless authentication", "Compress responses", "Balance load"], 1, "The server verifies the signature without a session store.", "medium"),
    ],
  },
  {
    topic: "sql",
    category: "role",
    questions: [
      q("Which window function assigns ranks with gaps after ties?", ["ROW_NUMBER()", "RANK()", "DENSE_RANK()", "NTILE()"], 1, "RANK gives 1, 1, 3. DENSE_RANK gives 1, 1, 2.", "medium"),
      q("COUNT(column) differs from COUNT(*) because it:", ["Counts NULLs", "Ignores NULLs in that column", "Is always faster", "Counts distinct values"], 1, "COUNT(*) counts rows; COUNT(col) skips NULLs.", "easy"),
      q("A CTE is defined with:", ["CREATE VIEW", "WITH name AS (...)", "DECLARE", "TEMP TABLE only"], 1, "Common Table Expressions start with WITH.", "easy"),
      q("To get the second-highest salary you could use:", ["MAX(salary) only", "ORDER BY salary DESC LIMIT 1 OFFSET 1 (on distinct salaries)", "MIN(salary)", "GROUP BY salary"], 1, "Or DENSE_RANK() = 2.", "medium"),
      q("Which clause runs first logically?", ["SELECT", "WHERE", "FROM", "ORDER BY"], 2, "The logical order is FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.", "hard"),
    ],
  },
  {
    topic: "ml",
    category: "role",
    questions: [
      q("Overfitting means a model:", ["Performs poorly on training data", "Fits training data well but generalises poorly", "Has too few parameters", "Trains too fast"], 1, "High variance: it memorises noise.", "easy"),
      q("Which metric suits an imbalanced binary classification problem best?", ["Accuracy", "F1-score / PR-AUC", "Mean squared error", "R²"], 1, "Accuracy can be misleading when one class dominates.", "medium"),
      q("Regularisation (L1/L2) helps by:", ["Adding more features", "Penalising large weights to reduce overfitting", "Speeding up inference", "Removing labels"], 1, "It constrains model complexity.", "medium"),
      q("K-means is a:", ["Supervised classifier", "Unsupervised clustering algorithm", "Regression model", "Dimensionality reduction method"], 1, "It groups unlabeled points into k clusters.", "easy"),
      q("Why use a separate validation set?", ["To train faster", "To tune hyperparameters without leaking test data", "To increase training data", "It isn't needed"], 1, "The test set should be touched only once, for the final evaluation.", "medium"),
    ],
  },
  {
    topic: "devops",
    category: "role",
    questions: [
      q("A Docker image differs from a container because the image is:", ["A running process", "A read-only template; a container is a running instance of it", "Always larger", "Only for Linux"], 1, "Containers are instances of images.", "easy"),
      q("CI (Continuous Integration) mainly means:", ["Deploying manually", "Automatically building and testing every change", "Writing docs", "Monitoring servers"], 1, "Every push triggers build and test.", "easy"),
      q("In Kubernetes, the smallest deployable unit is a:", ["Node", "Pod", "Service", "Cluster"], 1, "A pod wraps one or more containers.", "medium"),
      q("Which Linux command shows running processes?", ["ls", "ps", "cd", "chmod"], 1, "ps (or top/htop).", "easy"),
      q("Infrastructure as Code tools include:", ["Terraform", "Photoshop", "Excel", "Postman"], 0, "Terraform, Pulumi and CloudFormation define infrastructure declaratively.", "medium"),
    ],
  },
  {
    topic: "system-design",
    category: "role",
    questions: [
      q("Horizontal scaling means:", ["Adding more machines", "Adding more CPU/RAM to one machine", "Using a faster disk", "Rewriting in C++"], 0, "Scale out by adding nodes behind a load balancer.", "easy"),
      q("A cache improves performance by:", ["Storing frequently accessed data in fast storage", "Encrypting data", "Replicating writes", "Compressing logs"], 0, "Fewer trips to slow storage.", "easy"),
      q("The CAP theorem says that during a network partition you must choose between:", ["Cost and performance", "Consistency and availability", "Caching and persistence", "Atomicity and durability"], 1, "Partition tolerance is required in distributed systems.", "medium"),
      q("Database sharding means:", ["Making backups", "Splitting data across multiple databases by a key", "Adding indexes", "Using read replicas only"], 1, "Each shard holds a subset of the rows.", "medium"),
      q("A message queue (e.g. Kafka, RabbitMQ) helps by:", ["Replacing databases", "Decoupling producers and consumers and smoothing out load spikes", "Rendering UI", "Encrypting traffic"], 1, "Work can be processed asynchronously.", "medium"),
    ],
  },
];
