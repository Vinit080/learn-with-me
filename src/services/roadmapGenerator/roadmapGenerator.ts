import { addDaysToIsoDate, getShortWeekdayFromIsoDate, getTodayKolkataIsoDate } from '@/domain/date';
import type {
  ParsedWorkbook,
  PlanDay,
  PlanEdge,
  PlanNode,
  PlanResource,
  PlanTask,
  SqlSchemaColumn,
  TrackType,
} from '@/domain/types/plan';

export type RoadmapRoleId =
  | 'java_sde1'
  | 'backend_automation'
  | 'fullstack_web'
  | 'data_analyst'
  | 'cloud_devops'
  | 'mobile_dev';

export type RoadmapLanguage = 'Java' | 'Python' | 'TypeScript' | 'Kotlin' | 'Swift';

export interface FreeIntegrationLink {
  id: string;
  name: string;
  category: string;
  field: 'Developer' | 'Analyst' | 'Cloud Dev' | 'Mobile' | 'All Fields';
  url: string;
  whyFree: string;
}

export const FREE_INTEGRATIONS: FreeIntegrationLink[] = [
  {
    id: 'res_leetcode',
    name: 'LeetCode Problemset',
    category: 'DSA & Coding Practice',
    field: 'Developer',
    url: 'https://leetcode.com/problemset/',
    whyFree: 'Free tier covers core Blind 75 / NeetCode 150 problems and SQL 50.',
  },
  {
    id: 'res_neetcode',
    name: 'NeetCode Roadmap',
    category: 'Pattern-Ordered DSA',
    field: 'Developer',
    url: 'https://neetcode.io/practice',
    whyFree: 'Free curated 150 pattern list with video walkthroughs.',
  },
  {
    id: 'res_visualgo',
    name: 'VisuAlgo',
    category: 'Algorithm Visualizations',
    field: 'Developer',
    url: 'https://visualgo.net/en',
    whyFree: 'Free step-by-step animations for sorting, trees, heaps, and graphs.',
  },
  {
    id: 'res_devjava',
    name: 'Dev.java & Spring Guides',
    category: 'Java & Spring Boot',
    field: 'Developer',
    url: 'https://dev.java/learn/',
    whyFree: 'Official Oracle Java tutorials and language guides.',
  },
  {
    id: 'res_spring',
    name: 'Spring Official Guides',
    category: 'Java Backend & REST',
    field: 'Developer',
    url: 'https://spring.io/guides',
    whyFree: '15–30 min official hands-on REST, JPA, Security, and Redis guides.',
  },
  {
    id: 'res_realpython',
    name: 'Automate the Boring Stuff / Python Docs',
    category: 'Python & Scripting',
    field: 'Developer',
    url: 'https://automatetheboringstuff.com/',
    whyFree: 'Complete free online book for Python practical automation.',
  },
  {
    id: 'res_playwright',
    name: 'Playwright Official Docs',
    category: 'Test & Browser Automation',
    field: 'Developer',
    url: 'https://playwright.dev/docs/intro',
    whyFree: 'Open-source cross-browser automation and E2E testing guides.',
  },
  {
    id: 'res_mdn',
    name: 'MDN Web Docs & React Learn',
    category: 'Full-Stack Web',
    field: 'Developer',
    url: 'https://developer.mozilla.org/en-US/docs/Learn',
    whyFree: 'Canonical free reference for HTML, CSS, HTTP, DOM, and Web APIs.',
  },
  {
    id: 'res_react',
    name: 'React Official Docs',
    category: 'Frontend UI',
    field: 'Developer',
    url: 'https://react.dev/learn',
    whyFree: 'Interactive official guide with runnable sandboxes.',
  },
  {
    id: 'res_sqlbolt',
    name: 'SQLBolt',
    category: 'Interactive SQL',
    field: 'Analyst',
    url: 'https://sqlbolt.com/',
    whyFree: 'Free interactive browser exercises from SELECT to JOINs & aggregates.',
  },
  {
    id: 'res_kaggle',
    name: 'Kaggle Learn (Python, Pandas, SQL)',
    category: 'Data & Analytics',
    field: 'Analyst',
    url: 'https://www.kaggle.com/learn',
    whyFree: 'Free micro-courses and cloud notebooks with real datasets.',
  },
  {
    id: 'res_mode_sql',
    name: 'Mode SQL Analytics Tutorial',
    category: 'BI & Product Analytics',
    field: 'Analyst',
    url: 'https://mode.com/sql-tutorial/',
    whyFree: 'Free intermediate-to-advanced window functions and funnel SQL guide.',
  },
  {
    id: 'res_docker',
    name: 'Docker Getting Started',
    category: 'Containers',
    field: 'Cloud Dev',
    url: 'https://docs.docker.com/get-started/',
    whyFree: 'Official containerization, Compose, and multi-stage build guide.',
  },
  {
    id: 'res_k8s',
    name: 'Kubernetes Interactive Tutorials',
    category: 'Orchestration',
    field: 'Cloud Dev',
    url: 'https://kubernetes.io/docs/tutorials/',
    whyFree: 'Official pods, deployments, services, and scaling labs.',
  },
  {
    id: 'res_roadmapsh',
    name: 'roadmap.sh',
    category: 'Role & Cloud Maps',
    field: 'Cloud Dev',
    url: 'https://roadmap.sh/',
    whyFree: 'Community-maintained interactive skill trees for DevOps, Backend, Analyst.',
  },
  {
    id: 'res_swift',
    name: 'Apple SwiftUI & Swift.org',
    category: 'iOS / Swift',
    field: 'Mobile',
    url: 'https://developer.apple.com/tutorials/swiftui',
    whyFree: 'Official step-by-step SwiftUI and iOS app architecture tutorials.',
  },
  {
    id: 'res_kotlin',
    name: 'Android Basics with Compose',
    category: 'Android / Kotlin',
    field: 'Mobile',
    url: 'https://developer.android.com/courses/android-basics-compose/course',
    whyFree: 'Free Google official Kotlin + Jetpack Compose curriculum.',
  },
  {
    id: 'res_sdprimer',
    name: 'System Design Primer',
    category: 'Architecture & Scalability',
    field: 'All Fields',
    url: 'https://github.com/donnemartin/system-design-primer',
    whyFree: 'Open-source repository covering caching, sharding, queues, and case studies.',
  },
  {
    id: 'res_tih',
    name: 'Tech Interview Handbook',
    category: 'Resume, Behavioral & Mocks',
    field: 'All Fields',
    url: 'https://www.techinterviewhandbook.org/',
    whyFree: 'Free structured guide for resumes, coding rounds, and STAR stories.',
  },
];

