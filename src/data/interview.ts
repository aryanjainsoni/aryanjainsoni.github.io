// SĀDHANA → NOTEBOOK → "INTERVIEW PREP" (components/InterviewNotebook.astro).
// Aryan's interview questions by topic, each with a short answer he can say in his own words (2–4 lines).
// Add a question: push { q, a } into a topic. `tip` (optional) = a follow-up an interviewer often asks next.
export type QA = { q: string; a: string; tip?: string };
export type Topic = { id: string; icon: string; name: string; line: string; qs: QA[] };

export const TOPICS: Topic[] = [
  {
    id: 'me', icon: '🙋', name: 'About me & HR', line: 'Intro, strengths, why this company', qs: [
      { q: 'Tell me about yourself.', a: 'I’m Aryan, a second-year B.Tech CSE student at ADYPU with a 9.05 CGPA. I like building things people actually use — my biggest project is Ascent, a full-stack web app with 9 free tools that works offline. I also built an ML app that predicts breast cancer with 96.5% accuracy, and I practise DSA daily in C++.', tip: 'Keep it 60–90 seconds: present → proof (projects) → why you’re here.' },
      { q: 'Why should we hire you as an intern?', a: 'I ship. Ascent is live, used by real visitors, and I kept improving it every day — security, offline mode, analytics. I learn fast, I own things end to end, and I’m consistent: I log my work publicly every day.' },
      { q: 'What is your biggest strength?', a: 'Ownership and consistency. In my ML team project I took charge of the repository and deployment, and on Ascent I fixed every bug a user reported, the same day.' },
      { q: 'What is your weakness?', a: 'I used to jump into building before planning. Now I write a short plan or SRS first — I did that for MentorLoop — and it saves me rework.' },
      { q: 'Tell me about a challenge you faced and how you solved it.', a: 'My site showed only nightly LeetCode numbers. Browsers can’t call LeetCode directly, so I moved the fetch into the database with pg_net and cached it for 2 minutes. Now the site updates within minutes of solving a problem.' },
      { q: 'Tell me about a time you worked in a team.', a: 'The breast-cancer project was a team of 3. We split data, modelling and the app; I owned the repo and deployment and resolved dependency conflicts so everyone could run it the same way.' },
      { q: 'Where do you see yourself in 5 years?', a: 'Working as a software engineer on products used at scale, strong in backend and system design, and still building side projects that help people.' },
      { q: 'Why this company?', a: 'Prepare per company: one product you use, one value you share (e.g. Amazon’s Ownership or Customer Obsession), and how your projects show it.', tip: 'Never answer “for the salary” or “because it’s big”.' },
      { q: 'Do you have any questions for us?', a: 'What does a successful first month look like for an intern here? What tech stack would I work with? How is feedback given?' },
    ],
  },
  {
    id: 'ascent', icon: '⛰️', name: 'Ascent project', line: 'My site — architecture, security, PWA', qs: [
      { q: 'Explain Ascent in 30 seconds.', a: 'Ascent is my personal platform and a set of 9 free tools — gym planner, habit tracker, Pomodoro, routine builder and more. It’s built with Astro and TypeScript, hosted free on GitHub Pages, uses Supabase (PostgreSQL) for messages and live analytics, and works offline as a PWA.' },
      { q: 'Why Astro?', a: 'Astro builds pages to static HTML and ships very little JavaScript, so pages load fast. I only add scripts where a page needs interaction (islands). It’s perfect for a content site with a few interactive tools.' },
      { q: 'How is the site deployed?', a: 'GitHub Actions builds the site on every push and every night, and publishes it to GitHub Pages. The nightly build also refreshes data like my LeetCode calendar.' },
      { q: 'What is a PWA and how does yours work offline?', a: 'A Progressive Web App can be installed like an app. My service worker caches pages network-first (fresh when online, saved copy offline) and assets cache-first. Tool pages and the exercise dataset are pre-cached, and unknown pages fall back to an offline page.', tip: 'Know the difference between cache-first, network-first and stale-while-revalidate.' },
      { q: 'What is Row-Level Security (RLS) and why did you use it?', a: 'RLS lets PostgreSQL decide, per row, who can read or write. I turned it on with no policies, so the public key can’t touch the tables directly at all. All access goes through a few SQL functions that check a secret first.' },
      { q: 'What is a SECURITY DEFINER function?', a: 'A function that runs with the permissions of its owner, not the caller. So a visitor can call help_send() to add their own message, but can never read the table. Each function checks a hashed secret or the owner key before doing anything.', tip: 'Risk: always set search_path inside it, or someone can hijack objects.' },
      { q: 'How do you store secrets safely?', a: 'Never in plain text. A visitor’s conversation secret and my inbox key are stored as SHA-256 hashes, so even if the table leaked, the keys couldn’t be used. The public Supabase key in the website is safe by design because RLS blocks everything.' },
      { q: 'How does the encrypted vault work?', a: 'Private data is encrypted in the browser with AES-256-GCM. The key comes from my passcode via PBKDF2 (slow on purpose, against guessing), or from a fingerprint passkey via WebAuthn’s PRF + HKDF. After 10 wrong tries the lock seals for 24 hours.' },
      { q: 'How did you make LeetCode stats live?', a: 'Browsers can’t call LeetCode because of CORS. So a Supabase function asks LeetCode’s GraphQL API using pg_net, stores the answer in a cache table, and refreshes it at most every 2 minutes when someone opens the site.' },
      { q: 'How do you count visitors?', a: 'GoatCounter for privacy-friendly page stats, plus my own live tracker in Supabase: each page open sends an anonymous random id; a new visit starts after 30 minutes away. My own devices skip counting.' },
      { q: 'How do help messages reach your phone?', a: 'When a visitor sends a message, a database function saves it and calls ntfy with pg_net, which pushes a notification to my phone. I reply from my private inbox and they see it on the site.' },
      { q: 'What would you improve next?', a: 'Automated tests for the SQL functions, a proper login instead of a shared owner key, and moving long-running work to edge functions.' },
      { q: 'Did you use AI to build it?', a: 'Yes — I used Claude Code as a pair programmer. I decided the features and architecture, reviewed and tested everything, and debugged the issues. I can explain every part of it.', tip: 'Be honest; then prove it by explaining one part deeply.' },
    ],
  },
  {
    id: 'ml', icon: '🧬', name: 'ML project', line: 'Breast cancer prediction', qs: [
      { q: 'Explain your breast cancer project.', a: 'A team of 3 built a Streamlit app that classifies a tumour as benign or malignant from 30 cell features (569 records). We used PCA to reduce features and a tuned Decision Tree, reaching 96.5% accuracy and 100% precision, with SHAP to explain predictions.' },
      { q: 'Why PCA?', a: 'Many of the 30 features are strongly correlated. PCA combines them into fewer uncorrelated components, which reduces noise and overfitting and makes training faster.' },
      { q: 'Why a Decision Tree?', a: 'It’s simple, fast and easy to explain — important in a medical setting. We tuned its depth and split rules to avoid overfitting.', tip: 'Follow-up: Random Forest is usually more accurate — an ensemble of many trees.' },
      { q: 'Accuracy vs precision vs recall vs F1?', a: 'Accuracy = correct / total. Precision = of predicted malignant, how many really are. Recall = of real malignant, how many we caught. F1 = harmonic mean of precision and recall — useful when classes are imbalanced.' },
      { q: 'Which metric matters most for cancer detection?', a: 'Recall — missing a real cancer (false negative) is worse than a false alarm. So I’d tune the threshold to raise recall even if precision drops a little.' },
      { q: 'What is SHAP?', a: 'SHAP shows how much each feature pushed a single prediction up or down, based on game theory (Shapley values). It made our model transparent for non-technical users.' },
      { q: 'What is overfitting and how do you prevent it?', a: 'When a model memorises training data and fails on new data. Prevent it with a train/test split, cross-validation, simpler models (limit tree depth), regularisation and more data.' },
      { q: 'What is a confusion matrix?', a: 'A 2×2 table of true positives, false positives, true negatives and false negatives. Every metric above is computed from it.' },
    ],
  },
  {
    id: 'cpp', icon: '⚙️', name: 'C++ & OOP', line: 'Pointers, classes, STL', qs: [
      { q: 'What are the four pillars of OOP?', a: 'Encapsulation (data + methods together, hidden details), Abstraction (show only what’s needed), Inheritance (reuse a parent class), Polymorphism (one interface, many behaviours).' },
      { q: 'Compile-time vs run-time polymorphism?', a: 'Compile-time = function or operator overloading, decided by the compiler. Run-time = virtual functions overridden in a derived class, decided through the vtable when the program runs.' },
      { q: 'What is a virtual function?', a: 'A base-class function marked virtual so that a call through a base pointer runs the derived class’s version. A pure virtual function (= 0) makes the class abstract.' },
      { q: 'Pointer vs reference?', a: 'A pointer stores an address, can be null and can be re-pointed. A reference is an alias that must be initialised and can’t be re-bound.' },
      { q: 'Stack vs heap memory?', a: 'Stack holds local variables, is fast and freed automatically. Heap is for dynamic memory (new/delete), lives until freed — forgetting delete causes memory leaks. Smart pointers (unique_ptr, shared_ptr) free it for you.' },
      { q: 'Constructor, destructor and copy constructor?', a: 'Constructor sets up an object, destructor cleans up when it dies, copy constructor creates an object as a copy of another. Rule of three: if you need one of destructor / copy constructor / copy assignment, you need all three.' },
      { q: 'vector vs array vs list?', a: 'Array: fixed size. vector: dynamic array, O(1) access, amortised O(1) push_back. list: doubly linked list, O(1) insert/delete anywhere but O(n) access.' },
      { q: 'map vs unordered_map?', a: 'map is a balanced BST (red-black tree): sorted, O(log n). unordered_map is a hash table: average O(1), no order, worst case O(n).' },
      { q: 'What does const mean in different places?', a: 'const int x — value can’t change. const int* p — data can’t change. int* const p — the pointer can’t change. A const member function promises not to modify the object.' },
      { q: 'Pass by value vs by reference?', a: 'By value copies the argument (safe, slow for big objects). By reference passes an alias (fast, can modify). Use const & for big read-only arguments.' },
    ],
  },
  {
    id: 'lang', icon: '🧑‍💻', name: 'Java, Python, JS/TS', line: 'Languages I use', qs: [
      { q: 'Java vs C++?', a: 'Java runs on the JVM (write once, run anywhere), has garbage collection and no pointers. C++ compiles to machine code, gives manual memory control and is usually faster.' },
      { q: 'What is the JVM, JRE and JDK?', a: 'JVM runs bytecode. JRE = JVM + libraries to run programs. JDK = JRE + compiler and tools to build programs.' },
      { q: 'Interface vs abstract class in Java?', a: 'An abstract class can have state and constructors; a class extends only one. An interface defines a contract; a class can implement many. Since Java 8 interfaces can have default methods.' },
      { q: 'List vs tuple in Python?', a: 'A list is mutable, a tuple is immutable (and can be a dict key). Tuples are a bit faster and signal “this won’t change”.' },
      { q: 'What is a Python decorator?', a: 'A function that wraps another function to add behaviour, like logging or timing, written with @name above the function.' },
      { q: 'var, let and const in JavaScript?', a: 'var is function-scoped and hoisted. let and const are block-scoped; const can’t be reassigned (but an object it points to can still change).' },
      { q: 'What is the event loop?', a: 'JavaScript runs one thing at a time. Async work (timers, fetch) finishes in the background and its callback waits in a queue; the event loop runs it when the call stack is empty. Promises (microtasks) run before timers (macrotasks).' },
      { q: 'Why TypeScript?', a: 'It adds types to JavaScript, so many bugs are caught while writing code, editors autocomplete better, and big code stays readable. I used it across Ascent.' },
    ],
  },
  {
    id: 'dsa', icon: '🧩', name: 'DSA', line: 'Patterns, complexity, classic problems', qs: [
      { q: 'What is Big-O?', a: 'How running time or memory grows with input size, in the worst case. O(1) constant, O(log n) binary search, O(n) one loop, O(n log n) good sorting, O(n²) nested loops.' },
      { q: 'Array vs linked list?', a: 'Array: contiguous, O(1) access, costly insert in the middle. Linked list: O(1) insert/delete with a pointer, O(n) access, extra memory per node.' },
      { q: 'Stack vs queue — uses?', a: 'Stack is LIFO: undo, recursion, matching brackets. Queue is FIFO: BFS, scheduling, buffers.' },
      { q: 'How does a hash map work?', a: 'A hash function turns the key into an index of an array. Collisions are handled by chaining or open addressing. Average O(1) get and put.' },
      { q: 'Explain binary search.', a: 'On a sorted array, compare with the middle; discard half each time. O(log n). Watch for mid = lo + (hi − lo) / 2 to avoid overflow.' },
      { q: 'Two pointers — when?', a: 'Sorted arrays or strings where you move a left and right pointer: pair with target sum, remove duplicates, reverse, container with most water.' },
      { q: 'Sliding window — when?', a: 'Subarray or substring problems with a contiguous range: longest substring without repeats, max sum of size k. Expand right, shrink left when the rule breaks — O(n).' },
      { q: 'Prefix sum — example from your LeetCode?', a: 'Running Sum of 1d Array: each element = sum so far. Prefix sums answer any range-sum query in O(1) after O(n) work.' },
      { q: 'Recursion vs iteration?', a: 'Recursion is a function calling itself with a base case; it’s clean for trees and backtracking but uses call-stack memory. Iteration uses loops and is usually lighter.' },
      { q: 'BFS vs DFS?', a: 'BFS uses a queue and explores level by level — shortest path in unweighted graphs. DFS uses a stack/recursion and goes deep first — cycles, connected components, topological sort.' },
      { q: 'Which sorting is fastest?', a: 'For general use, O(n log n) sorts: merge sort (stable, extra memory) and quick sort (in-place, average fast, worst O(n²)). std::sort uses introsort.' },
      { q: 'How do you approach a new problem in an interview?', a: 'Repeat the problem, ask about edge cases, say a brute force first, then optimise with a pattern, discuss time/space, write clean code, and dry-run an example.' },
    ],
  },
  {
    id: 'db', icon: '🗄️', name: 'DBMS & SQL', line: 'Keys, joins, normalisation', qs: [
      { q: 'Primary key vs foreign key?', a: 'A primary key uniquely identifies each row. A foreign key in another table points to that primary key, linking the tables.' },
      { q: 'What is normalisation?', a: 'Splitting tables to remove duplicate data and update problems. 1NF: atomic values. 2NF: no partial dependency on part of a key. 3NF: no column depends on another non-key column.' },
      { q: 'Types of JOIN?', a: 'INNER: only matching rows. LEFT: all left rows + matches. RIGHT: the opposite. FULL: everything from both.' },
      { q: 'What are ACID properties?', a: 'Atomicity (all or nothing), Consistency (rules always hold), Isolation (transactions don’t disturb each other), Durability (committed data survives crashes).' },
      { q: 'What is an index?', a: 'A data structure (usually a B-tree) that makes lookups fast, like a book index. It speeds up reads but slows writes and uses space. I indexed help messages by conversation and time.' },
      { q: 'WHERE vs HAVING?', a: 'WHERE filters rows before grouping; HAVING filters groups after GROUP BY (it can use COUNT, SUM, etc.).' },
      { q: 'SQL vs NoSQL?', a: 'SQL databases have fixed schemas, relations and strong consistency (PostgreSQL, MySQL). NoSQL is flexible — documents, key-value, graphs — and scales out easily (MongoDB, Redis).' },
      { q: 'Write SQL: second-highest salary.', a: 'SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp); — or with DENSE_RANK() = 2.' },
    ],
  },
  {
    id: 'web', icon: '🌐', name: 'Web, OS & networks', line: 'HTTP, REST, processes', qs: [
      { q: 'What happens when you type a URL and press Enter?', a: 'DNS finds the IP, the browser opens a TCP connection (and TLS for HTTPS), sends an HTTP request, the server responds with HTML, and the browser parses it, fetches CSS/JS/images and renders the page.' },
      { q: 'GET vs POST?', a: 'GET reads data, parameters in the URL, cacheable. POST sends data in the body to create or change something.' },
      { q: 'REST vs GraphQL?', a: 'REST has many endpoints with fixed responses. GraphQL has one endpoint where the client asks for exactly the fields it needs — I used LeetCode’s GraphQL API.' },
      { q: 'What is CORS?', a: 'A browser rule that blocks a page from reading responses from another origin unless that server allows it with headers. That’s why my site fetches LeetCode through the database instead.' },
      { q: 'Cookies vs localStorage vs sessionStorage?', a: 'Cookies are sent to the server with every request and can expire. localStorage stays until cleared; sessionStorage only for the tab. My tools save user data in localStorage, so it never leaves their device.' },
      { q: 'HTTP status codes you know?', a: '200 OK, 201 Created, 301/302 redirect, 304 not modified, 400 bad request, 401 unauthorised, 403 forbidden, 404 not found, 429 too many requests (I handled this for GoatCounter), 500 server error.' },
      { q: 'Process vs thread?', a: 'A process is a running program with its own memory. Threads live inside a process and share its memory — lighter, but need locks to avoid race conditions.' },
      { q: 'What is a deadlock?', a: 'Two or more processes wait forever for resources held by each other. Conditions: mutual exclusion, hold and wait, no pre-emption, circular wait — break any one to prevent it.' },
      { q: 'TCP vs UDP?', a: 'TCP is connection-based, reliable and ordered (web, email). UDP is connectionless and faster, no guarantee (video calls, games).' },
      { q: 'What is HTTPS?', a: 'HTTP over TLS: the connection is encrypted and the server’s identity is verified with a certificate, so no one in between can read or change the data.' },
    ],
  },
];
