import type { LessonDocument } from '@/domain/types/lesson';

interface DesignSeed {
  id: string;
  title: string;
  focus: string;
  requirements: string[];
  capacity: string[];
  apis: string[];
  schema: string[];
  failures: string[];
  tradeoffs: string[];
  rubric: string[];
}

const DESIGN_CASES: DesignSeed[] = [
  {
    id: 'SD01',
    title: 'Design API contract for task CRUD',
    focus: 'REST resource modeling, pagination, validation, and idempotency for EOP task board.',
    requirements: [
      'Create, list, filter, update, and soft-delete project tasks scoped by org_id and project_id.',
      'Support cursor/keyset pagination, optimistic concurrency via version/ETag, and audit logging.',
    ],
    capacity: ['~50k active tasks, 200 RPS read peak, 40 RPS write peak; p95 < 120ms.'],
    apis: [
      'GET /v1/projects/:projectId/tasks?status=open&cursor=...&limit=25',
      'POST /v1/projects/:projectId/tasks (Idempotency-Key header)',
      'PATCH /v1/tasks/:taskId (If-Match ETag / version check)',
    ],
    schema: [
      'tasks(id, org_id, project_id, assignee_id, status, priority, version, due_date, updated_at)',
      'Composite index (org_id, project_id, status, updated_at DESC, id DESC)',
    ],
    failures: [
      'Duplicate task creation on client retry without Idempotency-Key.',
      'Lost updates when two users edit the same task simultaneously (mitigated by optimistic locking).',
    ],
    tradeoffs: [
      'Keyset pagination vs OFFSET (choose keyset for stable high-depth feeds).',
      'Optimistic locking (version column) vs pessimistic DB locks (optimistic avoids blocking reads).',
    ],
    rubric: [
      'Clear REST status codes (201, 200, 400, 409 Conflict on stale ETag, 403 tenant isolation).',
      'Tenant isolation enforced in auth guard + parameterized queries.',
    ],
  },
  {
    id: 'SD02',
    title: 'Design a URL shortener',
    focus: 'Base62 short-code generation, read-heavy Redis caching, and 301 vs 302 redirects.',
    requirements: [
      'Shorten long HTTPS URLs into 7-char Base62 slugs; redirect fast with optional expiration and click counters.',
    ],
    capacity: ['100:1 read/write ratio; 1,000 writes/s -> 100k redirects/s; 3.5 TB 5-year storage.'],
    apis: ['POST /v1/urls -> { shortCode, shortUrl }', 'GET /:shortCode -> 302 Found Location'],
    schema: ['short_urls(id, short_code UNIQUE, long_url, user_id, expires_at, created_at)'],
    failures: ['Cache stampede on viral links; hot key throttling; malicious phishing URLs.'],
    tradeoffs: [
      '301 Permanent (browser caches, hides analytics) vs 302 Temporary (preserves click tracking).',
      'Counter/KGS allocation vs random hash + collision check.',
    ],
    rubric: ['Explicit Base62 math (62^7 = 3.5T)', 'Cache-aside Redis TTL + async click ingestion'],
  },
  {
    id: 'SD03',
    title: 'Design a paste-sharing service',
    focus: 'Object storage separation (metadata in Postgres, raw blob in S3) and TTL cleanup.',
    requirements: ['Upload text/code snippets up to 10 MB, generate short URL, support expiration and read-only view.'],
    capacity: ['10M pastes/month; average 20 KB -> ~200 GB/month blob storage.'],
    apis: ['POST /v1/pastes', 'GET /v1/pastes/:id'],
    schema: ['pastes(id, blob_key, size_bytes, expires_at, visibility, created_at)'],
    failures: ['Storing large blobs inside relational DB bloating WAL/backups; XSS on raw HTML render.'],
    tradeoffs: ['DB blob vs S3 + CDN signed/proxied reads; lazy expiration check vs background sweeper.'],
    rubric: ['Content-Type text/plain or escaped rendering', 'Metadata vs payload separation'],
  },
  {
    id: 'SD04',
    title: 'Design a file upload API',
    focus: 'Direct-to-object-storage presigned URLs, multipart chunking, and async virus scanning.',
    requirements: ['Upload large attachments (up to 2 GB) reliably with resumable chunks and checksum verification.'],
    capacity: ['5k concurrent uploads; avoid proxying binary streams through API app servers.'],
    apis: ['POST /v1/uploads/init -> presigned URLs', 'POST /v1/uploads/:id/complete -> verify SHA-256'],
    schema: ['file_objects(id, org_id, storage_key, sha256, status [pending|scanning|ready], size_bytes)'],
    failures: ['App server OOM buffering multipart uploads; orphaned S3 objects on aborted uploads.'],
    tradeoffs: ['Presigned direct S3 upload vs backend proxy; S3 lifecycle rule for incomplete multipart cleanup.'],
    rubric: ['Presigned URL flow', 'MIME/extension allowlist + async quarantine before public access'],
  },
  {
    id: 'SD05',
    title: 'Design a notification service',
    focus: 'Multi-channel fanout (email, in-app, push), BullMQ/Kafka queues, retries, and DLQ.',
    requirements: ['Accept notification events, respect user channel preferences, retry transient provider failures.'],
    capacity: ['50M notifications/day; bursty spikes during batch alerts.'],
    apis: ['POST /internal/notifications', 'GET /v1/notifications (in-app inbox)'],
    schema: ['notifications(id, user_id, channel, dedup_key UNIQUE, status, read_at, created_at)'],
    failures: ['Email provider rate limit 429s; duplicate deliveries on worker retry.'],
    tradeoffs: ['At-least-once queue + idempotent dedup_key vs fire-and-forget; priority queues for OTP vs digests.'],
    rubric: ['Exponential backoff + jitter + Dead Letter Queue', 'Deduplication key per event'],
  },
  {
    id: 'SD06',
    title: 'Design a rate limiter',
    focus: 'Token bucket vs sliding window log/counter in Redis using atomic Lua scripts.',
    requirements: ['Throttle API traffic per tenant/IP with sub-millisecond overhead and standard 429 headers.'],
    capacity: ['200k checks/sec across distributed API gateway nodes.'],
    apis: ['Middleware returning X-RateLimit-Remaining, Retry-After, HTTP 429'],
    schema: ['Redis keys rl:{tier}:{subject} storing tokens + last_refill_ms (TTL = window)'],
    failures: ['Redis single-node race condition between GET and SET; Redis outage blocking all API traffic.'],
    tradeoffs: ['Atomic Lua script / Redis INCR+EXPIRE vs in-process local counters; fail-open vs fail-closed policy.'],
    rubric: ['Algorithm comparison (Token Bucket vs Fixed/Sliding Window)', 'Atomic Redis execution'],
  },
  {
    id: 'SD07',
    title: 'Design a job queue',
    focus: 'Reliable background job execution, visibility timeouts, heartbeats, and dead-letter handling.',
    requirements: ['Enqueue delayed/immediate jobs, support worker concurrency, retries, and idempotent execution.'],
    capacity: ['10k jobs/min; variable duration from 100ms to 10min.'],
    apis: ['POST /internal/jobs', 'GET /internal/jobs/:id'],
    schema: ['jobs(id, queue, payload_json, status, attempts, run_at, locked_until)'],
    failures: ['Worker crash mid-job leaving job stuck in active state forever (mitigated by visibility timeout/heartbeat).'],
    tradeoffs: ['Redis-backed queue (BullMQ) vs PostgreSQL SKIP LOCKED vs Kafka log.'],
    rubric: ['Visibility timeout + lease renewal', 'Idempotent job handlers + DLQ inspection'],
  },
  {
    id: 'SD08',
    title: 'Design an activity feed',
    focus: 'Fan-out on write vs fan-out on read (hybrid celebrity handling) and cursor pagination.',
    requirements: ['Display chronological workspace/social events for users with fast initial render.'],
    capacity: ['100k DAU, 50 reads/day per user, heavy read bias.'],
    apis: ['GET /v1/feed?cursor=...&limit=20'],
    schema: ['activities(id, actor_id, verb, target_id, created_at)', 'feed_inbox(user_id, activity_id, created_at)'],
    failures: ['Fan-out on write exploding on mega-orgs with 50k members.'],
    tradeoffs: ['Fan-out on write (fast reads) vs fan-out on read (cheap writes) vs hybrid threshold.'],
    rubric: ['Hybrid fan-out explanation', 'Cursor pagination on (created_at, id)'],
  },
  {
    id: 'SD09',
    title: 'Design a multi-tenant SaaS',
    focus: 'Tenant isolation models (shared DB + org_id + RLS vs schema-per-tenant vs DB-per-tenant).',
    requirements: ['Strict zero cross-tenant data leaks, per-tenant quotas, RBAC, and auditability (EOP core).'],
    capacity: ['1,000 organizations, 50–500 users each.'],
    apis: ['JWT/Session carrying org_id + role; middleware enforcing tenant context'],
    schema: ['Every tenant table carries org_id NOT NULL + composite indexes leading with org_id + Postgres RLS'],
    failures: ['Missing WHERE org_id = ? in a single endpoint exposing cross-tenant rows (IDOR).'],
    tradeoffs: ['Shared tables + Postgres RLS (cost-effective, easy migrations) vs DB-per-tenant (noisy-neighbor isolation).'],
    rubric: ['Defense-in-depth (middleware + service scope + DB RLS)', 'Noisy-neighbor rate limits'],
  },
  {
    id: 'SD10',
    title: 'Design a search autocomplete',
    focus: 'Trie / prefix index with Top-K caching, debouncing, and typo tolerance.',
    requirements: ['Return top 10 suggestions in < 50ms as user types characters.'],
    capacity: ['50k queries/sec peak; 5M indexed query phrases.'],
    apis: ['GET /v1/suggest?q=sys&limit=10'],
    schema: ['Trie nodes storing precomputed top-10 weighted completions; Redis prefix cache.'],
    failures: ['Querying DB with ILIKE on every keystroke saturating connections.'],
    tradeoffs: ['Client 150ms debounce + Redis prefix cache vs full Elasticsearch completion suggester.'],
    rubric: ['Trie with cached top-K per node', 'Offline frequency weight aggregation'],
  },
  {
    id: 'SD11',
    title: 'Design an event ingestion pipeline',
    focus: 'High-throughput ingestion gateway, partitioning, schema validation, and backpressure (Heimdall).',
    requirements: ['Ingest security/telemetry JSON events reliably at spikes, validate schema, and persist cleanly.'],
    capacity: ['20k events/sec burst; p99 ingest ACK < 40ms.'],
    apis: ['POST /v1/events/batch (202 Accepted)'],
    schema: ['audit_stream partitioned by day/week; Kafka/Redis Stream partitioned by org_id'],
    failures: ['Downstream DB slowdown causing OOM in ingestion API (mitigated by bounded queue + 429 backpressure).'],
    tradeoffs: ['Sync DB insert vs buffered batch writer via stream + bulk COPY/insert.'],
    rubric: ['Partition key choice (org_id)', 'Bounded buffer + backpressure + schema validation'],
  },
  {
    id: 'SD12',
    title: 'Design a SOC monitoring pipeline',
    focus: 'Stateful rule evaluation, sliding time-window alerts, deduplication, and escalation (Heimdall).',
    requirements: ['Detect brute-force/anomaly patterns over 5-min windows and fire deduplicated real-time alerts.'],
    capacity: ['10k events/sec evaluated across 200 active detection rules.'],
    apis: ['WebSocket/SSE /v1/alerts/stream', 'POST /v1/rules', 'PATCH /v1/alerts/:id/ack'],
    schema: ['alerts(id, org_id, rule_id, fingerprint, first_seen, last_seen, count, severity, status)'],
    failures: ['Alert storm paging on-call 500 times for one incident (mitigated by fingerprint deduplication).'],
    tradeoffs: ['In-memory sliding window buckets vs Redis ZSET time-windows; alert suppression cooldowns.'],
    rubric: ['Deduplication fingerprint + cooldown', 'Real-time SSE/WS fanout with reconnect cursor'],
  },
  {
    id: 'SD13',
    title: 'Design a GitHub sync service',
    focus: 'OAuth token security, webhook verification, ETag conditional polling, and rate-limit budgets (RepoTracker).',
    requirements: ['Sync repo commits/PRs/issues via webhooks + fallback delta sync without exhausting API quota.'],
    capacity: ['5,000 connected repos; GitHub 5,000 req/hr per token budget.'],
    apis: ['POST /webhooks/github (HMAC-SHA256 signature verify)', 'POST /v1/repos/:id/sync'],
    schema: ['repos(id, user_id, last_etag, last_synced_cursor)', 'encrypted OAuth tokens (AES-256-GCM)'],
    failures: ['Missed webhooks leaving stale state; hitting GitHub 403 secondary rate limit.'],
    tradeoffs: ['Conditional GET (If-None-Match ETag = free 304s) + webhook hybrid vs polling alone.'],
    rubric: ['Webhook HMAC verification + idempotent event IDs', 'ETag conditional requests + token encryption'],
  },
  {
    id: 'SD14',
    title: 'Design a distributed cache',
    focus: 'Consistent hashing with virtual nodes, cache-aside, TTL jitter, and stampede locking.',
    requirements: ['Scale key-value cache across N nodes with minimal key movement when nodes join/leave.'],
    capacity: ['1M ops/sec cluster-wide; sub-2ms local LAN latency.'],
    apis: ['GET(key)', 'SET(key, val, ttl)', 'DEL(key)'],
    schema: ['Hash ring with 100–200 virtual nodes per physical shard; LRU/LFU eviction policy.'],
    failures: ['Thundering herd on expired hot key; hot-shard imbalance; cache penetration on missing keys.'],
    tradeoffs: ['Consistent hashing vs modulo N; singleflight mutex / probabilistic early expiration vs naive TTL.'],
    rubric: ['Consistent hashing ring + vnodes', 'Cache stampede + penetration (Bloom/negative cache) defenses'],
  },
  {
    id: 'SD15',
    title: 'Design an e-commerce checkout',
    focus: 'Inventory reservation TTL, double-entry ledger, idempotent payment intents, and webhook reconciliation.',
    requirements: ['Prevent overselling last item, handle payment gateway timeouts cleanly without double-charging.'],
    capacity: ['Flash-sale spikes 2,000 checkouts/sec on hot SKUs.'],
    apis: ['POST /v1/checkouts (Idempotency-Key)', 'POST /webhooks/payments'],
    schema: ['inventory(sku_id, available, reserved)', 'orders(id, idempotency_key UNIQUE, status, total_cents)'],
    failures: ['Two buyers decrementing last unit concurrently; client retrying after gateway timeout.'],
    tradeoffs: ['Atomic SQL `UPDATE inventory SET available = available - qty WHERE sku_id = $1 AND available >= qty` + reservation expiry vs distributed locks.'],
    rubric: ['Idempotency key + state machine', 'Atomic conditional inventory reservation'],
  },
  {
    id: 'SD16',
    title: 'Design a chat service',
    focus: 'Persistent WebSockets, per-conversation sequence ordering, offline push, and presence.',
    requirements: ['1:1 and group messaging with delivery/read receipts and multi-device sync.'],
    capacity: ['500k concurrent WebSocket connections; 20k msgs/sec.'],
    apis: ['WS /v1/ws (auth handshake, ack frames)', 'GET /v1/conversations/:id/messages?beforeSeq=...'],
    schema: ['messages(conversation_id, seq_id, sender_id, body, created_at) PRIMARY KEY (conversation_id, seq_id)'],
    failures: ['Clock skew scrambling message order (solved by server-assigned monotonic seq_id); thundering reconnects.'],
    tradeoffs: ['Pub/Sub broker (Redis/NATS) routing across WS gateways; fanout limits for large channels.'],
    rubric: ['Connection registry + pub/sub routing', 'Monotonic sequence IDs + reconnect backoff'],
  },
  {
    id: 'SD17',
    title: 'Design a ticketing platform',
    focus: 'Seat-map locking with Redis TTL holds, virtual waiting room queue, and payment confirmation.',
    requirements: ['Hold specific seats for 10 minutes during checkout without double-booking under heavy contention.'],
    capacity: ['100k users rushing 10k seats on concert/event open.'],
    apis: ['POST /v1/events/:id/holds', 'POST /v1/holds/:id/confirm'],
    schema: ['seat_inventory(event_id, seat_id, status [free|held|sold], hold_token, hold_expires_at)'],
    failures: ['Hot-row DB lock contention when 50k requests hit the same event row.'],
    tradeoffs: ['Virtual waiting room + short Redis/DB conditional hold vs direct open DB transactions.'],
    rubric: ['Seat hold lease + expiry release', 'Admission queue / waiting room smoothing'],
  },
  {
    id: 'SD18',
    title: 'Design a metrics dashboard',
    focus: 'Time-series rollup granularity, pre-aggregation, cardinality bounds, and fast range queries.',
    requirements: ['Ingest app metrics (latency p95, error rate, RPS) and render 1h/7d/30d charts smoothly.'],
    capacity: ['100k metric points/sec; 90-day retention with downsampling.'],
    apis: ['POST /v1/metrics/ingest', 'GET /v1/metrics/query?metric=...&from=...&to=...&step=1m'],
    schema: ['metrics_raw (7d) -> metrics_1m (30d) -> metrics_1h (1y) partitioned by time'],
    failures: ['Unbounded label cardinality (e.g. putting user_id or request_id as metric tag) exploding index memory.'],
    tradeoffs: ['Pre-aggregated rollups + T-digest/histograms for p95/p99 vs scanning raw points.'],
    rubric: ['Cardinality discipline', 'Downsampling rollups + partition pruning'],
  },
  {
    id: 'SD19',
    title: 'Design a resilient API gateway',
    focus: 'Reverse proxy routing, circuit breakers, timeouts, retries with jitter, and JWT verification.',
    requirements: ['Route external traffic safely to backend services, shed load on degraded upstreams, enforce auth/rate limits.'],
    capacity: ['50k RPS edge proxy; < 5ms gateway overhead.'],
    apis: ['Edge HTTP proxy + /healthz + /readyz + circuit state metrics'],
    schema: ['Dynamic route config + Redis rate-limit/circuit state'],
    failures: ['Retry storms multiplying 10x load on a struggling downstream service.'],
    tradeoffs: ['Circuit breaker (Closed/Open/Half-Open) + bounded retry budget + strict timeouts vs naive retries.'],
    rubric: ['Timeouts + Circuit Breaker + Retry Budget', 'JWKS local caching for auth'],
  },
  {
    id: 'SD20',
    title: 'Design a scalable calendar service',
    focus: 'Time-zone safe scheduling (IANA zones + UTC instants), recurrence expansion (RRULE), and conflict detection.',
    requirements: ['Create single and recurring events across time zones, query free/busy slots, send reminders.'],
    capacity: ['10M users; heavy read/range-query load on weekly/monthly views.'],
    apis: ['POST /v1/events', 'GET /v1/calendars/:id/instances?start=...&end=...'],
    schema: ['events(id, owner_id, start_utc, end_utc, iana_timezone, rrule, is_recurring)', 'event_overrides(...)'],
    failures: ['Storing fixed UTC offsets (failing across DST changes) or expanding infinite recurrences eagerly into DB rows.'],
    tradeoffs: ['Store RRULE + bounded horizon expansion on read/cache vs materialized N-year occurrences.'],
    rubric: ['IANA timezone + UTC instant storage', 'Bounded recurrence expansion + exception overrides'],
  },
];