export interface RolePresetSpec {
  id: RoadmapRoleId;
  title: string;
  field: 'Developer' | 'Analyst' | 'Cloud Dev' | 'Mobile';
  defaultLanguage: RoadmapLanguage;
  tagline: string;
  targetRolesLabel: string;
  coreModules: Array<{
    nodeId: string;
    track: TrackType;
    title: string;
    objective: string;
    practiceUrl: string;
    topics: string[];
  }>;
  practicePool: Array<{
    title: string;
    instructions: string;
    difficulty: 'easy' | 'medium' | 'hard';
    taskType: 'dsa_problem' | 'sql_exercise' | 'system_design';
    url: string;
  }>;
  projects: Array<{
    id: string;
    title: string;
    instructions: string;
  }>;
}

export const ROLE_PRESETS: RolePresetSpec[] = [
  {
    id: 'java_sde1',
    title: 'Java SDE-1',
    field: 'Developer',
    defaultLanguage: 'Java',
    tagline: 'DSA patterns, Core Java 21, Spring Boot APIs, PostgreSQL & System Design.',
    targetRolesLabel: 'Java SDE-1, Backend Engineer',
    coreModules: [
      {
        nodeId: 'DSA-01',
        track: 'dsa',
        title: 'Arrays, Hashing & Two Pointers',
        objective: 'Master O(n) hash maps, frequency counters, and sorted pointer invariants.',
        practiceUrl: 'https://neetcode.io/practice',
        topics: ['Two Sum & HashMap Patterns', 'Valid Anagram & Grouping', 'Container With Most Water'],
      },
      {
        nodeId: 'CS-01',
        track: 'cs',
        title: 'Java Core, JVM & Collections',
        objective: 'Deeply understand HashMap internals, concurrency primitives, and GC basics.',
        practiceUrl: 'https://dev.java/learn/',
        topics: ['Collections & Generics', 'HashMap Bucket Resizing', 'Threads, Locks & CompletableFuture'],
      },
      {
        nodeId: 'SQL-01',
        track: 'sql',
        title: 'PostgreSQL Indexing & Joins',
        objective: 'Write analytical queries with CTEs, window functions, and B-Tree index plans.',
        practiceUrl: 'https://sqlbolt.com/',
        topics: ['Filtering & Aggregations', 'Left/Anti Joins', 'Window Functions & EXPLAIN'],
      },
      {
        nodeId: 'SD-01',
        track: 'design',
        title: 'Backend System Design & Caching',
        objective: 'Design rate limiters, idempotent APIs, Redis queues, and relational schemas.',
        practiceUrl: 'https://github.com/donnemartin/system-design-primer',
        topics: ['REST Contracts & Idempotency', 'Redis Cache-Aside & Stampedes', 'Async Queues & DLQs'],
      },
    ],
    practicePool: [
      { title: 'Two Sum (HashMap O(n))', instructions: 'Solve using complement lookup without nested loops.', difficulty: 'easy', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/two-sum/' },
      { title: 'Longest Substring Without Repeating Characters', instructions: 'Use a sliding window map of last seen indices.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' },
      { title: 'Valid Parentheses & Min Stack', instructions: 'Maintain stack invariant cleanly.', difficulty: 'easy', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/valid-parentheses/' },
      { title: 'Course Schedule (Topological Sort)', instructions: 'Detect DAG cycles using Kahn BFS indegree.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/course-schedule/' },
      { title: 'LRU Cache (Doubly Linked List + Map)', instructions: 'Implement O(1) get and put cleanly.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/lru-cache/' },
      { title: 'Merge K Sorted Lists', instructions: 'Use PriorityQueue min-heap in O(N log K).', difficulty: 'hard', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/merge-k-sorted-lists/' },
      { title: 'Active Tasks per Organization (SQL)', instructions: 'Use COUNT + FILTER / GROUP BY on tasks table.', difficulty: 'easy', taskType: 'sql_exercise', url: 'https://sqlbolt.com/' },
      { title: 'Top 3 Assignees by Completed Tasks (Window)', instructions: 'Use DENSE_RANK() OVER (PARTITION BY org_id).', difficulty: 'medium', taskType: 'sql_exercise', url: 'https://mode.com/sql-tutorial/' },
      { title: 'Design Idempotent Payment / Task API', instructions: 'Specify Idempotency-Key table, locks, and retries.', difficulty: 'medium', taskType: 'system_design', url: 'https://github.com/donnemartin/system-design-primer' },
    ],
    projects: [
      { id: 'P01', title: 'Spring Boot / Backend Core API & JWT RBAC', instructions: 'Initialize multi-tenant schema, migrations, and unit/integration tests.' },
      { id: 'P02', title: 'Redis Rate Limiter & Async Job Worker', instructions: 'Add sliding-window limiter + BullMQ/queue retries with DLQ.' },
      { id: 'P03', title: 'Docker Compose, CI Pipeline & Load Benchmarks', instructions: 'Ship GitHub Actions CI + README with measured p95 latency only.' },
    ],
  },
  {
    id: 'backend_automation',
    title: 'Backend Developer + Automation',
    field: 'Developer',
    defaultLanguage: 'Python',
    tagline: 'REST/FastAPI/Spring services, job queues, Playwright/CI automation & SQL.',
    targetRolesLabel: 'Backend Engineer, SDET / Automation Backend',
    coreModules: [
      {
        nodeId: 'DSA-01',
        track: 'dsa',
        title: 'Core Scripting & DSA Patterns',
        objective: 'Solve hashing, graph traversal, and string parsing cleanly.',
        practiceUrl: 'https://leetcode.com/problemset/',
        topics: ['Hash Maps & Deduplication', 'Intervals & Scheduling', 'BFS/DFS Dependency Graphs'],
      },
      {
        nodeId: 'CS-01',
        track: 'cs',
        title: 'HTTP APIs, Queues & Test Automation',
        objective: 'Build resilient APIs paired with Playwright E2E and webhook automation.',
        practiceUrl: 'https://playwright.dev/docs/intro',
        topics: ['FastAPI/REST & Pydantic/Zod', 'Playwright Headless Browser Flows', 'Webhook HMAC & Cron Retries'],
      },
      {
        nodeId: 'SQL-01',
        track: 'sql',
        title: 'PostgreSQL Transactions & Audit Logs',
        objective: 'Ensure idempotent state machines and lock-safe worker queues.',
        practiceUrl: 'https://www.postgresql.org/docs/current/tutorial.html',
        topics: ['SELECT ... FOR UPDATE SKIP LOCKED', 'Audit Trails & Constraints', 'Query Plan Tuning'],
      },
      {
        nodeId: 'SD-01',
        track: 'design',
        title: 'Automation Pipelines & Observability',
        objective: 'Design distributed job runners, backoff policies, and health probes.',
        practiceUrl: 'https://roadmap.sh/backend',
        topics: ['Scheduler & Worker Pools', 'Dead-Letter Handling', 'Structured Logging & Alerts'],
      },
    ],
    practicePool: [
      { title: 'Merge Overlapping Intervals', instructions: 'Sort intervals by start time and merge sweep.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/merge-intervals/' },
      { title: 'Task Scheduler with Cooldown', instructions: 'Greedy/heap scheduling with cooldown constraint.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/task-scheduler/' },
      { title: 'Evaluate Reverse Polish Notation', instructions: 'Stack expression parser.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/evaluate-reverse-polish-notation/' },
      { title: 'Failed Job Retry Funnel (SQL)', instructions: 'Aggregate retry outcomes cleanly.', difficulty: 'medium', taskType: 'sql_exercise', url: 'https://sqlbolt.com/' },
      { title: 'Design Resilient Scraper / Sync Pipeline', instructions: 'Include rate limits, ETag caching, and alerts.', difficulty: 'medium', taskType: 'system_design', url: 'https://github.com/donnemartin/system-design-primer' },
    ],
    projects: [
      { id: 'P01', title: 'Automated API & Webhook Sync Engine', instructions: 'Build service with HMAC verification, idempotency, and pytest/Vitest suite.' },
      { id: 'P02', title: 'Playwright Synthetic Monitor & Alert Bot', instructions: 'Automate critical user flow verification and failure screenshots.' },
      { id: 'P03', title: 'Containerized CI Runner & Metrics Dashboard', instructions: 'Add Dockerized CI workflow + documented runbook.' },
    ],
  },
  {
    id: 'fullstack_web',
    title: 'Full-Stack Web Developer',
    field: 'Developer',
    defaultLanguage: 'TypeScript',
    tagline: 'TypeScript, React, Accessible UI, REST/Postgres Backends & PWA Deployment.',
    targetRolesLabel: 'Full-Stack Engineer, Frontend + Node SDE-1',
    coreModules: [
      {
        nodeId: 'DSA-01',
        track: 'dsa',
        title: 'TypeScript / JS DSA Essentials',
        objective: 'Master arrays, trees, caching, and async concurrency problems.',
        practiceUrl: 'https://leetcode.com/problemset/',
        topics: ['Hash Maps & Sets', 'Tree BFS/DFS & DOM Traversal', 'Debounce, Throttle & Promise Pools'],
      },
      {
        nodeId: 'CS-01',
        track: 'cs',
        title: 'Modern Web, React & Security',
        objective: 'Build accessible semantic interfaces with strict XSS/CSRF defenses.',
        practiceUrl: 'https://react.dev/learn',
        topics: ['Semantic HTML & Accessibility', 'React State, Effects & Memoization', 'CORS, CSP & Auth Sessions'],
      },
      {
        nodeId: 'SQL-01',
        track: 'sql',
        title: 'PostgreSQL for Full-Stack Apps',
        objective: 'Model relational schemas, cursor pagination, and safe parameterized queries.',
        practiceUrl: 'https://sqlbolt.com/',
        topics: ['Foreign Keys & Cascading', 'Keyset Pagination Queries', 'Aggregates & Joins'],
      },
      {
        nodeId: 'SD-01',
        track: 'design',
        title: 'Web Performance & Full-Stack Architecture',
        objective: 'Optimize Core Web Vitals, caching headers, and optimistic UI flows.',
        practiceUrl: 'https://web.dev/learn',
        topics: ['Code Splitting & Asset Budgets', 'CDN & Cache-Control', 'Real-time SSE/WebSockets'],
      },
    ],
    practicePool: [
      { title: 'Group Anagrams', instructions: 'Hash normalized character frequency keys.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/group-anagrams/' },
      { title: 'Binary Tree Level Order Traversal', instructions: 'BFS queue level grouping.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/binary-tree-level-order-traversal/' },
      { title: 'Cursor Pagination SQL Query', instructions: 'Fetch page without slow OFFSET.', difficulty: 'medium', taskType: 'sql_exercise', url: 'https://mode.com/sql-tutorial/' },
      { title: 'Design Collaborative Kanban Board', instructions: 'Cover optimistic updates, conflict resolution, and auth.', difficulty: 'medium', taskType: 'system_design', url: 'https://github.com/donnemartin/system-design-primer' },
    ],
    projects: [
      { id: 'P01', title: 'Full-Stack SaaS Starter (Auth + Postgres)', instructions: 'Typed REST/RPC API + accessible React dashboard.' },
      { id: 'P02', title: 'Real-Time Notifications & Optimistic UI', instructions: 'Add SSE/WebSockets, validation, and Playwright E2E coverage.' },
      { id: 'P03', title: 'Lighthouse Optimization & Cloud Deploy', instructions: 'Measure LCP/INP/CLS and deploy live demo + docs.' },
    ],
  },
  {
    id: 'data_analyst',
    title: 'Data & Product Analyst',
    field: 'Analyst',
    defaultLanguage: 'Python',
    tagline: 'Advanced SQL, Pandas/NumPy, Statistics, A/B Testing & BI Dashboards.',
    targetRolesLabel: 'Data Analyst, Product / Business Analyst',
    coreModules: [
      {
        nodeId: 'SQL-01',
        track: 'sql',
        title: 'SQL Analytics & Window Functions',
        objective: 'Master cohort retention, funnels, rolling averages, and DENSE_RANK.',
        practiceUrl: 'https://mode.com/sql-tutorial/',
        topics: ['GROUP BY & HAVING Mastery', 'CTEs & Self-Joins', 'LAG/LEAD & Cohort Retention SQL'],
      },
      {
        nodeId: 'DSA-01',
        track: 'dsa',
        title: 'Python Pandas & Data Manipulation',
        objective: 'Clean messy datasets, aggregate pivots, and automate reporting scripts.',
        practiceUrl: 'https://www.kaggle.com/learn',
        topics: ['DataFrames, Merge & GroupBy', 'Missing Values & Outlier Detection', 'Matplotlib / Seaborn Visuals'],
      },
      {
        nodeId: 'CS-01',
        track: 'cs',
        title: 'Statistics, Probability & Experimentation',
        objective: 'Design valid A/B tests, compute p-values, power, and avoid Simpson paradox.',
        practiceUrl: 'https://www.kaggle.com/learn',
        topics: ['Distributions & Confidence Intervals', 'Hypothesis Testing & Sample Size', 'Funnel & North-Star Metrics'],
      },
      {
        nodeId: 'SD-01',
        track: 'design',
        title: 'Metric Frameworks & Executive Case Studies',
        objective: 'Diagnose root causes of KPI drops cleanly in product interviews.',
        practiceUrl: 'https://www.techinterviewhandbook.org/',
        topics: ['Root-Cause Metric Trees', 'Dashboard Design Best Practices', 'Product Case Walkthroughs'],
      },
    ],
    practicePool: [
      { title: 'Monthly Retention Cohort (SQL)', instructions: 'Compute Day-1 / Day-7 retention using CTEs.', difficulty: 'medium', taskType: 'sql_exercise', url: 'https://mode.com/sql-tutorial/' },
      { title: '7-Day Moving Average Revenue (SQL)', instructions: 'Use ROWS BETWEEN 6 PRECEDING AND CURRENT ROW.', difficulty: 'medium', taskType: 'sql_exercise', url: 'https://sqlbolt.com/' },
      { title: 'Detect Duplicate Accounts & Cleaning (Python)', instructions: 'Write clean O(n) deduplication pipeline.', difficulty: 'easy', taskType: 'dsa_problem', url: 'https://www.kaggle.com/learn' },
      { title: 'Diagnose 15% Checkout Drop Case Study', instructions: 'Structure funnel segmentation by platform, region, and latency.', difficulty: 'medium', taskType: 'system_design', url: 'https://www.techinterviewhandbook.org/' },
    ],
    projects: [
      { id: 'P01', title: 'E-Commerce Funnel & Cohort SQL Workbook', instructions: 'Analyze real public Kaggle dataset using reproducible PostgreSQL queries.' },
      { id: 'P02', title: 'A/B Test Statistical Analyzer Notebook', instructions: 'Build hypothesis testing calculator + visualizations in Python.' },
      { id: 'P03', title: 'Interactive KPI Storyboard & Executive Brief', instructions: 'Publish clean portfolio case study with real insights only.' },
    ],
  },
  {
    id: 'cloud_devops',
    title: 'Cloud & DevOps Engineer',
    field: 'Cloud Dev',
    defaultLanguage: 'Python',
    tagline: 'Linux, Networking, Docker, Kubernetes, Terraform IaC, CI/CD & Observability.',
    targetRolesLabel: 'Cloud Engineer, DevOps / SRE Fresher',
    coreModules: [
      {
        nodeId: 'CS-01',
        track: 'cs',
        title: 'Linux, Networking & Shell Automation',
        objective: 'Master processes, systemd, DNS, TLS, TCP debugging, and Bash/Python CLI.',
        practiceUrl: 'https://roadmap.sh/devops',
        topics: ['Linux Permissions, cgroups & Signals', 'DNS, TLS, Load Balancers & Ports', 'Python/Bash Automation Scripts'],
      },
      {
        nodeId: 'SD-01',
        track: 'design',
        title: 'Docker, Kubernetes & Terraform IaC',
        objective: 'Package multi-stage images, orchestrate workloads, and write declarative IaC.',
        practiceUrl: 'https://kubernetes.io/docs/tutorials/',
        topics: ['Multi-Stage Dockerfiles & Non-Root', 'K8s Pods, Services, Ingress & HPA', 'Terraform Modules & Remote State'],
      },
      {
        nodeId: 'DSA-01',
        track: 'dsa',
        title: 'Automation Scripting & Log Parsing',
        objective: 'Write reliable Python/Go utilities for log parsing, retries, and API health.',
        practiceUrl: 'https://automatetheboringstuff.com/',
        topics: ['Log Stream Parsing & Counters', 'Concurrent Health Checkers', 'JSON/YAML Config Validators'],
      },
      {
        nodeId: 'SQL-01',
        track: 'sql',
        title: 'Telemetry & Operational SQL Queries',
        objective: 'Query audit logs, SLA latencies, and incident timelines efficiently.',
        practiceUrl: 'https://sqlbolt.com/',
        topics: ['Time-Bucket Latency Queries', 'Error Rate Filtering', 'Incident Correlation Joins'],
      },
    ],
    practicePool: [
      { title: 'Parse Access Logs Top-K IPs', instructions: 'Use heap/counter in O(n log k).', difficulty: 'easy', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/top-k-frequent-elements/' },
      { title: 'SLA Breach Window Report (SQL)', instructions: 'Query incidents exceeding latency threshold.', difficulty: 'medium', taskType: 'sql_exercise', url: 'https://sqlbolt.com/' },
      { title: 'Design Zero-Downtime Blue/Green Deployment', instructions: 'Cover health probes, rollback triggers, and DB migration safety.', difficulty: 'medium', taskType: 'system_design', url: 'https://roadmap.sh/devops' },
    ],
    projects: [
      { id: 'P01', title: 'Multi-Stage Containerized Microservice Stack', instructions: 'Ship non-root containers + healthchecks + Compose dev setup.' },
      { id: 'P02', title: 'GitHub Actions CI/CD + Terraform Provisioning', instructions: 'Automate lint/test/build/security scan and declarative infra definitions.' },
      { id: 'P03', title: 'Prometheus/Grafana Observability Runbook', instructions: 'Define golden signals, alert rules, and measured load test proof.' },
    ],
  },
  {
    id: 'mobile_dev',
    title: 'Mobile App Developer (Swift / Kotlin)',
    field: 'Mobile',
    defaultLanguage: 'Kotlin',
    tagline: 'SwiftUI / Jetpack Compose, Offline Persistence, Networking & Store Architecture.',
    targetRolesLabel: 'iOS Developer (Swift), Android Developer (Kotlin)',
    coreModules: [
      {
        nodeId: 'DSA-01',
        track: 'dsa',
        title: 'Mobile DSA & State Structures',
        objective: 'Master lists, trees, LRU image caches, and graph navigation cleanly.',
        practiceUrl: 'https://leetcode.com/problemset/',
        topics: ['Sliding Window & Pagination Lists', 'LRU Memory Cache', 'Tree/Navigation Stacks'],
      },
      {
        nodeId: 'CS-01',
        track: 'cs',
        title: 'Declarative UI, Lifecycle & Concurrency',
        objective: 'Understand SwiftUI/Compose recomposition, Swift async/await, and Kotlin Coroutines.',
        practiceUrl: 'https://developer.android.com/courses/android-basics-compose/course',
        topics: ['Unidirectional Data Flow (MVVM)', 'Coroutines / Swift Concurrency', 'Offline-First Sync & Memory Leaks'],
      },
      {
        nodeId: 'SQL-01',
        track: 'sql',
        title: 'SQLite / Room / SwiftData Queries',
        objective: 'Model offline tables, migrations, and indexed local search.',
        practiceUrl: 'https://sqlbolt.com/',
        topics: ['Relational Offline Cache Schema', 'FTS / Filtered Feed Queries', 'Migration Safety'],
      },
      {
        nodeId: 'SD-01',
        track: 'design',
        title: 'Mobile System Design',
        objective: 'Design offline feeds, image preloading, push notifications, and battery-safe sync.',
        practiceUrl: 'https://github.com/donnemartin/system-design-primer',
        topics: ['Offline-First Feed Architecture', 'Auth Token Refresh Flows', 'Crash Monitoring & Releases'],
      },
    ],
    practicePool: [
      { title: 'LRU Image Cache', instructions: 'Implement thread-safe O(1) eviction cache.', difficulty: 'medium', taskType: 'dsa_problem', url: 'https://leetcode.com/problems/lru-cache/' },
      { title: 'Offline Sync Queue SQL Query', instructions: 'Order pending mutations by priority and timestamp.', difficulty: 'easy', taskType: 'sql_exercise', url: 'https://sqlbolt.com/' },
      { title: 'Design Offline-First Mobile News Feed', instructions: 'Cover pagination, image caching, and background refresh.', difficulty: 'medium', taskType: 'system_design', url: 'https://github.com/donnemartin/system-design-primer' },
    ],
    projects: [
      { id: 'P01', title: 'Offline-First Task & Habit Tracker App', instructions: 'SwiftUI/Compose UI + local SQLite/Room persistence + unit tests.' },
      { id: 'P02', title: 'REST Client with Pagination & Token Refresh', instructions: 'Handle offline banners, retries, and clean error states.' },
      { id: 'P03', title: 'UI Snapshot Tests & Performance Profile', instructions: 'Verify 60fps scrolling and publish architecture README.' },
    ],
  },
];

export interface GenerateRoadmapOptions {
  roleId: RoadmapRoleId;
  language: RoadmapLanguage;
  startDate?: string;
  durationDays: 60 | 90 | 134 | 180;
  dailyHours: 2 | 4 | 6;
  targetCtcLpa: number;
}

export function generateRoleRoadmapWorkbook(opts: GenerateRoadmapOptions): ParsedWorkbook {
  const preset = ROLE_PRESETS.find((r) => r.id === opts.roleId) ?? ROLE_PRESETS[0]!;
  const startDate = opts.startDate?.trim() || getTodayKolkataIsoDate();
  const durationDays = opts.durationDays;
  const endDate = addDaysToIsoDate(startDate, durationDays - 1);
  const planId = `${preset.id}-${opts.language.toLowerCase()}-${durationDays}d`;

  const resources: PlanResource[] = FREE_INTEGRATIONS.map((f) => ({
    plan_id: planId,
    resource_id: f.id,
    title: f.name,
    url: f.url,
    type: f.category,
  }));

  const nodes: PlanNode[] = preset.coreModules.map((mod, idx) => ({
    plan_id: planId,
    node_id: mod.nodeId,
    parent_id: null,
    track: mod.track,
    kind: 'module',
    title: `${mod.title} (${opts.language})`,
    lesson_outline: mod.topics.join(' · '),
    objective: mod.objective,
    resource_ids: ['res_leetcode', 'res_tih'],
    sort_order: idx + 1,
    start_date: startDate,
    due_date: endDate,
  }));

  // Add Projects & Career track nodes cleanly
  nodes.push(
    {
      plan_id: planId,
      node_id: 'PROJ-01',
      parent_id: null,
      track: 'projects',
      kind: 'project',
      title: `${preset.title} Portfolio Projects`,
      lesson_outline: preset.projects.map((p) => p.title).join(' · '),
      objective: 'Ship verifiable production-grade projects with tests and READMEs.',
      resource_ids: ['res_sdprimer'],
      sort_order: nodes.length + 1,
      start_date: startDate,
      due_date: endDate,
    },
    {
      plan_id: planId,
      node_id: 'CAREER-01',
      parent_id: null,
      track: 'career',
      kind: 'milestone',
      title: 'Mock Interviews & Applications',
      lesson_outline: 'Bi-weekly mocks, referrals & targeted applications',
      objective: `Crack ${preset.title} interviews with ₹${opts.targetCtcLpa} LPA+ benchmark.`,
      resource_ids: ['res_tih'],
      sort_order: nodes.length + 2,
      start_date: startDate,
      due_date: endDate,
    },
  );

  const edges: PlanEdge[] = [];
  for (let i = 1; i < preset.coreModules.length; i++) {
    edges.push({
      plan_id: planId,
      edge_id: `E${i}`,
      from_node_id: preset.coreModules[i - 1]!.nodeId,
      to_node_id: preset.coreModules[i]!.nodeId,
      relationship: 'recommended',
    });
  }
  edges.push({
    plan_id: planId,
    edge_id: `E_PROJ`,
    from_node_id: preset.coreModules[0]!.nodeId,
    to_node_id: 'PROJ-01',
    relationship: 'recommended',
  });

  const tasks: PlanTask[] = [];
  const days: PlanDay[] = [];

  // Map CS lessons from Ascend's authored catalog so LearnPage links immediately!
  let csCounter = 0;
  let dsaCounter = 0;
  let sqlCounter = 0;
  let sdCounter = 0;
  let mockCounter = 0;

  let totalDsaTarget = 0;
  let totalSqlTarget = 0;
  let totalAppTarget = 0;
  let totalDesignCount = 0;
  let totalMockCount = 0;

  for (let dIdx = 0; dIdx < durationDays; dIdx++) {
    const date = addDaysToIsoDate(startDate, dIdx);
    const weekday = getShortWeekdayFromIsoDate(date);
    const weekNo = Math.floor(dIdx / 7) + 1;
    const isSunday = weekday === 'Sun';
    const isSaturday = weekday === 'Sat';
    const phase =
      dIdx < Math.floor(durationDays * 0.35)
        ? 'Phase 1 · Foundations'
        : dIdx < Math.floor(durationDays * 0.75)
          ? 'Phase 2 · Core Build & Depth'
          : 'Phase 3 · Interview Sprint';

    const dayDsaTarget = isSunday ? 0 : opts.dailyHours >= 4 ? 2 : 1;
    const daySqlTarget = isSunday ? 0 : dIdx % 2 === 0 ? 1 : 0;
    const dayAppTarget = isSunday || dIdx < Math.floor(durationDays * 0.35) ? 0 : 2;

    totalDsaTarget += dayDsaTarget;
    totalSqlTarget += daySqlTarget;
    totalAppTarget += dayAppTarget;

    if (!isSunday) {
      // Schedule DSA/SQL practice problems for this day
      for (let k = 0; k < dayDsaTarget; k++) {
        const poolItem =
          preset.practicePool.filter((p) => p.taskType === 'dsa_problem')[
            dsaCounter % Math.max(1, preset.practicePool.filter((p) => p.taskType === 'dsa_problem').length)
          ] ?? preset.practicePool[0]!;
        dsaCounter += 1;
        const idNum = String(dsaCounter).padStart(3, '0');
        tasks.push({
          plan_id: planId,
          task_id: `D${idNum}`,
          node_id: preset.coreModules.find((m) => m.track === 'dsa')?.nodeId ?? preset.coreModules[0]!.nodeId,
          task_type: 'dsa_problem',
          scheduled_date: date,
          due_date: date,
          title: `${poolItem.title} [${opts.language}]`,
          instructions: `${poolItem.instructions} Language: ${opts.language}.`,
          difficulty: poolItem.difficulty,
          estimated_minutes: 35,
          practice_url: poolItem.url,
          resource_ids: ['res_leetcode', 'res_neetcode'],
          completion_criteria: `Solved cleanly in ${opts.language} with time/space notes.`,
          workspace_type: 'code',
          notes: '',
        });
      }

      if (daySqlTarget > 0) {
        const sqlPool = preset.practicePool.filter((p) => p.taskType === 'sql_exercise');
        const sqlItem = sqlPool[sqlCounter % Math.max(1, sqlPool.length)] ?? preset.practicePool[0]!;
        sqlCounter += 1;
        tasks.push({
          plan_id: planId,
          task_id: `S${String(sqlCounter).padStart(3, '0')}`,
          node_id: preset.coreModules.find((m) => m.track === 'sql')?.nodeId ?? preset.coreModules[0]!.nodeId,
          task_type: 'sql_exercise',
          scheduled_date: date,
          due_date: date,
          title: sqlItem.title,
          instructions: sqlItem.instructions,
          difficulty: sqlItem.difficulty,
          estimated_minutes: 25,
          practice_url: sqlItem.url,
          resource_ids: ['res_sqlbolt', 'res_mode_sql'],
          completion_criteria: 'Query verified in Ascend SQL sandbox or SQLBolt.',
          workspace_type: 'sql',
          notes: '',
        });
      }

      // Pair with an authored CS lesson (cycle CS01..CS20 cleanly!)
      if (csCounter < 120) {
        const wIdx = Math.floor(csCounter / 6) + 1;
        const lIdx = (csCounter % 6) + 1;
        const csId = `CS${String(wIdx).padStart(2, '0')}-${lIdx}`;
        csCounter += 1;
        const mod = preset.coreModules.find((m) => m.track === 'cs') ?? preset.coreModules[0]!;
        tasks.push({
          plan_id: planId,
          task_id: csId,
          node_id: mod.nodeId,
          task_type: 'cs_lesson',
          scheduled_date: date,
          due_date: date,
          title: `${mod.topics[(csCounter - 1) % mod.topics.length]} (${csId})`,
          instructions: `Study lesson ${csId}, trace worked code, and pass active recall checks.`,
          difficulty: 'easy',
          estimated_minutes: 25,
          practice_url: mod.practiceUrl,
          resource_ids: ['res_devjava'],
          completion_criteria: 'Active recall quiz completed.',
          workspace_type: 'lesson',
          notes: '',
        });
      }

      // Every 7th day (Saturday): System design + Mock schedule
      if (isSaturday) {
        sdCounter += 1;
        if (sdCounter <= 20) {
          totalDesignCount += 1;
          const sdId = `SD${String(sdCounter).padStart(2, '0')}`;
          const sdMod = preset.coreModules.find((m) => m.track === 'design') ?? preset.coreModules[0]!;
          tasks.push({
            plan_id: planId,
            task_id: sdId,
            node_id: sdMod.nodeId,
            task_type: 'system_design',
            scheduled_date: date,
            due_date: date,
            title: `${sdMod.topics[(sdCounter - 1) % sdMod.topics.length]} (${sdId})`,
            instructions: 'Outline APIs, schema, capacity estimates, and 2 failure modes.',
            difficulty: 'medium',
            estimated_minutes: 45,
            practice_url: sdMod.practiceUrl,
            resource_ids: ['res_sdprimer'],
            completion_criteria: 'Architecture diagram & trade-offs documented.',
            workspace_type: 'diagram',
            notes: '',
          });
        }
        if (weekNo % 2 === 0 && mockCounter < 16) {
          mockCounter += 1;
          totalMockCount += 1;
          tasks.push({
            plan_id: planId,
            task_id: `M${String(mockCounter).padStart(2, '0')}`,
            node_id: 'CAREER-01',
            task_type: 'mock_interview',
            scheduled_date: date,
            due_date: date,
            title: `${preset.title} Timed Mock #${mockCounter}`,
            instructions: 'Run 45m mock timer in Career -> Mocks and log honest rubric scores.',
            difficulty: 'medium',
            estimated_minutes: 60,
            practice_url: 'https://interviewing.io/',
            resource_ids: ['res_tih'],
            completion_criteria: 'Rubric scored with concrete next actions.',
            workspace_type: 'mock',
            notes: '',
          });
        }
      }
    }

    days.push({
      plan_id: planId,
      date,
      weekday,
      week_no: weekNo,
      phase,
      planned_hours: isSunday ? 1.5 : opts.dailyHours,
      dsa_target: dayDsaTarget,
      sql_target: daySqlTarget,
      application_target: dayAppTarget,
      dsa_block: isSunday
        ? 'Rest & Light Flashcard Review'
        : `${dayDsaTarget} ${opts.language} Problem(s) · ${preset.coreModules[0]!.title}`,
      dsa_assignment: isSunday ? 'Spaced Revision Queue' : `${opts.language} timed solve + complexity notes`,
      cs_sql_block: isSunday ? 'Review weak notes only' : `${preset.coreModules[1]?.title ?? 'Core'} + SQL`,
      project_block: isSunday ? 'Off' : preset.projects[Math.min(preset.projects.length - 1, Math.floor((dIdx / durationDays) * preset.projects.length))]!.title,
      college_gym_rest: isSunday ? 'Full rest & recharge' : 'Health / Break buffer',
      evening_action: dayAppTarget > 0 ? `Send ${dayAppTarget} targeted applications` : '10m spaced review',
      day_type: isSunday ? 'light_review' : 'study',
    });
  }

  // Spread project milestones evenly across the timeline
  preset.projects.forEach((proj, idx) => {
    const startOffset = Math.floor((idx / preset.projects.length) * (durationDays - 5));
    const endOffset = Math.min(
      durationDays - 1,
      Math.floor(((idx + 1) / preset.projects.length) * durationDays) - 1,
    );
    tasks.push({
      plan_id: planId,
      task_id: proj.id,
      node_id: 'PROJ-01',
      task_type: 'project_milestone',
      scheduled_date: addDaysToIsoDate(startDate, startOffset),
      due_date: addDaysToIsoDate(startDate, Math.max(startOffset, endOffset)),
      title: proj.title,
      instructions: proj.instructions,
      difficulty: 'medium',
      estimated_minutes: 120,
      practice_url: null,
      resource_ids: ['res_sdprimer'],
      completion_criteria: 'Affirm milestone with test results & GitHub URL.',
      workspace_type: 'project',
      notes: '',
    });
  });

  const sqlSchema: SqlSchemaColumn[] = [
    { plan_id: planId, table_name: 'organizations', column_name: 'id', type: 'INTEGER' },
    { plan_id: planId, table_name: 'organizations', column_name: 'name', type: 'TEXT' },
    { plan_id: planId, table_name: 'users', column_name: 'id', type: 'INTEGER' },
    { plan_id: planId, table_name: 'users', column_name: 'org_id', type: 'INTEGER' },
    { plan_id: planId, table_name: 'users', column_name: 'email', type: 'TEXT' },
    { plan_id: planId, table_name: 'tasks', column_name: 'id', type: 'INTEGER' },
    { plan_id: planId, table_name: 'tasks', column_name: 'org_id', type: 'INTEGER' },
    { plan_id: planId, table_name: 'tasks', column_name: 'status', type: 'TEXT' },
  ];

  return {
    meta: {
      schema_version: '1.0.0',
      plan_id: planId,
      plan_title: `${preset.title} · ${opts.language} (${durationDays}d)`,
      start_date: startDate,
      end_date: endDate,
      target_ctc_lpa: opts.targetCtcLpa,
      target_roles: preset.targetRolesLabel,
      dsa_language: opts.language,
      time_zone: 'Asia/Kolkata',
      days_count: days.length,
      dsa_target: totalDsaTarget,
      sql_target: totalSqlTarget,
      system_design_target: totalDesignCount,
      application_target: totalAppTarget,
      mock_target: totalMockCount,
      project_milestone_target: preset.projects.length,
      import_mode: 'upsert',
      revision_offsets_days: [1, 7, 21],
    },
    days,
    nodes,
    edges,
    tasks,
    resources,
    sqlSchema,
    schemaDocs: [],
    fingerprint: `generated-${planId}-${startDate}-${durationDays}`,
  };
}
