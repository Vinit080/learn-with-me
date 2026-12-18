// Each checkpoint is something the learner can demonstrate in the weekly review.
export const weeklyGuide = [
  {
    title: 'Java, hashing and the first API',
    practice: 'Solve Two Sum, Contains Duplicate and Valid Anagram without hints. Trace a collision and explain why a map saves a nested loop. Query active users in signup order.',
    checkpoint: 'Create the Enterprise Operations Platform (EOP) repository. Sketch tenants, users, projects and tasks. Write a create-task request, success response and validation error.',
  },
  {
    title: 'Object design and data boundaries',
    practice: 'Compare composition with inheritance in a Java service. Implement a frequency map, explain resizing and test duplicate keys. Estimate storage for a URL shortener.',
    checkpoint: 'Run EOP from a clean checkout. Commit migrations, a health check and a setup guide. Explain which layer owns validation and why.',
  },
  {
    title: 'Strings, async code and tenant isolation',
    practice: 'Trace string scans and promise execution order. Build a typed endpoint with an error path. Design paste expiry and test what happens after expiry.',
    checkpoint: 'Create two test organizations. Verify that signing in to one cannot read projects from the other. Keep the failed access test alongside the successful one.',
  },
  {
    title: 'Two pointers, HTTP and permissions',
    practice: 'State the pointer invariant before coding. Trace DNS, TCP and TLS through an upload request. Compare a direct upload with a signed upload URL.',
    checkpoint: 'Ship role checks and project CRUD. Test owner, member and unauthorized requests. Run the first timed arrays mock and record one mistake to revisit.',
  },
  {
    title: 'Sliding windows and relational design',
    practice: 'Write down when a window must shrink. Normalize tasks and assignments, compare inner and left joins and trace a notification from event to delivery.',
    checkpoint: 'Demo a task moving between board columns. Check dashboard totals against a hand-counted dataset, including a project with no tasks.',
  },
  {
    title: 'Linked lists, locks and audit trails',
    practice: 'Draw pointer changes before reversing a list. Reproduce a transaction conflict with two sessions. Compare fixed and sliding limits for a burst of requests.',
    checkpoint: 'Log actor, action and time for a successful change. Roll back a failed change and verify it leaves no misleading audit entry. Review the mock under a timer.',
  },
  {
    title: 'Queues, concurrency and query plans',
    practice: 'Use a deque to model scheduling. Explain when a mutex is needed. Sketch job ownership, retry limits and recovery after a worker crash.',
    checkpoint: 'Choose one slow EOP report. Capture the query plan before and after an index change on the same data and explain the trade-off.',
  },
  {
    title: 'Binary search and background jobs',
    practice: 'Prove the search interval shrinks on every iteration. Contrast stack and heap allocation. Trace an activity feed update through a delayed worker.',
    checkpoint: 'Queue a notification in Redis, simulate a temporary delivery failure and show a successful retry without sending a duplicate.',
  },
  {
    title: 'Trees, API contracts and test coverage',
    practice: 'Implement breadth-first and depth-first traversals. Specify a stable pagination cursor and show what happens when the client retries a write.',
    checkpoint: 'Add integration tests for tenant isolation, duplicate submissions and empty pages. Run them from a clean database and save the results.',
  },
  {
    title: 'Tree traversal, caching and delivery',
    practice: 'Trace a recursive tree call with a missing child. Design prefix lookup for autocomplete. Compare cache expiry with explicit invalidation after a write.',
    checkpoint: 'Start EOP with Docker Compose. Run migrations and tests in CI. Deliberately fail a test locally and check that the same command catches it.',
  },
  {
    title: 'Heaps, event delivery and deployment',
    practice: 'Maintain a top-k heap and justify its space bound. Trace one event through retries and a dead-letter queue. Explain the cost of at-least-once delivery.',
    checkpoint: 'Deploy or run a staging build. Record the dataset, load, error rate and measured p95. Rehearse a five-minute EOP walkthrough with one bottleneck.',
  },
  {
    title: 'Graph traversal and Heimdall alerts',
    practice: 'Choose BFS or DFS for a dependency graph. Compare sessions and tokens. Draw the path from a synthetic monitoring event to a visible alert.',
    checkpoint: 'Feed Heimdall a small fixture of normal and unusual events. Show a live alert, document its trigger and verify who can view it.',
  },
  {
    title: 'Graph cycles and alert deduplication',
    practice: 'Detect a cycle and explain the visited states. Separate parsing from alert policy with a strategy interface. Design incremental repository synchronization.',
    checkpoint: 'Replay the same Heimdall event twice inside a cooldown and once outside it. Assert the alert count and explain the trade-off in a mock.',
  },
  {
    title: 'Backtracking and RepoTracker sync',
    practice: 'Draw the recursion tree and undo each choice. Compare a stub with an integration test. Explain how to handle a stale distributed cache entry.',
    checkpoint: 'Sync a repository twice without duplicate rows. Test a transient failure and a denied request using fixtures. Document recovery and credential handling.',
  },
  {
    title: 'Greedy choices and a portfolio release',
    practice: 'Find a counterexample to a greedy rule before trusting it. Trace React renders and keyboard navigation. Walk through duplicate checkout requests.',
    checkpoint: 'Release RepoTracker with a setup guide, screenshots and a passing test run. Complete the timed assessment and classify lost time by cause.',
  },
  {
    title: 'Dynamic programming and project stories',
    practice: 'Write the state, transition and base case before coding. Trace backpressure in a stream. Explain chat ordering and reconnection in a design mock.',
    checkpoint: 'Draft one résumé bullet per project using evidence you can show. Check every link and prepare a two-minute explanation of a difficult design decision.',
  },
  {
    title: 'Timed technical interview loop',
    practice: 'Convert a memoized solution to a table. Explain a query plan aloud and design ticket reservations that cannot double-book the same seat.',
    checkpoint: 'Run a full technical loop. Score the rounds, write a STAR story about a real failure and test every portfolio demo from a clean browser.',
  },
  {
    title: 'Weak topics and company-specific practice',
    practice: 'Trace bit masks on small inputs. Review OS scheduling, DNS, HTTP caching and concurrency. Design a dashboard that handles late metrics.',
    checkpoint: 'Pick a live job description, map each requirement to evidence and run a matching mock. Fix the highest-impact gap and add a regression test.',
  },
  {
    title: 'Final full-loop rehearsal',
    practice: 'Re-solve missed problems from memory. Explain consistency, replication and load balancing through a gateway failure. Rehearse one security review.',
    checkpoint: 'Run the final mock under interview conditions. Compare scores with the first loop, list unresolved errors and schedule follow-ups for active applications.',
  },
  {
    title: 'Interview handoff and follow-ups',
    practice: 'Revisit the weakest pattern, rewrite a difficult SQL query and answer CS flashcards aloud. Explain overlapping bookings in a calendar service.',
    checkpoint: 'Freeze nonessential changes. Verify demos, résumé and project notes. Rehearse salary and behavioral answers, then assign a next action to each open application.',
  },
];