interface MilestoneSeed {
  id: string;
  project: string;
  title: string;
  steps: string[];
  acceptance: string[];
  evidence: string[];
  template: string;
}

const MILESTONE_CASES: MilestoneSeed[] = [
  {
    id: 'P01',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Architecture and project setup',
    steps: [
      'Initialize NestJS + Next.js monorepo/workspace with TypeScript strict mode, ESLint, and Docker Compose PostgreSQL + Redis.',
      'Draft ER diagram for organizations, users, projects, tasks, and audit_events with tenant org_id foreign keys.',
      'Add healthcheck endpoint (/healthz), OpenAPI/Swagger bootstrap, and initial Prisma/SQL migrations.',
    ],
    acceptance: [
      'Clean `docker compose up` boots PostgreSQL + Redis + API locally.',
      'Migration creates all core tables with foreign keys and composite indexes.',
      'GET /healthz returns 200 OK with DB connectivity check.',
    ],
    evidence: ['GitHub repo URL + commit SHA', 'ERD diagram committed in docs/erd.md', 'Test run output for /healthz'],
    template: `## P01 Verification Note\n- Repo & Commit:\n- ERD Link:\n- Local Boot Command & Result:`,
  },
  {
    id: 'P02',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Authentication and tenants',
    steps: [
      'Implement password hashing (Argon2id/bcrypt) and JWT access + rotating refresh tokens (HttpOnly cookies).',
      'Implement tenant onboarding flow creating an organization and initial Admin membership atomically.',
    ],
    acceptance: [
      'Cross-tenant access attempts return 403 Forbidden in integration tests.',
      'Refresh token rotation invalidates reused old refresh tokens.',
    ],
    evidence: ['Auth integration test output', 'Token rotation sequence diagram'],
    template: `## P02 Verification Note\n- Auth endpoints tested:\n- Refresh rotation behavior:`,
  },
  {
    id: 'P03',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'RBAC and project CRUD',
    steps: [
      'Add role guards (Owner/Admin/Member/Viewer) and project CRUD endpoints scoped by req.user.orgId.',
      'Enforce Zod/class-validator DTO validation and structured 4xx error responses.',
    ],
    acceptance: ['Viewer role cannot POST/PATCH/DELETE projects (403); Member/Admin succeed within own org.'],
    evidence: ['RBAC matrix test results', 'OpenAPI screenshot or spec export'],
    template: `## P03 Verification Note\n- Roles verified:\n- Integration test pass count:`,
  },
  {
    id: 'P04',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Task board and dashboard',
    steps: [
      'Build Next.js App Router Kanban/list task board with status transitions and optimistic UI rollback on error.',
      'Add cursor-paginated task list endpoint and filtering by assignee, priority, and status.',
    ],
    acceptance: ['Keyboard-accessible task status transitions persist across page reload.', 'Filters reflect real DB queries.'],
    evidence: ['Playwright/RTL test output', 'Commit link'],
    template: `## P04 Verification Note\n- Task board features verified:\n- UI test results:`,
  },
  {
    id: 'P05',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Audit and secure API',
    steps: [
      'Record immutable audit_events inside the same DB transaction as task/project mutations.',
      'Add Helmet/security headers, strict CORS allowlist, and Redis-backed rate limiting.',
    ],
    acceptance: ['Every state mutation inserts an audit_event; failed writes leave zero orphan audit rows.'],
    evidence: ['Transaction rollback test', 'Rate-limit 429 test output'],
    template: `## P05 Verification Note\n- Audit coverage:\n- Security checks:`,
  },
  {
    id: 'P06',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Database and analytics',
    steps: [
      'Implement org-scoped analytics SQL queries (task throughput, SLA, member workload) with EXPLAIN ANALYZE verification.',
      'Add composite indexes on (org_id, project_id, status) and verify index scan usage.',
    ],
    acceptance: ['EXPLAIN ANALYZE confirms index usage on seeded 10k-row test dataset.', 'Zero N+1 query patterns.'],
    evidence: ['Before/after EXPLAIN ANALYZE notes (measured only)', 'Migration commit'],
    template: `## P06 Verification Note\n- Measured query timing before/after:\n- Indexes added:`,
  },
  {
    id: 'P07',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Redis jobs and notifications',
    steps: [
      'Wire BullMQ/Redis queue for async email/webhook notifications and scheduled due-date reminders.',
      'Configure retry backoff and dead-letter queue inspection endpoint.',
    ],
    acceptance: ['Failed job retries with backoff and lands in DLQ after max attempts without crashing worker.'],
    evidence: ['Worker test output', 'DLQ test log'],
    template: `## P07 Verification Note\n- Queue worker verified:\n- Retry/DLQ behavior:`,
  },
  {
    id: 'P08',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Automated testing',
    steps: [
      'Write unit tests for domain rules, supertest/integration tests against real test PostgreSQL, and Playwright happy paths.',
    ],
    acceptance: ['CI test suite passes end-to-end with zero skipped critical assertions.'],
    evidence: ['Vitest/Jest + Playwright summary output'],
    template: `## P08 Verification Note\n- Unit / Integration / E2E counts:`,
  },
  {
    id: 'P09',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Docker and CI/CD',
    steps: [
      'Write multi-stage production Dockerfiles (non-root user, slim image) and GitHub Actions CI pipeline.',
    ],
    acceptance: ['GitHub Actions runs lint, typecheck, tests, and Docker build cleanly on push.'],
    evidence: ['Workflow run URL', 'Dockerfile size notes'],
    template: `## P09 Verification Note\n- CI workflow link:\n- Image verification:`,
  },
  {
    id: 'P10',
    project: 'Enterprise Operations Platform (EOP)',
    title: 'Deployment and performance',
    steps: [
      'Deploy staging environment, run baseline load test (k6/autocannon), fix slow endpoints, and document architecture.',
    ],
    acceptance: ['Measured p95 latency and error rate documented from actual run (no guessed numbers).'],
    evidence: ['Live demo URL / README benchmarks', 'Architecture diagram'],
    template: `## P10 Verification Note\n- Measured p95 latency:\n- Deployment URL:`,
  },
  {
    id: 'P11',
    project: 'Heimdall',
    title: 'Event processing and real-time alerts',
    steps: [
      'Build ingestion endpoint with Zod schema validation, bounded Redis Stream buffer, and SSE/WebSocket alert stream.',
    ],
    acceptance: ['Valid events trigger matching rule alerts in real time; malformed events return 400 cleanly.'],
    evidence: ['Integration test for ingestion -> alert stream'],
    template: `## P11 Verification Note\n- Ingestion & rule evaluation tests:`,
  },
  {
    id: 'P12',
    project: 'Heimdall',
    title: 'Deduplication and tests',
    steps: [
      'Implement fingerprint-based alert deduplication with configurable cooldown windows and burst stress tests.',
    ],
    acceptance: ['Repeated identical alerts within cooldown increment occurrence count instead of spamming new alerts.'],
    evidence: ['Deduplication unit & integration test output'],
    template: `## P12 Verification Note\n- Dedup test output:\n- Measured throughput:`,
  },
  {
    id: 'P13',
    project: 'RepoTracker',
    title: 'Secure sync and resilience',
    steps: [
      'Implement encrypted GitHub OAuth storage, webhook HMAC verification, and ETag conditional sync worker.',
    ],
    acceptance: ['Tampered webhook signatures return 401; unchanged repos return 304 without burning quota.'],
    evidence: ['Webhook signature & ETag test output'],
    template: `## P13 Verification Note\n- HMAC + ETag verification:`,
  },
  {
    id: 'P14',
    project: 'RepoTracker',
    title: 'Release and documentation',
    steps: [
      'Complete dashboard UI, contributor guides, architecture ADR, and production-ready README.',
    ],
    acceptance: ['Fresh clone boots cleanly following README setup steps with all tests passing.'],
    evidence: ['RepoTracker GitHub URL + README link'],
    template: `## P14 Verification Note\n- Release tag / README checklist:`,
  },
  {
    id: 'P15',
    project: 'All Portfolio Projects',
    title: 'Portfolio polish',
    steps: [
      'Standardize all 3 GitHub READMEs with architecture diagrams, measured benchmarks, setup scripts, and live/recorded demos.',
    ],
    acceptance: ['All pinned repositories have clear problem statements, architecture, trade-offs, and test badges.'],
    evidence: ['GitHub profile URL + updated repo links'],
    template: `## P15 Verification Note\n- Repositories audited:`,
  },
  {
    id: 'P16',
    project: 'All Portfolio Projects',
    title: 'Interview fixes only',
    steps: [
      'Address mock-interview feedback items, polish STAR walkthrough stories, and freeze risky refactors before final interviews.',
    ],
    acceptance: ['Zero broken builds; top 3 architecture trade-off explanations rehearsed for each project.'],
    evidence: ['Final green CI checks + walkthrough notes'],
    template: `## P16 Verification Note\n- Fixes applied from mocks:`,
  },
];

