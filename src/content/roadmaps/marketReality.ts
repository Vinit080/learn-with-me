import type { RoadmapRoleId } from '@/services/roadmapGenerator/roadmapGenerator';

export interface RoleMarketProfile {
  roleId: RoadmapRoleId;
  roleTitle: string;
  field: 'Developer' | 'Analyst' | 'Cloud Dev' | 'Mobile';
  indiaFresherCtcBand: string;
  currentMarketSituation: string;
  aiEraShift: string;
  rejectionTraps: string[];
  hiringLoopRounds: string[];
  nonNegotiableSkills: string[];
  sixMonthPhases: Array<{
    monthRange: string;
    title: string;
    focus: string;
    exitGate: string;
  }>;
  freeSuiteLinks: Array<{
    label: string;
    category: string;
    url: string;
    howToUse: string;
  }>;
}

export const ROLE_MARKET_PROFILES: Record<RoadmapRoleId, RoleMarketProfile> = {
  java_sde1: {
    roleId: 'java_sde1',
    roleTitle: 'Java SDE-1',
    field: 'Developer',
    indiaFresherCtcBand: '₹8 – 18 LPA (Product startups & mid-tier MNCs) · ₹18 – 30+ LPA (Top product)',
    currentMarketSituation:
      'Entry-level hiring in 2026–2027 rewards candidates who combine strong DSA problem-solving speed with real backend production fundamentals (transactions, SQL indexing, Redis caching, concurrency, and automated testing). Pure syntax knowledge or generic Spring CRUD tutorials no longer clear resume screens.',
    aiEraShift:
      'AI coding tools commoditized boilerplate REST controllers. Interviewers now probe debugging under failure, race conditions, N+1 SQL bottlenecks, memory/GC behavior, and clean OO machine coding without IDE crutch.',
    rejectionTraps: [
      'Submitting Todo/E-commerce CRUD clones with zero integration tests, no indexing rationale, and no concurrency handling.',
      'Failing OAs due to slow implementation on Graphs, Sliding Window, Heaps, or DP.',
      'Claiming synthetic benchmark metrics ("10k RPS") you cannot explain or reproduce.',
    ],
    hiringLoopRounds: [
      'Round 1 — Timed Online Assessment (2–3 Medium/Hard DSA + 1–2 SQL/CS MCQs in 90 min)',
      'Round 2 — DSA + Complexity Deep-Dive (Live coding in Java, trace edge cases aloud)',
      'Round 3 — Low-Level Design / Machine Coding (90m clean SOLID OOP: Rate Limiter, Splitwise, Parking Lot, Cache)',
      'Round 4 — Backend & System Deep-Dive (Java concurrency, DB transactions, project architecture trade-offs)',
    ],
    nonNegotiableSkills: [
      '180+ DSA problems solved cleanly across Hashing, Trees, Graphs, Heaps, DP & Machine Coding',
      'PostgreSQL query plans (EXPLAIN ANALYZE), ACID isolation anomalies, and composite B-Tree indexing',
      'Java 21 memory model, collections internals, ExecutorService / Virtual Threads, transactional outbox & idempotency',
    ],
    sixMonthPhases: [
      { monthRange: 'Month 1 (Days 1–30)', title: 'Core Java + Hashing/Window + SQL Foundations', focus: 'Arrays, Two Pointers, Sliding Window, Java Collections internals, PostgreSQL joins.', exitGate: '35+ DSA solved cleanly + SQL filters/joins fluent.' },
      { monthRange: 'Month 2 (Days 31–60)', title: 'Stacks, Binary Search, Trees & Backend Core', focus: 'Monotonic stack, binary search on answer, BST/Trie, Spring REST + RBAC + DB schema.', exitGate: 'Project 1 core API + migrations passing tests.' },
      { monthRange: 'Month 3 (Days 61–90)', title: 'Graphs, Heaps, Caching & Testcontainers', focus: 'BFS/DFS/Topo/Union-Find, Heaps/Intervals, Redis rate limits, async queues.', exitGate: '95+ DSA + Project 1 CI & integration tests green.' },
      { monthRange: 'Month 4 (Days 91–120)', title: 'Dynamic Programming & Distributed Reliability', focus: '1D/Grid/Knapsack DP, Transactional Outbox, Idempotency, Lock-safe workers.', exitGate: '130+ DSA + Project 2 event/cache engine live.' },
      { monthRange: 'Month 5 (Days 121–150)', title: 'LLD Machine Coding + HLD System Design', focus: 'SOLID machine coding rounds, HLD scalability cases, JVM tuning, mocks 1–6.', exitGate: '3 clean LLD implementations + HLD rubrics.' },
      { monthRange: 'Month 6 (Days 151–180)', title: 'Hard Sprint, Referrals & Application Blitz', focus: 'Company-tagged Medium/Hard timed sets, targeted outreach, portfolio freeze, mocks 7–12.', exitGate: 'Full portfolio + mock averages trending >= 8/10.' },
    ],
    freeSuiteLinks: [
      { label: 'NeetCode 150', category: 'DSA Pattern Track', url: 'https://neetcode.io/practice', howToUse: 'Follow pattern order strictly instead of random problems.' },
      { label: 'Dev.java Official Learn', category: 'Java 21 Deep Dive', url: 'https://dev.java/learn/', howToUse: 'Study Generics, Collections, Virtual Threads & GC notes.' },
      { label: 'Spring Official Guides', category: 'Backend Execution', url: 'https://spring.io/guides', howToUse: 'Build REST, Data JPA, Security, and Redis modules cleanly.' },
      { label: 'PostgreSQL Tutorial', category: 'Database Depth', url: 'https://www.postgresql.org/docs/current/tutorial.html', howToUse: 'Verify window functions, CTEs, and EXPLAIN plans.' },
      { label: 'System Design Primer', category: 'Architecture', url: 'https://github.com/donnemartin/system-design-primer', howToUse: 'Drill caching, queues, sharding, and failure trade-offs.' },
    ],
  },
  backend_automation: {
    roleId: 'backend_automation',
    roleTitle: 'Backend Developer + Automation',
    field: 'Developer',
    indiaFresherCtcBand: '₹7 – 16 LPA (Backend/Platform/SDET) · ₹16 – 24 LPA (High-growth SaaS)',
    currentMarketSituation:
      'Teams increasingly hire engineers who own BOTH backend APIs/workers AND automated reliability pipelines (Playwright E2E, CI test infrastructure, synthetic monitors, webhook resilience). Writing code without automated verification is an instant signal of junior liability.',
    aiEraShift:
      'Generating flaky scripts with AI is trivial; companies pay for deterministic test architecture, idempotent retry queues, webhook HMAC security, chaos resilience, and fast CI pipelines.',
    rejectionTraps: [
      'Writing Playwright/Selenium scripts full of hard sleeps (`waitForTimeout`) instead of web-first assertions.',
      'Building cron/queue workers that double-charge or corrupt state on network retries.',
      'Ignoring database lock contention (`FOR UPDATE SKIP LOCKED`) in job runners.',
    ],
    hiringLoopRounds: [
      'Round 1 — Practical Coding + String/Graph/Scheduling Problem + SQL Queries',
      'Round 2 — API Design + Automation Architecture (design a reliable test runner / webhook pipeline)',
      'Round 3 — Live Debugging & Flaky Test Diagnosis + E2E Best Practices',
      'Round 4 — CI/CD, Observability & Behavioral Engineering Ownership',
    ],
    nonNegotiableSkills: [
      'Resilient APIs (FastAPI/Node/Java) with Zod/Pydantic validation, idempotency keys & HMAC signatures',
      'Deterministic Playwright E2E + supertest/pytest integration suites with zero flaky sleeps',
      'Queue workers, dead-letter queues, exponential backoff with jitter & SQL lock safety',
    ],
    sixMonthPhases: [
      { monthRange: 'Month 1 (Days 1–30)', title: 'Language Mastery, HTTP & SQL', focus: 'Hashing, strings, parsing, REST status codes, SQL joins & constraints.', exitGate: '35 problems + core API service tested.' },
      { monthRange: 'Month 2 (Days 31–60)', title: 'Playwright Automation & Contract Testing', focus: 'Selectors, network interception, fixtures, OpenAPI schema validation.', exitGate: 'Zero-flake Playwright suite running in CI.' },
      { monthRange: 'Month 3 (Days 61–90)', title: 'Queues, Cron, Retries & Locks', focus: 'Redis streams/queues, SKIP LOCKED workers, DLQs, graphs/heaps.', exitGate: 'Project 1 webhook + worker pipeline green.' },
      { monthRange: 'Month 4 (Days 91–120)', title: 'Chaos, Synthetic Monitors & Docker CI', focus: 'GitHub Actions matrix, trace artifacts, circuit breakers, DP.', exitGate: 'Synthetic monitoring bot + alert routing.' },
      { monthRange: 'Month 5 (Days 121–150)', title: 'System Design & Performance Automation', focus: 'k6 load tests, distributed schedulers, mocks 1–6.', exitGate: 'Load test report + architecture docs.' },
      { monthRange: 'Month 6 (Days 151–180)', title: 'Interview Sprint & Portfolio Polish', focus: 'Timed coding + debugging drills + targeted applications.', exitGate: '3 verified repos + 12 completed mocks.' },
    ],
    freeSuiteLinks: [
      { label: 'Playwright Docs', category: 'Automation Core', url: 'https://playwright.dev/docs/intro', howToUse: 'Master locators, trace viewer, network mocking, and CI sharding.' },
      { label: 'Automate the Boring Stuff', category: 'Python Automation', url: 'https://automatetheboringstuff.com/', howToUse: 'Solidify file, regex, HTTP, and scheduling automation.' },
      { label: 'LeetCode Problemset', category: 'Coding Interviews', url: 'https://leetcode.com/problemset/', howToUse: 'Focus on intervals, task scheduling, graphs, and parsing.' },
      { label: 'PostgreSQL Docs', category: 'Lock-Safe Queues', url: 'https://www.postgresql.org/docs/current/tutorial.html', howToUse: 'Learn SKIP LOCKED, indexes, and transactional isolation.' },
      { label: 'Postman Learning Center', category: 'API Testing', url: 'https://learning.postman.com/', howToUse: 'Structure automated contract checks cleanly.' },
    ],
  },
  fullstack_web: {
    roleId: 'fullstack_web',
    roleTitle: 'Full-Stack Web Developer',
    field: 'Developer',
    indiaFresherCtcBand: '₹7 – 16 LPA (SaaS startups) · ₹16 – 28 LPA (Product engineering)',
    currentMarketSituation:
      'Thousands of applicants know basic React hooks. Hiring managers filter sharply on TypeScript rigor, web accessibility, real security (XSS/CSRF/auth cookies), Postgres schema modeling, and Core Web Vitals performance.',
    aiEraShift:
      'Anyone can prompt an LLM for a Tailwind landing page. Standing out requires clean state architecture, zero layout shift, offline/optimistic resilience, and full-stack end-to-end ownership.',
    rejectionTraps: [
      'Storing JWTs casually in `localStorage` vulnerable to XSS or missing backend RBAC checks.',
      'Rendering raw Markdown/HTML with `dangerouslySetInnerHTML` without DOMPurify sanitization.',
      'Using OFFSET pagination on growing tables or ignoring N+1 backend queries.',
    ],
    hiringLoopRounds: [
      'Round 1 — JS/TS Machine Coding + Medium DSA (Trees, Hashing, Promises/Debounce)',
      'Round 2 — Live React/Web UI Build (accessible form, filtering, debounced search, optimistic state)',
      'Round 3 — Backend API + PostgreSQL Schema + Security Review',
      'Round 4 — Full-Stack Architecture & Behavioral Deep-Dive',
    ],
    nonNegotiableSkills: [
      'Strict TypeScript, React 19 patterns, accessibility (ARIA, focus, keyboard) & semantic HTML',
      'PostgreSQL schema design, cursor pagination, REST contracts & secure session auth',
      'End-to-end Playwright tests, bundle optimization & Core Web Vitals diagnostics',
    ],
    sixMonthPhases: [
      { monthRange: 'Month 1 (Days 1–30)', title: 'TS/JS Internals, Web Standards & DSA Base', focus: 'Closures, event loop, semantic HTML/CSS, arrays/hashing.', exitGate: '35 problems + accessible interactive UI widgets.' },
      { monthRange: 'Month 2 (Days 31–60)', title: 'React Architecture, State & SQL Foundations', focus: 'Custom hooks, forms validation, Postgres joins & cursor pagination.', exitGate: 'Typed API + relational DB starter.' },
      { monthRange: 'Month 3 (Days 61–90)', title: 'Security, Auth & Graphs/Trees', focus: 'HttpOnly cookies, CSRF, XSS CSP/DOMPurify, tree/graph traversal.', exitGate: 'Project 1 multi-tenant SaaS MVP green.' },
      { monthRange: 'Month 4 (Days 91–120)', title: 'Real-Time, Offline PWA & DP', focus: 'SSE/WebSockets, IndexedDB optimistic updates, DP & heaps.', exitGate: 'Project 2 real-time board + Playwright E2E.' },
      { monthRange: 'Month 5 (Days 121–150)', title: 'Performance, CWV & Web System Design', focus: 'Bundle splitting, LCP/INP tuning, CDN caching, mocks 1–6.', exitGate: 'Lighthouse > 95 verified locally.' },
      { monthRange: 'Month 6 (Days 151–180)', title: 'Full-Stack Timed Mocks & Hiring Blitz', focus: 'Live UI machine coding + backend design + referrals.', exitGate: 'Live deployed portfolio + 12 mocks.' },
    ],
    freeSuiteLinks: [
      { label: 'React Official Docs', category: 'Frontend Mastery', url: 'https://react.dev/learn', howToUse: 'Master state synchronization and avoid effect anti-patterns.' },
      { label: 'MDN Web Docs', category: 'Web Platform', url: 'https://developer.mozilla.org/en-US/docs/Learn', howToUse: 'Study HTTP headers, CSP, CORS, and semantic ARIA.' },
      { label: 'web.dev Learn', category: 'Performance & PWA', url: 'https://web.dev/learn', howToUse: 'Drill Core Web Vitals, accessibility, and caching.' },
      { label: 'SQLBolt', category: 'Relational Queries', url: 'https://sqlbolt.com/', howToUse: 'Warm up joins, grouping, and subqueries quickly.' },
      { label: 'NeetCode 150', category: 'DSA Coding', url: 'https://neetcode.io/practice', howToUse: 'Target Arrays, Trees, Graphs, and Sliding Window.' },
    ],
  },
  data_analyst: {
    roleId: 'data_analyst',
    roleTitle: 'Data & Product Analyst',
    field: 'Analyst',
    indiaFresherCtcBand: '₹6 – 14 LPA (Product & Fintech Analytics) · ₹14 – 22 LPA (Top consumer tech)',
    currentMarketSituation:
      'Pure Excel/dashboard operators face steep competition. Product companies strongly favor analysts who write production-grade Window/CTE SQL, design rigorous A/B tests, automate cleaning in Python/Pandas, and diagnose KPI drops systematically.',
    aiEraShift:
      'AI writes simple SELECT queries instantly, so interviews focus on subtle analytical traps: denominator bugs, Simpson paradox, peeking bias in A/B tests, cohort alignment, and metric trade-offs.',
    rejectionTraps: [
      'Confusing cohort dates with activity dates or dividing averages improperly.',
      'Showing pretty Tableau/PowerBI screenshots without clean reproducible SQL & statistical rationale.',
      'Missing edge cases in SQL JOINs (accidental fan-out multiplication of revenue sums).',
    ],
    hiringLoopRounds: [
      'Round 1 — Timed SQL + Aptitude / Python Data Cleaning Assessment',
      'Round 2 — Live SQL Window/Cohort Challenge + Python Pandas Manipulation',
      'Round 3 — Product Sense & Root-Cause Case Study ("DAU dropped 12%, investigate")',
      'Round 4 — A/B Testing Statistics & Stakeholder Communication',
    ],
    nonNegotiableSkills: [
      'Fluent PostgreSQL Window Functions (LAG/LEAD, DENSE_RANK, running frames, retention cohorts)',
      'Python Pandas/NumPy cleaning, statistical distributions, hypothesis tests & confidence intervals',
      'Structured root-cause KPI trees and crystal-clear executive trade-off memos',
    ],
    sixMonthPhases: [
      { monthRange: 'Month 1 (Days 1–30)', title: 'SQL Core + Python Data Structures', focus: 'Joins, aggregations, NULL traps, Python dicts/lists & basic Pandas.', exitGate: '30 SQL problems + clean EDA notebook.' },
      { monthRange: 'Month 2 (Days 31–60)', title: 'Window Functions & Cohort Retention SQL', focus: 'LAG/LEAD, DENSE_RANK, rolling 7d/28d, gap-and-islands.', exitGate: '60 SQL solved + Project 1 cohort SQL repo.' },
      { monthRange: 'Month 3 (Days 61–90)', title: 'Statistics, Probability & A/B Experimentation', focus: 't-tests, chi-square, sample size power, novelty & peeking biases.', exitGate: 'Project 2 A/B analyzer tool complete.' },
      { monthRange: 'Month 4 (Days 91–120)', title: 'Product Metrics, Funnels & Data Modeling', focus: 'North-star trees, SCD Type 2, DuckDB/Parquet speedups.', exitGate: '90 SQL solved + data modeling case.' },
      { monthRange: 'Month 5 (Days 121–150)', title: 'Root-Cause Case Drills & Storytelling', focus: 'Mock product cases, executive memos, clean BI charts.', exitGate: 'Project 3 portfolio storyboard live.' },
      { monthRange: 'Month 6 (Days 151–180)', title: 'Timed SQL Sprints & Analyst Interviews', focus: 'Mode/LeetCode SQL 50 speed runs + company cases + mocks.', exitGate: '12 mocks + strong analytical portfolio.' },
    ],
    freeSuiteLinks: [
      { label: 'Mode SQL Analytics', category: 'Advanced SQL', url: 'https://mode.com/sql-tutorial/', howToUse: 'Master analytical windowing and funnel SQL.' },
      { label: 'Kaggle Learn', category: 'Python & Stats', url: 'https://www.kaggle.com/learn', howToUse: 'Complete Pandas, Data Cleaning, and SQL micro-tracks.' },
      { label: 'LeetCode SQL 50', category: 'Interview Drills', url: 'https://leetcode.com/studyplan/top-sql-50/', howToUse: 'Time yourself solving 50 common interview SQL problems.' },
      { label: 'SQLBolt', category: 'Interactive Warmup', url: 'https://sqlbolt.com/', howToUse: 'Build speed on joins and filtering.' },
      { label: 'Tech Interview Handbook', category: 'Behavioral Prep', url: 'https://www.techinterviewhandbook.org/', howToUse: 'Refine impact-first resume bullets and STAR stories.' },
    ],
  },
  cloud_devops: {
    roleId: 'cloud_devops',
    roleTitle: 'Cloud & DevOps / SRE Engineer',
    field: 'Cloud Dev',
    indiaFresherCtcBand: '₹7 – 16 LPA (Cloud/Platform/SRE) · ₹16 – 26 LPA (Infra-heavy startups)',
    currentMarketSituation:
      'Clicking around AWS consoles does not clear DevOps/SRE interviews anymore. Hiring teams look for reproducible IaC (Terraform), deep Linux/networking troubleshooting, Kubernetes lifecycle mastery, CI/CD security, and telemetry-driven incident response.',
    aiEraShift:
      'AI can spit out YAML manifests, but debugging CrashLoopBackOff, DNS resolution timeouts, OOMKills, state-lock corruption, and Terraform drift requires deep systems mental models.',
    rejectionTraps: [
      'Pasting huge unverified Kubernetes YAMLs without understanding probes, requests/limits, or PDBs.',
      'Running root containers or embedding plaintext secrets inside Dockerfiles / Git history.',
      'Weak Linux networking fundamentals (unable to trace DNS -> TCP -> TLS -> Nginx -> App).',
    ],
    hiringLoopRounds: [
      'Round 1 — Linux, Networking & Python/Bash Automation Scripting Assessment',
      'Round 2 — Container/Kubernetes Debugging & Infrastructure-as-Code Practical',
      'Round 3 — Cloud Architecture, CI/CD Security & High-Availability Design',
      'Round 4 — Live Incident Simulation ("Latency spiked 5x after deploy — troubleshoot")',
    ],
    nonNegotiableSkills: [
      'Linux processes, cgroups, systemd, TCP/HTTP/DNS/TLS diagnostics & Python log parsing',
      'Multi-stage non-root Docker builds, Kubernetes Deployments/Services/HPA/Ingress & Terraform modules',
      'Prometheus/Grafana golden signals, OpenTelemetry traces, SLO burn rates & blue/green rollouts',
    ],
    sixMonthPhases: [
      { monthRange: 'Month 1 (Days 1–30)', title: 'Linux, Networking & Python Automation', focus: 'Permissions, signals, ports, DNS/TLS, Python CLI & log parsers.', exitGate: 'Debugged network stack + CLI script suite.' },
      { monthRange: 'Month 2 (Days 31–60)', title: 'Docker Internals & Multi-Stage Builds', focus: 'Namespaces, layers, non-root security, Docker Compose stacks.', exitGate: 'Project 1 hardened containerized app stack.' },
      { monthRange: 'Month 3 (Days 61–90)', title: 'Kubernetes Core & Orchestration', focus: 'Pods, Services, Ingress, ConfigMaps, Probes, Requests/Limits, HPA.', exitGate: 'K8s cluster workloads + rollout verification.' },
      { monthRange: 'Month 4 (Days 91–120)', title: 'Terraform IaC & GitHub Actions CI/CD', focus: 'Modules, remote state locking, OIDC cloud auth, container scanning.', exitGate: 'Project 2 IaC + CI/CD pipeline live.' },
      { monthRange: 'Month 5 (Days 121–150)', title: 'Observability, SLOs & Incident Drills', focus: 'PromQL, Grafana golden signals, OpenTelemetry, k6 load testing.', exitGate: 'Project 3 monitoring stack & RCA runbooks.' },
      { monthRange: 'Month 6 (Days 151–180)', title: 'SRE Architecture & Targeted Interviews', focus: 'Zero-downtime migrations, failover design, mocks 1–12.', exitGate: 'Verified infra portfolio + mock readiness.' },
    ],
    freeSuiteLinks: [
      { label: 'Kubernetes Tutorials', category: 'Orchestration', url: 'https://kubernetes.io/docs/tutorials/', howToUse: 'Follow official workload, service, and scaling walkthroughs.' },
      { label: 'Docker Get Started', category: 'Containers', url: 'https://docs.docker.com/get-started/', howToUse: 'Practice multi-stage builds, volumes, and Compose networking.' },
      { label: 'roadmap.sh DevOps', category: 'Structured Map', url: 'https://roadmap.sh/devops', howToUse: 'Cross-check networking, CI/CD, and cloud gaps.' },
      { label: 'AWS Skill Builder', category: 'Free Cloud Labs', url: 'https://explore.skillbuilder.aws/', howToUse: 'Complete free IAM, VPC, EC2/ECS, and CloudWatch modules.' },
      { label: 'Automate the Boring Stuff', category: 'Python Ops', url: 'https://automatetheboringstuff.com/', howToUse: 'Build fast CLI helpers and automated log checks.' },
    ],
  },
  mobile_dev: {
    roleId: 'mobile_dev',
    roleTitle: 'Mobile Developer (Swift / Kotlin)',
    field: 'Mobile',
    indiaFresherCtcBand: '₹7 – 16 LPA (Consumer Mobile Apps) · ₹16 – 26 LPA (Fintech & Scale-ups)',
    currentMarketSituation:
      'Mobile hiring concentrates on SwiftUI/UIKit (iOS) and Jetpack Compose/Kotlin (Android) engineers who build smooth 60–120fps feeds, reliable offline caching, clean concurrency without leaks, and solid automated tests.',
    aiEraShift:
      'Layout boilerplate is fast with AI; interviews differentiate candidates on lifecycle race conditions, Swift `Sendable`/Actors or Kotlin `Flow` cancellation, memory retain-cycle debugging, and offline sync conflict handling.',
    rejectionTraps: [
      'Blocking the main UI thread or triggering infinite SwiftUI/Compose recompositions.',
      'Storing auth tokens in plain UserDefaults/SharedPreferences instead of Keychain/EncryptedStorage.',
      'Ignoring offline errors, pagination cursors, and image downsampling (OOM crashes).',
    ],
    hiringLoopRounds: [
      'Round 1 — Language Assessment + Practical DSA (Lists, LRU Cache, Trees, Strings)',
      'Round 2 — Live Mobile Feature Build (Paginated list + search + offline cache + clean MVVM/MVI)',
      'Round 3 — Mobile Internals (Lifecycle, Concurrency, Memory profiling, Animations)',
      'Round 4 — Mobile System Design (Offline Feed, Push Notifications, App Performance)',
    ],
    nonNegotiableSkills: [
      'Declarative UI mastery (SwiftUI / Jetpack Compose) with unidirectional state flow',
      'Concurrency (Swift async/await + Actors OR Kotlin Coroutines + StateFlow) with cancellation safety',
      'Local SQLite/Room/SwiftData persistence, secure token refresh & frame-budget profiling',
    ],
    sixMonthPhases: [
      { monthRange: 'Month 1 (Days 1–30)', title: 'Swift/Kotlin Deep Dive & DSA Base', focus: 'Value vs ref semantics, generics, collections, hashing & sliding window.', exitGate: '35 problems + core language fluency.' },
      { monthRange: 'Month 2 (Days 31–60)', title: 'Declarative UI & State Management', focus: 'SwiftUI / Jetpack Compose layouts, lists, navigation, MVVM/MVI.', exitGate: 'Responsive multi-screen UI prototype.' },
      { monthRange: 'Month 3 (Days 61–90)', title: 'Networking, Auth & Local Persistence', focus: 'REST pagination, Keychain/Encrypted storage, Room/SwiftData.', exitGate: 'Project 1 offline-first app with tests.' },
      { monthRange: 'Month 4 (Days 91–120)', title: 'Concurrency, Image Caching & Leaks', focus: 'Coroutines/Actors, LRU cache, weak refs, Instruments/Profiler.', exitGate: 'Project 2 smooth offline sync client.' },
      { monthRange: 'Month 5 (Days 121–150)', title: 'Mobile System Design & Automated Tests', focus: 'Snapshot/UI tests, deep links, push sync, mocks 1–6.', exitGate: 'Project 3 tested & profiled repo.' },
      { monthRange: 'Month 6 (Days 151–180)', title: 'App Portfolio Polish & Hiring Sprint', focus: 'Live machine coding + mobile architecture + applications.', exitGate: 'Demo videos/GIFs + 12 mocks.' },
    ],
    freeSuiteLinks: [
      { label: 'Android Basics with Compose', category: 'Kotlin / Android', url: 'https://developer.android.com/courses/android-basics-compose/course', howToUse: 'Follow official Google Compose, Room, and ViewModel tracks.' },
      { label: 'Apple SwiftUI Tutorials', category: 'Swift / iOS', url: 'https://developer.apple.com/tutorials/swiftui', howToUse: 'Master declarative SwiftUI views, state, and navigation.' },
      { label: 'Swift.org Documentation', category: 'Swift Concurrency', url: 'https://www.swift.org/documentation/', howToUse: 'Study Actors, Sendable, and ARC memory safety.' },
      { label: 'LeetCode Problemset', category: 'Coding Rounds', url: 'https://leetcode.com/problemset/', howToUse: 'Focus on LRU Cache, Trees, Strings, and Graphs.' },
      { label: 'System Design Primer', category: 'Mobile Sync Architecture', url: 'https://github.com/donnemartin/system-design-primer', howToUse: 'Apply caching, CDN, and feed pagination patterns.' },
    ],
  },
};