export const DESIGN_CASE_LESSONS: LessonDocument[] = DESIGN_CASES.map((d) => ({
  id: d.id,
  version: '1.0.0',
  kind: 'system_design',
  title: d.title,
  prerequisites: ['HTTP/REST, relational databases, and caching fundamentals'],
  learningObjectives: [
    `Scope functional & non-functional requirements for ${d.title}`,
    'Justify database schema, API contracts, failure modes, and architectural trade-offs',
  ],
  sections: [
    {
      heading: 'Problem Framing & Core Architecture',
      bodyMarkdown: `${d.focus}\n\n### Functional & Non-Functional Requirements\n${d.requirements.map((r) => `- ${r}`).join('\n')}\n\n### Capacity & Scale Assumptions\n${d.capacity.map((c) => `- ${c}`).join('\n')}\n\n### API Contract\n${d.apis.map((a) => `- \`${a}\``).join('\n')}\n\n### Data Model & Indexing\n${d.schema.map((s) => `- ${s}`).join('\n')}`,
    },
  ],
  workedExamples: [
    {
      title: 'Failure Modes & Mitigations',
      language: 'markdown',
      code: d.failures.map((f, i) => `${i + 1}. ${f}`).join('\n'),
      explanation: 'Call out bottlenecks proactively in system design interviews before the interviewer asks.',
    },
  ],
  complexityOrTradeoffs: d.tradeoffs.join(' | '),
  diagram: {
    mermaid: `flowchart LR
  C["Client"] --> G["API Gateway / Auth / Rate Limit"] --> S["Service Layer"]
  S --> DB[("PostgreSQL Primary")]
  S --> R[("Redis / Queue")]`,
    accessibleDescription: `High-level architecture flow for ${d.title}: Client through API gateway and service layer backed by PostgreSQL and Redis/Queue.`,
  },
  pitfalls: d.failures,
  interviewQA: [
    {
      question: `What is the single most important trade-off in ${d.title}?`,
      answer: d.tradeoffs[0] ?? 'Balancing read latency, write durability, and operational simplicity.',
    },
  ],
  recallQuestions: [
    {
      id: `${d.id}-q1`,
      prompt: `What is the primary failure mode highlighted for "${d.title}"?`,
      options: [
        d.failures[0] ?? 'Unbounded retries / contention',
        'Using UTF-8 encoding',
        'Using HTTPS TLS 1.3',
        'Adding unit tests',
      ],
      correctIndex: 0,
      explanation: d.failures[0] ?? 'Address core bottlenecks explicitly.',
    },
    {
      id: `${d.id}-q2`,
      prompt: 'Which key architectural principle applies across every backend design?',
      options: [
        'Skip capacity estimation',
        'State clear assumptions, failure modes, and concrete trade-offs',
        'Store large binary blobs in relational rows',
        'Disable rate limiting',
      ],
      correctIndex: 1,
      explanation: 'Design interviews reward reasoned trade-offs tied to workload numbers.',
    },
    {
      id: `${d.id}-q3`,
      prompt: 'Why separate synchronous request paths from heavy async work using queues?',
      options: [
        'To keep p95 API latency low and absorb burst spikes with retries/DLQ',
        'Because HTTP cannot return 202',
        'To eliminate database schemas',
        'To avoid authentication',
      ],
      correctIndex: 0,
      explanation: 'Queues decouple edge response latency from downstream provider/worker slowness.',
    },
    {
      id: `${d.id}-q4`,
      prompt: 'What prevents duplicate side effects when clients retry timed-out POST requests?',
      options: [
        'Idempotency-Key persisted with unique constraint',
        'Increasing browser timeout only',
        'Using GET instead of POST',
        'Disabling TLS',
      ],
      correctIndex: 0,
      explanation: 'Idempotency keys let the server return the original outcome safely.',
    },
    {
      id: `${d.id}-q5`,
      prompt: 'Which item belongs in the evaluation rubric for this case?',
      options: [
        d.rubric[0] ?? 'Explicit contracts and isolation',
        'Hardcoding production secrets',
        'Ignoring pagination bounds',
        'Skipping error handling',
      ],
      correctIndex: 0,
      explanation: 'Explicit contracts, isolation, and bounded queries are required.',
    },
  ],
  exercises: [
    'Draft a 15-minute timed whiteboard/Markdown write-up covering APIs, schema, capacity, and 2 failure modes.',
  ],
  references: [
    { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' },
  ],
  designSpec: {
    requirements: d.requirements,
    capacityAssumptions: d.capacity,
    apiEndpoints: d.apis,
    schemaOverview: d.schema,
    failureModes: d.failures,
    tradeoffs: d.tradeoffs,
    rubric: d.rubric,
  },
}));

export const PROJECT_MILESTONE_LESSONS: LessonDocument[] = MILESTONE_CASES.map((m) => ({
  id: m.id,
  version: '1.0.0',
  kind: 'project_milestone',
  title: `${m.project}: ${m.title}`,
  prerequisites: ['Git workflow, local Docker/PostgreSQL tooling'],
  learningObjectives: m.acceptance,
  sections: [
    {
      heading: 'Implementation Steps & Acceptance Criteria',
      bodyMarkdown: `### Steps\n${m.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n### Acceptance Tests\n${m.acceptance.map((a) => `- ${a}`).join('\n')}\n\n### Measurable Evidence Required\n${m.evidence.map((e) => `- ${e}`).join('\n')}`,
    },
  ],
  workedExamples: [
    {
      title: 'Documentation & Evidence Template',
      language: 'markdown',
      code: m.template,
      explanation: 'Fill this checklist in the Projects workspace before affirming milestone completion.',
    },
  ],
  complexityOrTradeoffs: 'Only record measured latency, test counts, and commit SHAs—never estimate or invent metrics.',
  pitfalls: [
    'Marking a milestone complete without passing tests or committing reproducible documentation.',
    'Reporting benchmark numbers that were not actually measured on real runs.',
  ],
  interviewQA: [
    {
      question: `How would you walk an interviewer through ${m.title} in ${m.project}?`,
      answer: `Explain the requirement, the concrete implementation (${m.steps[0]}), how you tested it (${m.acceptance[0]}), and the trade-off you chose.`,
    },
  ],
  recallQuestions: [
    {
      id: `${m.id}-q1`,
      prompt: `What is required before marking ${m.id} (${m.title}) complete in Ascend?`,
      options: [
        'Explicit user affirmation backed by test/commit evidence',
        'Automatic timer expiration',
        'Only opening the page',
        'Guessing benchmark numbers',
      ],
      correctIndex: 0,
      explanation: 'Ascend requires real evidence and explicit user affirmation for milestones.',
    },
    {
      id: `${m.id}-q2`,
      prompt: 'Which benchmark rule applies to portfolio metrics?',
      options: [
        'Estimate p95 if unsure',
        'Only record values actually measured from real test/benchmark runs',
        'Copy numbers from blog posts',
        'Always claim 99.999% uptime',
      ],
      correctIndex: 1,
      explanation: 'Unmeasured claims fail technical deep-dive interviews quickly.',
    },
    {
      id: `${m.id}-q3`,
      prompt: `Which acceptance condition applies to ${m.id}?`,
      options: [
        m.acceptance[0] ?? 'Passing tests',
        'Skipping error handling',
        'Committing .env secrets',
        'Disabling TypeScript strict mode',
      ],
      correctIndex: 0,
      explanation: 'Every milestone defines verifiable acceptance checks.',
    },
    {
      id: `${m.id}-q4`,
      prompt: 'Why maintain an Architecture Decision Record (ADR) or verification note per milestone?',
      options: [
        'It gives crisp trade-off stories for behavioral and deep-dive rounds',
        'It slows down git',
        'It replaces unit tests',
        'It hides bugs',
      ],
      correctIndex: 0,
      explanation: 'Documented trade-offs make project walkthroughs authoritative.',
    },
    {
      id: `${m.id}-q5`,
      prompt: 'What should NEVER be committed to your GitHub portfolio repos?',
      options: [
        'README diagrams',
        'Unit tests',
        'Private API keys, .env secrets, or real PII',
        'OpenAPI specs',
      ],
      correctIndex: 2,
      explanation: 'Always commit .env.example templates with placeholder values only.',
    },
  ],
  exercises: m.acceptance,
  references: [
    { title: 'Vinit GitHub Portfolio', url: 'https://github.com/Vinit080' },
  ],
  milestoneSpec: {
    steps: m.steps,
    acceptanceTests: m.acceptance,
    measurableEvidence: m.evidence,
    documentationTemplate: m.template,
  },
}));
