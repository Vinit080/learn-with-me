import { buildCsLesson, type CsLessonSeed } from '@/content/lessons/csLessonBuilder';
import type { LessonDocument } from '@/domain/types/lesson';

export interface RoleAdvancedSpec {
  id: string;
  roleId: 'java_sde1' | 'backend_automation' | 'fullstack_web' | 'data_analyst' | 'cloud_devops' | 'mobile_dev';
  title: string;
  summary: string;
  lang: string;
  code: string;
  tradeoff: string;
  pitfall: string;
  diagram: string;
  qa: [string, string];
  mcqs: Array<{
    prompt: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: string;
  }>;
}

function makeStandardMcqs(
  id: string,
  title: string,
  summary: string,
  tradeoff: string,
  pitfall: string,
  qa: [string, string],
  extraMcqs: RoleAdvancedSpec['mcqs'],
): CsLessonSeed['mcqs'] {
  const padded: RoleAdvancedSpec['mcqs'] = [...extraMcqs];
  while (padded.length < 5) {
    if (padded.length === 1) {
      padded.push({
        prompt: `What engineering trade-off applies directly to ${title}?`,
        options: [tradeoff, 'Skipping production monitoring', 'Storing secrets in Git', 'Removing validation checks'],
        correctIndex: 0,
        explanation: tradeoff,
      });
    } else if (padded.length === 2) {
      padded.push({
        prompt: `Which common production pitfall should you avoid in ${title}?`,
        options: ['Using parameterized queries', 'Adding automated integration tests', pitfall, 'Enforcing least privilege'],
        correctIndex: 2,
        explanation: pitfall,
      });
    } else if (padded.length === 3) {
      padded.push({
        prompt: qa[0],
        options: [qa[1], 'Disable retries globally', 'Hardcode single-thread global locks', 'Return 200 OK on internal errors'],
        correctIndex: 0,
        explanation: qa[1],
      });
    } else {
      padded.push({
        prompt: `Core invariant of ${title}:`,
        options: [
          'Only test happy-path manual clicks',
          summary.slice(0, 110),
          'Defer schema constraints indefinitely',
          'Ignore p99 tail latency',
        ],
        correctIndex: 1,
        explanation: `Key principle (${id}): ${summary}`,
      });
    }
  }
  return padded.slice(0, 5);
}

export function buildRoleLesson(spec: RoleAdvancedSpec): LessonDocument {
  return buildCsLesson({
    id: spec.id,
    title: spec.title,
    prereqs: ['Core language fundamentals, relational SQL, and HTTP basics'],
    objectives: [
      `Apply ${spec.title} in real production architectures`,
      'Analyze failure modes, edge cases, and latency/reliability trade-offs',
    ],
    markdown: `${spec.summary}\n\n### Production Engineering Checklist\n- Quantify latency, memory, or lock impact before tuning.\n- Pair implementation with reproducible failure-mode tests.`,
    codeTitle: `${spec.title} — Production Pattern`,
    language: spec.lang,
    code: spec.code,
    codeExplanation: 'Focus on correctness under concurrency, failure, and partial retries.',
    tradeoffs: spec.tradeoff,
    mermaid: spec.diagram,
    diagramDesc: `Architectural execution flow for ${spec.title}`,
    pitfalls: [spec.pitfall, 'Shipping without regression tests covering retry/edge cases.'],
    qaQuestion: spec.qa[0],
    qaAnswer: spec.qa[1],
    mcqs: makeStandardMcqs(spec.id, spec.title, spec.summary, spec.tradeoff, spec.pitfall, spec.qa, spec.mcqs),
    exercise: `Implement ${spec.title} cleanly in a sandbox repo and document one failure test.`,
  });
}

const SPECS_A: RoleAdvancedSpec[] = [
  // ================= JAVA SDE-1 (12) =================
  {
    id: 'ADV-JAVA-01',
    roleId: 'java_sde1',
    title: 'JVM Memory Model, Escape Analysis & G1/ZGC Tuning',
    summary: 'Understand Heap generations (Eden/Survivor/Old), Thread Stacks, Metaspace, and how Escape Analysis scalar-replaces short-lived objects onto stack/registers. Use G1GC pause targets (`-XX:MaxGCPauseMillis`) or Generational ZGC for sub-millisecond tail latency.',
    lang: 'java',
    code: `// Diagnose allocation pressure: avoid boxing inside hot loops
long sum = 0L; // primitive long avoids millions of Long heap allocations
for (int i = 0; i < events.size(); i++) {
    sum += events.get(i).amountCents();
}`,
    tradeoff: 'ZGC trades slightly higher CPU/memory overhead (~10%) for predictable <1ms pauses regardless of heap size.',
    pitfall: 'Keeping unbounded static Maps or unclosed ThreadLocals in thread pools leaks Old Gen until OutOfMemoryError.',
    diagram: 'flowchart LR\n  A["Thread Stack Frames"] --> B["TLAB Fast Alloc"] --> C["Eden"] --> D["Survivor"] --> E["Old Gen"]',
    qa: ['Why does ThreadLocal leak memory in Tomcat/web thread pools?', 'Pooled threads outlive HTTP requests; without `threadLocal.remove()` in finally, request objects stay reachable from long-lived worker threads.'],
    mcqs: [{
      prompt: 'What causes a ThreadLocal memory leak in Spring Boot web apps?',
      options: ['Worker threads are pooled and never call threadLocal.remove()', 'ThreadLocal uses stack memory', 'GC ignores Eden objects', 'G1GC disables compaction'],
      correctIndex: 0,
      explanation: 'Always clear ThreadLocal inside a try/finally block when worker threads are reused.',
    }],
  },
  {
    id: 'ADV-JAVA-02',
    roleId: 'java_sde1',
    title: 'Java Virtual Threads (Project Loom) & Pinning Pitfalls',
    summary: 'Java 21 Virtual Threads (`Executors.newVirtualThreadPerTaskExecutor()`) allow millions of blocking I/O tasks on small carrier OS thread pools. Unmount occurs cleanly on socket/sleep waits—except when pinned inside `synchronized` blocks on carrier threads (fixed in Java 24, critical to know on Java 21 via `ReentrantLock`).',
    lang: 'java',
    code: `// Prefer ReentrantLock over synchronized around blocking I/O on Java 21
private final ReentrantLock lock = new ReentrantLock();
public void callDownstream() {
    lock.lock();
    try { httpClient.send(req, BodyHandlers.ofString()); }
    finally { lock.unlock(); }
}`,
    tradeoff: 'Virtual threads shine for I/O-bound concurrency; CPU-bound workloads still cap at `Runtime.availableProcessors()`.',
    pitfall: 'Using `synchronized` around network/DB calls on Java 21 pins the underlying carrier OS thread, starving concurrency.',
    diagram: 'flowchart LR\n  VT["Virtual Threads (100k)"] --> CT["Carrier Pool (8 OS Threads)"] --> IO["Non-blocking Socket Unmount"]',
    qa: ['When do Virtual Threads NOT speed up an application?', 'On CPU-intensive crunching (video encoding, crypto hashing), because CPU cores remain the bottleneck; virtual threads only eliminate thread-per-request I/O waiting overhead.'],
    mcqs: [{
      prompt: 'Why use ReentrantLock instead of synchronized around blocking I/O in Java 21 virtual threads?',
      options: ['Prevents carrier OS thread pinning during I/O wait', 'ReentrantLock disables visibility', 'Faster arithmetic', 'Bypasses JVM heap'],
      correctIndex: 0,
      explanation: 'On Java 21, ReentrantLock allows virtual threads to unmount cleanly from carrier threads.',
    }],
  },
  {
    id: 'ADV-JAVA-03',
    roleId: 'java_sde1',
    title: 'Spring @Transactional Pitfalls, Proxy Self-Invocation & Outbox Pattern',
    summary: 'Spring AOP wraps beans in dynamic proxies; calling a `@Transactional` method from another method in the *same* class (`this.method()`) bypasses the proxy completely! Pair DB writes with the Transactional Outbox table instead of publishing to Kafka/webhooks inside a transaction.',
    lang: 'java',
    code: `@Transactional
public void placeOrder(OrderCmd cmd) {
    orderRepo.save(Order.from(cmd));
    // Write outbox row in SAME DB txn; relay worker publishes reliably
    outboxRepo.save(OutboxEvent.of("ORDER_CREATED", cmd.orderId()));
}`,
    tradeoff: 'Transactional Outbox guarantees at-least-once event delivery without fragile two-phase commit (2PC), requiring idempotent consumers.',
    pitfall: 'Publishing Kafka messages *before* DB commit (ghost events on rollback) or *after* commit (lost events on process crash).',
    diagram: 'flowchart LR\n  S["Service @Transactional"] --> DB[("Orders + Outbox Table")] --> R["Outbox Relay"] --> K["Kafka / Queue"]',
    qa: ['Why does calling `this.saveInner()` ignore `@Transactional(REQUIRES_NEW)`?', 'Because intra-bean `this` calls bypass the Spring proxy wrapper; move the inner method to a separate injected bean.'],
    mcqs: [{
      prompt: 'What solves dual-write inconsistency between PostgreSQL and Kafka?',
      options: ['Transactional Outbox table committed atomically with business state', 'Calling Kafka before DB save', 'Removing @Transactional', 'Increasing HTTP timeout'],
      correctIndex: 0,
      explanation: 'Writing both domain state and outbox row in one DB transaction eliminates dual-write partial failures.',
    }],
  },
  {
    id: 'ADV-JAVA-04',
    roleId: 'java_sde1',
    title: 'Hibernate/JPA N+1 Query Elimination & Keyset Pagination',
    summary: 'Lazy `@OneToMany` associations trigger `1` parent query + `N` hidden child queries inside loops/serialization. Fix with `JOIN FETCH`, `@EntityGraph`, or explicit DTO projections (`SELECT new ...`) and keyset pagination `(created_at, id) < (:ts, :id)`.',
    lang: 'java',
    code: `@Query("SELECT t FROM Task t JOIN FETCH t.assignee WHERE t.orgId = :orgId AND (t.createdAt < :cursorTs OR (t.createdAt = :cursorTs AND t.id < :cursorId)) ORDER BY t.createdAt DESC, t.id DESC")
List<Task> findNextPage(UUID orgId, Instant cursorTs, UUID cursorId, Pageable limit);`,
    tradeoff: 'JOIN FETCH with pagination in-memory triggers Hibernate `HHH90003004` full-table load; paginate parent IDs first, then fetch children.',
    pitfall: 'Leaving `spring.jpa.open-in-view=true` holds DB connections open during JSON view rendering.',
    diagram: 'flowchart LR\n  Q1["1. Fetch Page IDs"] --> Q2["2. Fetch Entities/DTOs IN (ids)"] --> API["Bounded O(1) Connection Time"]',
    qa: ['Why disable Spring `open-in-view` in production APIs?', 'It lazily fires hidden SQL queries during HTTP serialization and pins HikariCP database connections across slow client network writes.'],
    mcqs: [{
      prompt: 'What danger occurs when combining Hibernate pagination (`Pageable`) with `@OneToMany JOIN FETCH`?',
      options: ['Hibernate loads all rows into JVM memory and paginates in-app', 'Throws compile error', 'Deletes rows', 'Converts SQL to NoSQL'],
      correctIndex: 0,
      explanation: 'Fetch paginated IDs first or use DTO queries cleanly.',
    }],
  },
  {
    id: 'ADV-JAVA-05',
    roleId: 'java_sde1',
    title: 'Distributed Rate Limiting (Token Bucket & Sliding Window Lua)',
    summary: 'In multi-instance APIs, per-JVM maps fail to enforce global limits. Implement atomic Token Bucket or Sliding Window counters inside Redis via a single Lua script so `GET` + `DECR/EXPIRE` execute atomically without race conditions.',
    lang: 'lua',
    code: `-- Atomic Redis Sliding Window / Token check
local count = redis.call("INCR", KEYS[1])
if count == 1 then redis.call("PEXPIRE", KEYS[1], tonumber(ARGV[1])) end
return count <= tonumber(ARGV[2]) and 1 or 0`,
    tradeoff: 'Redis Lua is atomic and fast (<1ms), while fixed-window counters can permit 2x bursts across boundary edges unless sliding log/leaky bucket is used.',
    pitfall: 'Doing `GET` in Java, checking limit, then calling `INCR`—concurrent requests race past the quota.',
    diagram: 'flowchart LR\n  Req["API Nodes"] --> Redis["Redis Single-Threaded Lua"] -->|Allowed| App["Handler"]\n  Redis -->|Exceeded| R429["HTTP 429 + Retry-After"]',
    qa: ['What HTTP header should always accompany HTTP 429 responses?', '`Retry-After` (and optional `X-RateLimit-Remaining`/`Reset`) so well-behaved clients back off properly.'],
    mcqs: [{
      prompt: 'Why execute Redis rate-limit check-and-increment inside a Lua script?',
      options: ['Executes atomically without race windows between reads and writes', 'Compresses JSON automatically', 'Bypasses TLS', 'Stores SQL schemas'],
      correctIndex: 0,
      explanation: 'Redis processes Lua scripts atomically on its single command loop.',
    }],
  },
  {
    id: 'ADV-JAVA-06',
    roleId: 'java_sde1',
    title: 'Idempotent Payment & Mutation Engine (`Idempotency-Key`)',
    summary: 'Mobile clients & gateways retry timed-out POST requests. Persist `(tenant_id, idempotency_key)` with unique index + request hash + stored response payload. Return cached response on duplicate key, or `409/422` if payload hash differs.',
    lang: 'java',
    code: `// Enforce unique constraint (org_id, idem_key) before external side effects
IdempotencyRecord rec = repo.tryInsertInProgress(orgId, key, sha256(body));
if (!rec.isNewOwner()) {
    if (!rec.bodyHash().equals(sha256(body))) throw new Conflict422Exception();
    return rec.isCompleted() ? rec.cachedResponse() : throwInFlight409();
}`,
    tradeoff: 'Storing response snapshots costs modest DB storage and guarantees exact-once business effect across network retries.',
    pitfall: 'Forgetting to compare request payload hash allows an accidental key reuse to silently return wrong results.',
    diagram: 'flowchart LR\n  P["POST + Idempotency-Key"] --> U{"Unique Key Insert?"}\n  U -->|New| Exec["Run Payment + Save Resp"]\n  U -->|Exists| Replay["Return Cached Snapshot"]',
    qa: ['What if a client retries while the first identical request is still running?', 'Return `409 Conflict` (or `425 Too Early`) with Retry-After rather than executing a parallel duplicate payment.'],
    mcqs: [{
      prompt: 'What happens when the same Idempotency-Key arrives with a DIFFERENT request body?',
      options: ['Reject with 422/409 parameter mismatch error', 'Overwrite first result silently', 'Run second mutation anyway', 'Delete table'],
      correctIndex: 0,
      explanation: 'Verifying payload SHA-256 hash protects clients from accidental key collisions.',
    }],
  },
  {
    id: 'ADV-JAVA-07',
    roleId: 'java_sde1',
    title: 'Distributed Locks, GC Pauses & Fencing Tokens',
    summary: 'Distributed locks (`SET key val NX PX`) can break if Worker A freezes in a long GC pause, its TTL expires, Worker B acquires the lock, and Worker A wakes up and overwrites storage! Always pair leases with monotonically increasing **fencing tokens** checked by storage/DB.',
    lang: 'sql',
    code: `-- Storage layer enforces fencing token monotonicity:
UPDATE critical_resource
SET payload = $1, last_fence_token = $2
WHERE id = $3 AND last_fence_token < $2;`,
    tradeoff: 'DB optimistic locking + fencing tokens beat naked Redis leases whenever correctness matters more than sub-ms throughput.',
    pitfall: 'Deleting a Redis lock with plain `DEL` instead of comparing lock owner UUID deletes someone else\'s active lock.',
    diagram: 'flowchart LR\n  W1["Worker A (token 33, GC paused)"] -->|Rejected: 33 < 34| DB[("Storage (last=34)")]\n  W2["Worker B (token 34)"] -->|Accepted| DB',
    qa: ['How do you safely release a Redis lock only if you still own it?', 'Use a Lua script checking `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) end`.'],
    mcqs: [{
      prompt: 'What prevents a GC-paused worker from corrupting storage after its lock lease expires?',
      options: ['Monotonically increasing fencing token validated by the storage layer', 'Increasing client JS timeout', 'Setting TTL to infinity', 'Removing indexes'],
      correctIndex: 0,
      explanation: 'The storage engine rejects stale writes carrying older fencing tokens.',
    }],
  },
  {
    id: 'ADV-JAVA-08',
    roleId: 'java_sde1',
    title: 'Graceful Shutdown, Backpressure & Bounded Thread Pools',
    summary: 'Unbounded `Executors.newCachedThreadPool()` or unbounded `LinkedBlockingQueue` collapses JVMs under downstream slowness with `OutOfMemoryError`. Bound queue sizes explicitly, apply `CallerRunsPolicy` or fail fast `429/503`, and enable `server.shutdown=graceful` draining in-flight requests on `SIGTERM`.',
    lang: 'java',
    code: `ThreadPoolExecutor bounded = new ThreadPoolExecutor(
    8, 16, 60L, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(200),
    new ThreadPoolExecutor.AbortPolicy() // fail fast with 503 under overload!
);`,
    tradeoff: 'Failing fast (`AbortPolicy` -> 503) protects healthy latency for accepted requests instead of timing out all queued callers.',
    pitfall: 'Using default Spring shutdown (`immediate`) kills active DB transactions mid-flight during rolling deploys.',
    diagram: 'flowchart LR\n  Sig["SIGTERM"] --> StopNew["Stop New Ingress (503)"] --> Drain["Finish Active Txns (<=30s)"] --> Exit["Clean Exit 0"]',
    qa: ['Why prefer a bounded ArrayBlockingQueue over an unbounded LinkedBlockingQueue?', 'Unbounded queues hide downstream bottlenecks until heap fills with stale timed-out requests causing OOM crashes.'],
    mcqs: [{
      prompt: 'What happens under overload with an unbounded Executor queue?',
      options: ['Memory grows unboundedly with queued stale tasks until OOM', 'Latency drops to 0', 'Queries run faster', 'CPU drops to idle'],
      correctIndex: 0,
      explanation: 'Bounded queues enforce backpressure cleanly.',
    }],
  },
  {
    id: 'ADV-JAVA-09',
    roleId: 'java_sde1',
    title: 'Kafka Consumer Groups, Offsets, Rebalancing & DLQs',
    summary: 'Partition ordering is guaranteed *per partition* via partition key (`org_id`). Never auto-commit offsets before durable processing; isolate poison-pill messages into Dead-Letter Topics after bounded retries so a single bad payload never stalls the entire partition.',
    lang: 'java',
    code: `// Partition by org_id so all events for one tenant stay strictly ordered
kafkaTemplate.send("order-events", order.orgId().toString(), eventPayload);`,
    tradeoff: 'CooperativeStickyAssignor minimizes stop-the-world consumer group rebalances during deployments.',
    pitfall: 'Throwing uncaught deserialization exceptions inside an infinite retry loop stalls partition lag forever.',
    diagram: 'flowchart LR\n  P["Producer (key=orgId)"] --> T["Topic Partitions"] --> C["Consumer Group"]\n  C -->|Poison Pill| DLQ["Dead-Letter Topic"]',
    qa: ['How do you scale Kafka consumer throughput beyond partition count?', 'You cannot scale one consumer group past its partition count; decouple slow external I/O or increase partitions deliberately.'],
    mcqs: [{
      prompt: 'What happens if 1 consumer group has 6 consumers on a 4-partition topic?',
      options: ['4 consumers read 1 partition each; 2 remain idle standby', 'All 6 share every partition concurrently', 'Kafka crashes', 'Messages duplicate 6x'],
      correctIndex: 0,
      explanation: 'Each partition is assigned to at most one consumer within a single consumer group.',
    }],
  },
  {
    id: 'ADV-JAVA-10',
    roleId: 'java_sde1',
    title: 'Real Integration Testing with Testcontainers (PostgreSQL & Redis)',
    summary: 'Mocking repositories or using H2 hides real PostgreSQL behaviors (`SKIP LOCKED`, `ON CONFLICT`, JSONB, Flyway migrations). Spin ephemeral Docker PostgreSQL/Redis containers cleanly via Testcontainers in JUnit 5 `@ServiceConnection`.',
    lang: 'java',
    code: `@Testcontainers
@SpringBootTest
class OrderRepoIntegrationTest {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");
}`,
    tradeoff: 'Testcontainers adds a few seconds on suite boot while catching migration, constraint, and SQL dialect bugs before production.',
    pitfall: 'Testing against H2 in-memory mode gives false confidence on PostgreSQL-specific syntax and locking.',
    diagram: 'flowchart LR\n  J["JUnit 5"] --> TC["Testcontainers Docker"] --> PG["Real Postgres 16 + Flyway"] --> Assert["Verify Txns & Constraints"]',
    qa: ['Why avoid H2 for testing PostgreSQL services?', 'H2 handles isolation levels, indexes, JSONB, and `ON CONFLICT` differently from real PostgreSQL.'],
    mcqs: [{
      prompt: 'What is the main risk of testing PostgreSQL queries only with H2 in-memory DB?',
      options: ['Dialect/locking/migration differences cause false positives in CI', 'H2 costs $100/month', 'H2 requires Kubernetes', 'H2 disables JUnit'],
      correctIndex: 0,
      explanation: 'Real containerized PostgreSQL matches production behavior cleanly.',
    }],
  },
  {
    id: 'ADV-JAVA-11',
    roleId: 'java_sde1',
    title: 'Observability: OpenTelemetry Traces, Metrics & Tail Latency',
    summary: 'Logs without correlation IDs fail in distributed services. Propagate W3C `traceparent` headers automatically with OpenTelemetry / Micrometer, expose Prometheus histograms for p95/p99 latency (never averages alone!), and watch HikariCP active connection saturation.',
    lang: 'java',
    code: `// Structured log + correlation context automatically bound in MDC:
log.info("payment_settled orderId={} durationMs={} status={}", orderId, elapsedMs, status);`,
    tradeoff: 'High-cardinality labels (like `user_id`) in Prometheus metrics explode time-series memory; put IDs in logs/traces, bounded enums in metrics.',
    pitfall: 'Putting `userId` or `requestId` as a Prometheus metric tag crashes metrics collectors.',
    diagram: 'flowchart LR\n  Req["HTTP + traceparent"] --> App["Service + OTel Span"] --> P["Prom p99 + Logs + Jaeger Trace"]',
    qa: ['Why must Prometheus metric labels NEVER include unbounded IDs like `user_id`?', 'Every unique label combination creates a new time series, exploding cardinality and crashing Prometheus RAM.'],
    mcqs: [{
      prompt: 'Where do unbounded identifiers like user_id or order_id belong cleanly?',
      options: ['Structured logs and distributed trace attributes (never Prometheus labels)', 'Prometheus metric names', 'DNS TXT records', 'HTTP status codes'],
      correctIndex: 0,
      explanation: 'Keep Prometheus metric labels low-cardinality.',
    }],
  },
  {
    id: 'ADV-JAVA-12',
    roleId: 'java_sde1',
    title: 'Machine Coding Round: SOLID Clean OO Design Under 90 Minutes',
    summary: 'SDE-1 Machine Coding rounds test clarity, extensibility, thread-safety, and working driver tests in 90 minutes (Rate Limiter, Parking Lot, Splitwise, In-Memory Cache). Start with clean domain interfaces, `ConcurrentHashMap` thread safety, Strategy pattern for pluggable rules, and zero over-engineered frameworks.',
    lang: 'java',
    code: `public interface EvictionPolicy<K> {
    void keyAccessed(K key);
    K evictKey();
}`,
    tradeoff: 'Clean Strategy + Repository interfaces in-memory let you add new pricing/eviction rules in 10 lines without breaking callers.',
    pitfall: 'Spending 45 minutes writing REST boilerplate before implementing and running core domain tests.',
    diagram: 'flowchart LR\n  Driver["Main Driver + Unit Tests"] --> Service["Core Service"] --> Policy["Pluggable Strategy Interface"]',
    qa: ['What matters most in a 90-minute Java Machine Coding interview?', 'Runnable working demo + clean extensible domain separation + thread safety + explicit edge-case handling.'],
    mcqs: [{
      prompt: 'First priority in a 90-minute LLD machine coding round:',
      options: ['Clean core entities, interfaces, thread safety, and runnable unit/driver tests', 'Installing 12 external libraries', 'Writing HTML CSS first', 'Adding Kubernetes YAML'],
      correctIndex: 0,
      explanation: 'Working clean core OOP + verifiable test output wins machine coding rounds.',
    }],
  },

  // ================= BACKEND + AUTOMATION (12) =================
  {
    id: 'ADV-AUTO-01',
    roleId: 'backend_automation',
    title: 'Lock-Safe Background Workers (`FOR UPDATE SKIP LOCKED`)',
    summary: 'Naive `SELECT ... WHERE status="pending"` workers race under multiple replicas, executing jobs twice! `FOR UPDATE SKIP LOCKED` claims distinct unlocked rows atomically in PostgreSQL without blocking peer workers.',
    lang: 'sql',
    code: `WITH next_job AS (
  SELECT id FROM job_queue
  WHERE status = 'queued' AND run_at <= NOW()
  ORDER BY priority DESC, run_at ASC
  FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE job_queue SET status = 'running', locked_at = NOW()
FROM next_job WHERE job_queue.id = next_job.id RETURNING job_queue.*;`,
    tradeoff: 'Postgres `SKIP LOCKED` handles thousands of jobs/min cleanly using your existing ACID DB before needing separate Redis/RabbitMQ infra.',
    pitfall: 'Leaving crashed workers in `running` forever—always run a visibility timeout reaper resetting stale `locked_at`.',
    diagram: 'flowchart LR\n  W1["Worker 1"] -->|Locks Row 1| Q[("job_queue")]\n  W2["Worker 2"] -->|SKIP LOCKED -> Row 2| Q',
    qa: ['How do you recover jobs if a worker container gets OOMKilled mid-execution?', 'Record `locked_at` and periodically reset `running` rows whose lease expired back to `queued` with attempt count incremented.'],
    mcqs: [{
      prompt: 'What does `FOR UPDATE SKIP LOCKED` guarantee across concurrent job workers?',
      options: ['Each worker claims a distinct unlocked row without waiting or double-processing', 'Rows are deleted', 'Transactions become read-only', 'Indexes are dropped'],
      correctIndex: 0,
      explanation: 'SKIP LOCKED skips rows locked by sibling transactions immediately.',
    }],
  },
  {
    id: 'ADV-AUTO-02',
    roleId: 'backend_automation',
    title: 'Zero-Flake Playwright Architecture & Web-First Assertions',
    summary: 'Flaky E2E tests destroy CI trust. Ban arbitrary `waitForTimeout(2000)` sleeps; use semantic role/label locators (`getByRole`, `getByLabel`), auto-retrying web-first assertions (`await expect(loc).toBeVisible()`), isolated fresh browser contexts per test, and Playwright Trace Viewer artifacts on failure.',
    lang: 'ts',
    code: `// Deterministic web-first wait + network verification
const respPromise = page.waitForResponse((r) => r.url().includes('/api/jobs') && r.status() === 201);
await page.getByRole('button', { name: 'Create Job' }).click();
await respPromise;
await expect(page.getByRole('status')).toContainText('Created');`,
    tradeoff: 'Intercepting/waiting on deterministic responses + ARIA roles keeps E2E suites fast and rock-solid on slower CI runners.',
    pitfall: 'Sharing mutable DB state across parallel Playwright workers causes random race failures.',
    diagram: 'flowchart LR\n  Test["Isolated Browser Context"] --> Wait["Event/Response Wait"] --> Assert["Auto-Retry Web Assertion"] --> Trace["Failure Trace Zip"]',
    qa: ['Why are `page.waitForTimeout(3000)` calls forbidden in reliable automation?', 'Fixed sleeps waste CI time when fast and still flake randomly under CI CPU load spikes; web-first assertions retry up to timeout intelligently.'],
    mcqs: [{
      prompt: 'Best replacement for brittle CSS selectors like `.btn-1 > div:nth-child(3)` in Playwright?',
      options: ['User-facing ARIA locators (`getByRole`, `getByLabel`)', 'sleep(5000)', 'XPath absolute root paths', 'Pixel coordinates'],
      correctIndex: 0,
      explanation: 'Role/label locators validate accessibility and survive layout refactors.',
    }],
  },
  {
    id: 'ADV-AUTO-03',
    roleId: 'backend_automation',
    title: 'Webhook Ingestion: HMAC-SHA256 Signatures & Replay Defense',
    summary: 'Anyone on the internet can POST fake payloads to your public `/webhooks/stripe` endpoint. Verify `HMAC-SHA256(rawBodyBytes, secret)` using constant-time comparison (`crypto.timingSafeEqual`), check timestamp skew (`<= 5 min`), and enqueue immediately returning `202 Accepted`.',
    lang: 'ts',
    code: `const expected = crypto.createHmac('sha256', secret).update(rawBodyBuffer).digest();
const actual = Buffer.from(sigHeader, 'hex');
if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
  return res.status(401).json({ error: 'Invalid webhook signature' });
}`,
    tradeoff: 'Computing HMAC over the parsed+re-serialized JSON breaks if whitespace/key ordering differs—ALWAYS verify against exact raw bytes.',
    pitfall: 'Using `===` string comparison leaks signature bytes via timing side-channels.',
    diagram: 'flowchart LR\n  WH["Webhook POST (raw bytes)"] --> Verify["HMAC + timingSafeEqual + Timestamp"] --> Ack["202 + Enqueue"] --> Worker["Idempotent Handler"]',
    qa: ['Why must webhook handlers avoid heavy DB processing synchronously before returning HTTP 200/202?', 'Webhook providers time out in 3–5 seconds and aggressively retry, flooding your server; enqueue quickly and process asynchronously.'],
    mcqs: [{
      prompt: 'What must HMAC signature verification hash against?',
      options: ['The exact raw unparsed HTTP request body bytes', 'Re-stringified JSON object', 'Only query parameters', 'User-Agent header'],
      correctIndex: 0,
      explanation: 'JSON parsing/stringifying alters whitespace/key order and invalidates signatures.',
    }],
  },
  {
    id: 'ADV-AUTO-04',
    roleId: 'backend_automation',
    title: 'Exponential Backoff, Full Jitter & Circuit Breakers',
    summary: 'Fixed-interval retries cause synchronized "thundering herd" spikes that kill recovering downstream APIs. Combine exponential backoff + full random jitter + retry limits on idempotent errors (`429`, `503`), and open a Circuit Breaker cleanly when downstream failure rate crosses threshold.',
    lang: 'ts',
    code: `function computeDelayMs(attempt: number, baseMs = 200, maxMs = 15_000): number {
  const cap = Math.min(maxMs, baseMs * 2 ** attempt);
  return Math.floor(Math.random() * cap); // Full jitter spreads retries evenly
}`,
    tradeoff: 'Circuit breakers fail fast locally when downstream is down instead of exhausting local socket/thread pools waiting 30s per request.',
    pitfall: 'Retrying `400 Bad Request` or `401 Unauthorized` wastes quota forever since those errors never self-heal.',
    diagram: 'flowchart LR\n  Closed["Closed (Normal)"] -->|Error % > Threshold| Open["Open (Fail Fast)"] -->|Cooldown Timer| Half["Half-Open Probe"] -->|Success| Closed',
    qa: ['Which HTTP status codes should NEVER trigger automatic retries?', 'Client errors like `400`, `401`, `403`, `404`, `422`—except `429` (with `Retry-After`) and `408`.'],
    mcqs: [{
      prompt: 'Why add random jitter to exponential backoff?',
      options: ['Prevents synchronized retry storms ("thundering herd") from hammering recovering servers', 'Reduces JSON size', 'Skips TLS checks', 'Increases CPU clock'],
      correctIndex: 0,
      explanation: 'Jitter spreads retry waves evenly across time.',
    }],
  },
  {
    id: 'ADV-AUTO-05',
    roleId: 'backend_automation',
    title: 'API Contract & Schema Fuzz Testing (Zod / OpenAPI / Schemathesis)',
    summary: 'Unit tests only check inputs you remember. Use strict Zod/Pydantic schemas + property/contract fuzzing to throw boundary strings, nulls, oversized arrays, and unicode edge cases at every API endpoint, failing CI if any 500 Internal Server Error occurs.',
    lang: 'ts',
    code: `const JobInputSchema = z.object({
  url: z.string().url().refine((u) => u.startsWith('https://'), 'HTTPS only'),
  maxRetries: z.number().int().min(0).max(10),
}).strict();`,
    tradeoff: '`.strict()` rejects unexpected extra JSON fields upfront instead of silently ignoring typos or mass-assignment attacks.',
    pitfall: 'Trusting frontend TypeScript interfaces at runtime without backend schema validation.',
    diagram: 'flowchart LR\n  Spec["OpenAPI / Zod Schema"] --> Gen["Boundary & Invalid Payloads"] --> API["Test Server"] --> Check["Assert 4xx (Zero 500s)"]',
    qa: ['Why are TypeScript types insufficient protection on backend API endpoints?', 'TypeScript types vanish at compile time; raw runtime JSON from the network must be parsed with Zod/Pydantic.'],
    mcqs: [{
      prompt: 'What does `z.object(...).strict()` prevent cleanly?',
      options: ['Unexpected extra fields / mass-assignment keys slipping into handlers', 'CSS overflows', 'TLS negotiation', 'Port binding'],
      correctIndex: 0,
      explanation: 'Strict schema parsing rejects unknown keys explicitly.',
    }],
  },
  {
    id: 'ADV-AUTO-06',
    roleId: 'backend_automation',
    title: 'Synthetic Monitoring Canaries & Automated Alert Deduplication',
    summary: 'Don\'t wait for users to report broken logins or checkout flows. Schedule lightweight Playwright/API synthetic probes every 5 minutes against staging/prod, and group identical alert fingerprints with cooldown windows (`Heimdall` pattern) so on-call stays alert rather than fatigued.',
    lang: 'ts',
    code: `const fingerprint = sha256(\`\${ruleId}:\${service}:\${region}\`);
if (await isInsideCooldown(fingerprint)) {
  return incrementOccurrenceCount(fingerprint); // Deduplicate noisy alert flood
}`,
    tradeoff: 'Cooldown deduplication suppresses storm noise while preserving accurate incident frequency metrics.',
    pitfall: 'Running synthetic probes against live payment/production write endpoints without dedicated test-tenant isolation.',
    diagram: 'flowchart LR\n  Probe["Scheduled Synthetic Canary"] -->|Fail| Dedup["Fingerprint + Cooldown"] -->|New Incident| Alert["Slack / Pager"]',
    qa: ['How do you prevent alert fatigue when a database blip triggers 500 errors/second?', 'Hash normalized error dimensions into an incident fingerprint with cooldown deduplication + recovery resolution events.'],
    mcqs: [{
      prompt: 'Key purpose of incident fingerprint deduplication:',
      options: ['Aggregate repeated identical failures into one tracked incident with count', 'Silence all alerts permanently', 'Delete database logs', 'Disable health checks'],
      correctIndex: 0,
      explanation: 'Deduplication preserves signal while tracking occurrence counts.',
    }],
  },
  {
    id: 'ADV-AUTO-07',
    roleId: 'backend_automation',
    title: 'Playwright Network Interception, HAR Mocking & Speedup',
    summary: 'Slow flaky third-party APIs can ruin CI suites. Use `page.route()` to stub external OAuth/payment gateways cleanly with realistic error/timeout responses (`status: 503`, `route.abort("timedout")`) and verify your app\'s graceful error UX!',
    lang: 'ts',
    code: `await page.route('**/api/v1/billing', (route) =>
  route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"upstream down"}' }),
);`,
    tradeoff: 'Mock external third-party APIs in PR CI while keeping your *own* backend real via Testcontainers.',
    pitfall: 'Mocking your own app\'s backend endpoints hides real serialization and SQL bugs.',
    diagram: 'flowchart LR\n  Browser["App under Test"] -->|Own API| RealBE["Real Test Backend"]\n  Browser -->|External 3P| Route["page.route Mock (503/Latency)"]',
    qa: ['Which boundaries should `page.route()` stub vs keep real in E2E suites?', 'Keep your own backend + DB real; stub external third-party SaaS APIs and fault-injection scenarios cleanly.'],
    mcqs: [{
      prompt: 'How do you verify your UI handles a 503 server outage reliably in Playwright?',
      options: ['Intercept the endpoint with `page.route` returning 503 and assert UI fallback alert', 'Unplug office router', 'Delete database in prod', 'Wait 60 seconds'],
      correctIndex: 0,
      explanation: 'Deterministic fault injection tests error resilience repeatably.',
    }],
  },
  {
    id: 'ADV-AUTO-08',
    roleId: 'backend_automation',
    title: 'GitHub Actions Matrix CI, Parallel Sharding & Caching',
    summary: 'Slow 25-minute CI kills developer velocity. Cache `~/.npm`/`~/.cache/ms-playwright`, split Playwright tests across 4 parallel matrix shards (`--shard=${{ matrix.shard }}/4`), upload failure traces only on failure, and enforce branch protection gates.',
    lang: 'yaml',
    code: `strategy:
  fail-fast: false
  matrix:
    shard: [1, 2, 3, 4]
steps:
  - run: npx playwright test --shard=\${{ matrix.shard }}/4`,
    tradeoff: 'Sharding + dependency caching cuts CI wall-clock latency by 3–4x while merging shard blob reports cleanly.',
    pitfall: 'Setting `fail-fast: true` hides failures in shards 2–4 when shard 1 fails.',
    diagram: 'flowchart LR\n  PR["Pull Request"] --> Lint["Lint + Typecheck"] --> Matrix["4x Sharded E2E Matrix"] --> Gate["Merge Ready"]',
    qa: ['Why set `fail-fast: false` on sharded E2E CI matrices?', 'So remaining shards finish and report all failures in one pass instead of masking multiple broken specs.'],
    mcqs: [{
      prompt: 'Command flag to split Playwright execution cleanly across 4 parallel CI runners:',
      options: ['--shard=1/4 .. 4/4', '--sleep=4', '--skip-errors', '--single-thread'],
      correctIndex: 0,
      explanation: 'Playwright built-in sharding distributes test files evenly.',
    }],
  },
  {
    id: 'ADV-AUTO-09',
    roleId: 'backend_automation',
    title: 'Headless Crawling Ethics, Rate Limits & ETag Conditional Sync',
    summary: 'Never hammer external APIs or sites blindly. Honor `robots.txt`, enforce per-domain token buckets, store `ETag` and `Last-Modified` headers so unchanged fetches return `304 Not Modified` without burning API rate-limit quotas.',
    lang: 'ts',
    code: `const headers: Record<string, string> = {};
if (repo.etag) headers['If-None-Match'] = repo.etag;
const resp = await fetch(repo.url, { headers });
if (resp.status === 304) return { changed: false };`,
    tradeoff: 'Conditional `If-None-Match` (`304`) cuts bandwidth and preserves GitHub API limits dramatically in sync workers (`RepoTracker` pattern).',
    pitfall: 'Bypassing CAPTCHAs or ignoring `429 Retry-After` gets server IPs permanently banned.',
    diagram: 'flowchart LR\n  Sync["Worker + Saved ETag"] -->|If-None-Match| API["GitHub API"] -->|304 Not Modified| Done["Zero Quota Cost"]',
    qa: ['What HTTP header + status pair saves GitHub API rate limits on unchanged polling?', 'Send `If-None-Match: <etag>` and handle `304 Not Modified` (doesn\'t count against core REST quota).'],
    mcqs: [{
      prompt: 'What status code indicates cached resource hasn\'t changed on ETag validation?',
      options: ['304 Not Modified', '500 Server Error', '403 Forbidden', '201 Created'],
      correctIndex: 0,
      explanation: '304 confirms no changes and saves transfer + quota.',
    }],
  },
  {
    id: 'ADV-AUTO-10',
    roleId: 'backend_automation',
    title: 'Zero-Trust Secrets Management, Rotation & OIDC Auth',
    summary: 'Never embed `.env` secrets or long-lived cloud keys in repo files or CI variables when OIDC workload identity exists. Rotate webhook/JWT secrets with dual-key verification windows (accept `current` OR `previous` signing key during rotation) for zero downtime.',
    lang: 'ts',
    code: `const validSecrets = [env.JWT_CURRENT_SECRET, env.JWT_PREVIOUS_SECRET].filter(Boolean);
const verified = validSecrets.some((sec) => verifySignature(token, sec));`,
    tradeoff: 'Dual-key grace windows let teams rotate compromised/scheduled keys cleanly without logging out active users mid-session.',
    pitfall: 'Logging `process.env` or request `Authorization` headers in error telemetry.',
    diagram: 'flowchart LR\n  Sign["Sign With New Key"] --> Verify{"Verify Current OR Prev Key"} --> Drop["Retire Old Key After TTL"]',
    qa: ['How do you rotate a webhook/JWT signing secret with zero downtime?', 'Verify against both `[newKey, oldKey]` while signing with `newKey`, then drop `oldKey` once max token/retry TTL passes.'],
    mcqs: [{
      prompt: 'How does GitHub Actions avoid storing long-lived static AWS/GCP keys?',
      options: ['Short-lived OIDC federation tokens exchanged per workflow run', 'Committing .env.prod cleanly', 'Emailing passwords', 'Base64 encoding in README'],
      correctIndex: 0,
      explanation: 'OIDC issues ephemeral scoped credentials without static secrets.',
    }],
  },
  {
    id: 'ADV-AUTO-11',
    roleId: 'backend_automation',
    title: 'Chaos & Fault Injection Testing on Backend Dependencies',
    summary: 'Code that only passes when Redis and Postgres reply in 2ms breaks dramatically in production. Test timeout cancellation (`AbortSignal.timeout(3000)`), connection pool exhaustion, and partial downstream drops before shipping.',
    lang: 'ts',
    code: `const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
// Never await external HTTP calls without an explicit timeout!`,
    tradeoff: 'Short explicit timeouts prevent thread/socket pileups during partial brownouts.',
    pitfall: 'Node `fetch` or Python `requests.get(url)` without `timeout=` hangs sockets indefinitely on dropped packets.',
    diagram: 'flowchart LR\n  Call["Outbound HTTP + Timeout(3s)"] -->|Brownout > 3s| Abort["AbortSignal Cancel"] --> Fallback["Degrade / Retry"]',
    qa: ['Why is calling `requests.get(url)` without `timeout` dangerous in Python services?', 'If the remote TCP peer hangs silently, worker processes block forever until the whole service freezes.'],
    mcqs: [{
      prompt: 'Why specify `AbortSignal.timeout(...)` on every external HTTP call?',
      options: ['Prevents hanging requests from exhausting sockets/workers during brownouts', 'Bypasses DNS', 'Doubles response payload', 'Disables HTTPS'],
      correctIndex: 0,
      explanation: 'Explicit timeouts bound resource hold duration strictly.',
    }],
  },
  {
    id: 'ADV-AUTO-12',
    roleId: 'backend_automation',
    title: 'Automated Schema Migrations Without Downtime (Expand-Contract)',
    summary: 'Renaming or dropping a live column (`ALTER TABLE RENAME COLUMN`) breaks the currently-running older app pods during rolling deployment! Always execute **Expand -> Backfill -> Switch Code -> Contract (drop old column)** across separate safe releases.',
    lang: 'sql',
    code: `-- Step 1 (Expand): add nullable new column + dual-write in new app
ALTER TABLE users ADD COLUMN full_name TEXT;
-- Use CONCURRENTLY for Postgres indexes so writes are never locked!
CREATE INDEX CONCURRENTLY idx_users_org_created ON users(org_id, created_at);`,
    tradeoff: 'Expand-contract takes two deploys instead of one while guaranteeing zero-downtime rolling upgrades.',
    pitfall: 'Running `CREATE INDEX` without `CONCURRENTLY` on a large table blocks all `INSERT`/`UPDATE`/`DELETE` writes.',
    diagram: 'flowchart LR\n  S1["1. Expand (Add Col + Dual Write)"] --> S2["2. Backfill Nulls"] --> S3["3. Read New Col"] --> S4["4. Drop Old Col"]',
    qa: ['What happens if you run plain `CREATE INDEX` on a 50M-row live Postgres table?', 'Postgres acquires a `SHARE` lock blocking every concurrent write (`INSERT`/`UPDATE`/`DELETE`) until index build completes; use `CREATE INDEX CONCURRENTLY`.'],
    mcqs: [{
      prompt: 'Why use `CREATE INDEX CONCURRENTLY` on live PostgreSQL tables?',
      options: ['Builds the index without locking concurrent INSERT/UPDATE/DELETE writes', 'Deletes duplicate rows', 'Skips disk writes', 'Converts table to JSON'],
      correctIndex: 0,
      explanation: 'CONCURRENTLY keeps table writes unblocked during builds.',
    }],
  },

  // ================= FULL-STACK WEB (12) =================
  {
    id: 'ADV-FS-01',
    roleId: 'fullstack_web',
    title: 'Browser Rendering Pipeline & Core Web Vitals (LCP, INP, CLS)',
    summary: 'Understand how Style -> Layout -> Paint -> Composite work on the main thread. Keep **INP < 200ms** by avoiding synchronous forced reflows inside event handlers, reserve explicit `aspect-ratio`/dimensions for images (**CLS < 0.1**), and preload critical hero resources (**LCP < 2.5s**).',
    lang: 'css',
    code: `/* Only animate compositor properties (transform, opacity) — never top/left/width */
.card {
  transition: transform 150ms ease, opacity 150ms ease;
}
.hero-img { width: 100%; height: auto; aspect-ratio: 16 / 9; }`,
    tradeoff: 'Animating `transform` stays on the GPU compositor avoiding expensive per-frame Layout/Paint recalculations.',
    pitfall: 'Reading `element.offsetHeight` immediately after mutating `style.width` inside a loop causes layout thrashing.',
    diagram: 'flowchart LR\n  JS["JS / Input"] --> Style["Style Calc"] --> Layout["Layout (Avoid Thrashing)"] --> Paint --> Comp["GPU Composite"]',
    qa: ['What causes Cumulative Layout Shift (CLS) and how do you eliminate it?', 'Media or async banners inserting without reserved height/aspect-ratio; reserve explicit geometry or `min-height` upfront.'],
    mcqs: [{
      prompt: 'Which CSS properties animate cheaply on the GPU compositor without triggering Layout?',
      options: ['transform and opacity', 'width and margin-top', 'top and height', 'font-size and border-width'],
      correctIndex: 0,
      explanation: 'transform and opacity skip Layout and Paint phases.',
    }],
  },
  {
    id: 'ADV-FS-02',
    roleId: 'fullstack_web',
    title: 'React 19 State Architecture: Eliminating Stale Effects & Cascading Renders',
    summary: 'Never mirror props into state inside `useEffect` (`setState` inside `useEffect` triggers double renders and stale bugs). Derive values directly during render, use `key={id}` when switching entity forms, and keep async fetch effects race-safe with `AbortController`.',
    lang: 'tsx',
    code: `// Derive directly during render instead of useEffect + setState!
const fullName = \`\${firstName} \${lastName}\`.trim();
// Reset component cleanly when entity changes via key prop:
// <ProfileEditor key={userId} userId={userId} />`,
    tradeoff: 'Keyed remounting + render-time derivation eliminates entire classes of stale state and infinite effect loops.',
    pitfall: 'Firing async requests in `useEffect` without ignoring aborted/superseded responses lets slow earlier requests overwrite newer selections.',
    diagram: 'flowchart LR\n  State["Source State"] -->|Derived in Render| UI["Clean UI (Zero Sync Effect)"]\n  ID["Entity ID Change"] -->|React key={id}| Remount["Clean Fresh State"]',
    qa: ['How do you prevent an earlier slow `fetch` inside `useEffect` from overwriting a newer selection?', 'Pass `const ctrl = new AbortController()` (`signal: ctrl.signal`) and call `ctrl.abort()` in the effect cleanup.'],
    mcqs: [{
      prompt: 'Cleanest way to reset child form draft state when `selectedItem.id` changes in React:',
      options: ['Pass `key={selectedItem.id}` on the child component', 'Call 6 setState setters inside useEffect', 'Reload window.location', 'Mutate props directly'],
      correctIndex: 0,
      explanation: 'Changing key cleanly resets local child state in one render.',
    }],
  },
  {
    id: 'ADV-FS-03',
    roleId: 'fullstack_web',
    title: 'XSS Defense, Sanitizer/DOMPurify & Content Security Policy (CSP)',
    summary: 'Never inject unescaped user strings into `innerHTML`, `dangerouslySetInnerHTML`, or `href` attributes (`javascript:alert(1)`). Sanitize rendered Markdown strictly via `DOMPurify` (disallowing raw HTML tags & validating `https://`), and pair with `script-src` + `object-src \'none\'` + `base-uri \'none\'`.',
    lang: 'ts',
    code: `const cleanHtml = DOMPurify.sanitize(rawHtml, {
  ALLOWED_TAGS: ['p', 'strong', 'em', 'code', 'pre', 'a', 'ul', 'li'],
  ALLOWED_ATTR: ['href', 'rel', 'target'],
  ALLOW_DATA_ATTR: false,
});`,
    tradeoff: 'Strict allowlist sanitization + `https://` protocol checks stop stored XSS even if Markdown contains crafted payloads.',
    pitfall: 'Only blocking `<script>` with regex fails trivially against `<img src=x onerror=...>` or `javascript:` URLs.',
    diagram: 'flowchart LR\n  MD["Untrusted Markdown"] --> Strip["Strip Raw HTML Tokens"] --> Purify["DOMPurify Allowlist"] --> Safe["Safe DOM Render"]',
    qa: ['Why are regex `<script>` blacklists broken for XSS prevention?', 'Attackers use `<svg onload=...>`, `<img onerror=...>`, HTML entity encoding, and `javascript:` URIs; use strict allowlist AST sanitization.'],
    mcqs: [{
      prompt: 'Why also validate URL protocols before rendering user-supplied Markdown links?',
      options: ['Blocks `javascript:` and `data:` script execution on link click', 'Faster CSS parsing', 'Enables SQLite', 'Fixes CORS'],
      correctIndex: 0,
      explanation: 'Allowlist `https:` (and optional `mailto:`) strictly.',
    }],
  },
  {
    id: 'ADV-FS-04',
    roleId: 'fullstack_web',
    title: 'Authentication Security: `__Host-` HttpOnly Cookies, CSRF & PKCE',
    summary: 'Storing long-lived JWTs in `localStorage` exposes sessions to any third-party script XSS. Use `__Host-session` cookies with `HttpOnly; Secure; SameSite=Lax; Path=/` (no `Domain`), validate `Origin` / `Sec-Fetch-Site` on mutations against CSRF, and use OAuth 2.1 Authorization Code + PKCE.',
    lang: 'http',
    code: `Set-Cookie: __Host-session=opaque_random_id; HttpOnly; Secure; SameSite=Lax; Path=/`,
    tradeoff: 'Opaque random session IDs in Redis/DB allow instant server-side revocation (`logout everywhere`), unlike stateless JWTs.',
    pitfall: 'Using `SameSite=None` without `Partitioned` or trusting `localStorage` tokens for sensitive banking/SaaS actions.',
    diagram: 'flowchart LR\n  Login["POST /login"] --> Cookie["__Host-session HttpOnly Cookie"] --> API["Verify Session + Same-Origin CSRF Check"]',
    qa: ['What guarantees the `__Host-` cookie prefix?', 'Browsers reject the cookie unless `Secure` is true, `Path=/` is set, and `Domain` is omitted (preventing subdomain cookie injection).'],
    mcqs: [{
      prompt: 'Why prefer `HttpOnly` session cookies over `localStorage` for authentication tokens?',
      options: ['Inaccessible to client JavaScript, shielding tokens from XSS theft', 'Works without HTTPS', 'Bypasses CORS', 'Infinite size limit'],
      correctIndex: 0,
      explanation: 'HttpOnly keeps session credentials unreadable from JS.',
    }],
  },
  {
    id: 'ADV-FS-05',
    roleId: 'fullstack_web',
    title: 'Optimistic UI Updates & Rollback Reconciliation',
    summary: 'Instant interactions feel magical when toggling status or reordering Kanban cards optimistically before the server responds—while cleanly rolling back and surfacing an accessible alert if the API rejects or fails.',
    lang: 'ts',
    code: `const prev = items;
setItems(applyOptimisticMove(items, id, nextStage));
try { await api.moveStage(id, nextStage); }
catch (err) { setItems(prev); toast.error('Move failed — reverted cleanly'); }`,
    tradeoff: 'Optimistic UI boosts perceived INP responsiveness while requiring careful concurrent mutation ordering or version checks.',
    pitfall: 'Mutating optimistic items without storing previous snapshot or handling out-of-order concurrent responses.',
    diagram: 'flowchart LR\n  Click["User Click"] --> Opt["Instant UI Update"] --> Net["Async PATCH"] -->|Fail| Revert["Rollback Snapshot + Toast"]',
    qa: ['What happens if two optimistic toggles fire rapidly before the first network response finishes?', 'Serialize mutations per entity ID or ignore stale responses using monotonic mutation sequence numbers.'],
    mcqs: [{
      prompt: 'Critical requirement whenever applying an optimistic UI update:',
      options: ['Keep rollback snapshot + notify user clearly if server call fails', 'Ignore network failures silently', 'Reload entire browser page', 'Disable buttons forever'],
      correctIndex: 0,
      explanation: 'Honest rollback + error notification prevents silent data loss.',
    }],
  },
  {
    id: 'ADV-FS-06',
    roleId: 'fullstack_web',
    title: 'Real-Time Web: SSE vs WebSockets, Backpressure & Reconnect Jitter',
    summary: 'Server-Sent Events (`EventSource`) stream server->client updates natively over HTTP with automatic reconnect and `Last-Event-ID` catchup—ideal for notifications, feeds, and AI streaming! Reserve WebSockets for bidirectional low-latency collaboration.',
    lang: 'ts',
    code: `// Exponential backoff + jitter prevents thundering-herd WS reconnects after server restart
const waitMs = Math.min(30_000, 500 * 2 ** retryCount) + Math.random() * 500;`,
    tradeoff: 'SSE works seamlessly with standard HTTP load balancers and auth cookies; WebSockets require explicit `Origin` checks on upgrade.',
    pitfall: 'Reconnecting dropped WebSockets synchronously in an un-jittered loop knocks restarted servers back down.',
    diagram: 'flowchart LR\n  Server["SSE / WS Stream"] -->|Drop| Client["Client Wait (Backoff + Jitter)"] -->|Last-Event-ID| Server',
    qa: ['When choose Server-Sent Events (SSE) over WebSockets?', 'For unidirectional server-to-client feeds (alerts, live logs, LLM token streams) where HTTP/2 multiplexing and auto-reconnect shine.'],
    mcqs: [{
      prompt: 'Security check browsers do NOT enforce on WebSocket handshakes (requiring server validation):',
      options: ['CORS (must explicitly validate the Origin header on upgrade)', 'TLS certificate expiry', 'TCP checksums', 'UTF-8 decoding'],
      correctIndex: 0,
      explanation: 'Browsers attach eligible cookies across origins on WS upgrades; validate Origin server-side.',
    }],
  },
  {
    id: 'ADV-FS-07',
    roleId: 'fullstack_web',
    title: 'Accessible Dialogs, Focus Trapping & Keyboard Navigation',
    summary: 'Native `<dialog>.showModal()` gives built-in top-layer stacking, `Escape` key handling, backdrop styling (`::backdrop`), and background `inert` trapping for free! Keep focus visible (`:focus-visible`), restore focus to the trigger on close, and avoid `<div>` clickable hacks.',
    lang: 'tsx',
    code: `// Native modal dialog:
// dialogRef.current?.showModal(); -> Esc cancels, focus trapped automatically!`,
    tradeoff: 'Native `<dialog>` eliminates fragile z-index wars and heavy third-party focus-trap wrappers.',
    pitfall: 'Suppressing `:focus` outlines without `:focus-visible` leaves keyboard users completely blind.',
    diagram: 'flowchart LR\n  Trig["Button"] -->|showModal()| Top["Top-Layer <dialog>"] -->|Esc / Close| Restore["Restore Trigger Focus"]',
    qa: ['What happens to focus when a modal dialog closes cleanly?', 'Focus should return automatically to the button/element that opened the dialog.'],
    mcqs: [{
      prompt: 'Advantage of native `<dialog>.showModal()` over custom `<div class="fixed inset-0">` modals:',
      options: ['Built-in top-layer stacking, background inertness, and Escape handling', 'Automatic SQL caching', 'Bypasses CSS rules', 'Compiles to Rust'],
      correctIndex: 0,
      explanation: 'Native top-layer dialogs handle accessibility semantics cleanly.',
    }],
  },
  {
    id: 'ADV-FS-08',
    roleId: 'fullstack_web',
    title: 'Forms UX: `:user-invalid`, `aria-describedby` & Submit Focus',
    summary: 'Never flash red error borders while a user is still typing their email (`:invalid`). Wait for blur or submit via `:user-invalid`, keep helper text above inputs, link error text in `aria-describedby` only while invalid, and route focus to the first invalid field on failed submit.',
    lang: 'css',
    code: `:is(:user-invalid, .user-invalid-fallback) {
  border-color: var(--accent-danger);
}`,
    tradeoff: 'Post-interaction validation keeps forms calm while typing and guides assistive tech accurately on error.',
    pitfall: 'Disabling submit buttons before validation hides why a form won\'t submit from keyboard and screen-reader users.',
    diagram: 'flowchart LR\n  Type["Typing (Clean)"] --> Blur["Blur / Submit"] --> Check{Valid?}\n  Check -->|No| Focus["Focus 1st Error + aria-invalid=true"]',
    qa: ['Why avoid `:invalid` on raw page load?', 'Required fields start empty and immediately look broken before the user even touches them; use `:user-invalid`.'],
    mcqs: [{
      prompt: 'When should client validation errors appear for a form input?',
      options: ['On blur (after editing) or form submit, clearing dynamically on fix', 'On initial page load before touching', 'Only on page reload', 'Inside browser alert()'],
      correctIndex: 0,
      explanation: 'Deferring until blur/submit avoids premature interruption.',
    }],
  },
  {
    id: 'ADV-FS-09',
    roleId: 'fullstack_web',
    title: 'Offline-First PWAs, Service Workers & IndexedDB Quota Safety',
    summary: 'Combine Workbox precaching for app shells, `CacheFirst` runtime caching for heavy immutable WASM/font assets, `StaleWhileRevalidate` for static metadata, and `navigator.storage.estimate()` monitoring with explicit backup exports when quota reaches >= 80%.',
    lang: 'ts',
    code: `const { usage = 0, quota = 1 } = await navigator.storage?.estimate?.() ?? {};
if (usage / quota >= 0.8) showBackupWarning();`,
    tradeoff: 'Precaching everything (>15MB WASM) slows first install; precache the core shell + runtime-cache heavy WASM modules cleanly.',
    pitfall: 'Deploying a Service Worker with `skipWaiting: true` unconditionally mid-session breaks lazy-loaded chunk hashes for open tabs.',
    diagram: 'flowchart LR\n  Req["Asset Request"] --> SW["Workbox SW"] -->|Precache Hit| Cache["Instant Local Shell"]\n  SW -->|HashRouter| Index["Offline Navigation Fallback"]',
    qa: ['Why use `HashRouter` on static GitHub Pages subpaths?', 'Refreshing `/app/roadmap` with BrowserRouter returns GitHub Pages 404 unless hacky 404.html tricks are used; `HashRouter` routes cleanly offline and online.'],
    mcqs: [{
      prompt: 'What happens if a Service Worker skips waiting immediately while user has an old tab open?',
      options: ['Old tab requesting new lazy chunk hashes can break mid-session; prompt reload cleanly', 'Database encrypts', 'CSS deletes', 'CPU overheats'],
      correctIndex: 0,
      explanation: 'Prompting `"Update ready — Reload"` keeps open tabs consistent.',
    }],
  },
  {
    id: 'ADV-FS-10',
    roleId: 'fullstack_web',
    title: 'Bundle Splitting, Dynamic Imports & Web Worker Offloading',
    summary: 'Keep initial entry JS lean (`< 200 KB` gzip) by lazy-loading heavy pages (charts, DAG graphs, rich editors) with `React.lazy` and offloading CPU-heavy parsing (XLSX/CSV/JSON diffing) to dedicated Web Workers so main-thread scrolling never drops frames.',
    lang: 'ts',
    code: `const GraphCanvas = lazy(() => import('./RoadmapGraphCanvas'));
// Offload XLSX parsing off UI thread:
const worker = new Worker(new URL('./workbookWorker.ts', import.meta.url), { type: 'module' });`,
    tradeoff: 'Web Workers require explicit structured-clone transferable `ArrayBuffer` passing for snappy parsing.',
    pitfall: 'Importing giant libraries synchronously at top level of `App.tsx` forces every route visitor to pay that parse cost upfront.',
    diagram: 'flowchart LR\n  Main["UI Thread (60fps)"] -->|ArrayBuffer| Worker["Web Worker Parse"] -->|Validated Result| Store["IndexedDB"]',
    qa: ['How do you inspect what bloated a Vite bundle?', 'Inspect chunk outputs from `vite build` (or rollup-plugin-visualizer) and split heavy dependencies via dynamic `import()`.'],
    mcqs: [{
      prompt: 'Why parse large 5–10 MB Excel/CSV files inside a Web Worker?',
      options: ['Keeps main UI thread unblocked so typing and scrolling stay responsive', 'Reduces file size on disk', 'Bypasses HTTPS', 'Required for CSS Grid'],
      correctIndex: 0,
      explanation: 'CPU parsing in main thread freezes UI interactions.',
    }],
  },
  {
    id: 'ADV-FS-11',
    roleId: 'fullstack_web',
    title: 'HTTP Caching Headers: `ETag`, `Cache-Control` & Immutable Assets',
    summary: 'Mark hashed Vite JS/CSS bundles with `Cache-Control: public, max-age=31536000, immutable`, while keeping `index.html` and API JSON on `no-cache` (always revalidate with `ETag`) so users never get stuck on stale HTML pointing at deleted chunks.',
    lang: 'http',
    code: `# Hashed assets (/assets/index-AbC123.js):
Cache-Control: public, max-age=31536000, immutable
# index.html entrypoint:
Cache-Control: no-cache`,
    tradeoff: '`no-cache` does NOT disable caching—it caches while forcing quick `304` ETag revalidation before use.',
    pitfall: 'Setting `max-age=86400` on `index.html` breaks SPAs right after deploys.',
    diagram: 'flowchart LR\n  HTML["index.html (no-cache + ETag)"] --> JS["assets/*.js (max-age=1y, immutable)"]',
    qa: ['Difference between `Cache-Control: no-store` and `Cache-Control: no-cache`?', '`no-store` forbids caching completely (for sensitive PII); `no-cache` stores cached response while requiring server ETag revalidation before reuse.'],
    mcqs: [{
      prompt: 'Correct Cache-Control header for hashed Vite `/assets/main-x9a2.js` bundles:',
      options: ['public, max-age=31536000, immutable', 'no-store, must-revalidate', 'private, max-age=0', 'public, max-age=10'],
      correctIndex: 0,
      explanation: 'Content-hashed assets never mutate at that URL.',
    }],
  },
  {
    id: 'ADV-FS-12',
    roleId: 'fullstack_web',
    title: 'Color-Scheme Architecture: `light-dark()`, Contrast & Forced Colors',
    summary: 'Modern CSS supports `color-scheme: light dark` and `light-dark(lightVal, darkVal)` natively without duplicating massive class overrides. Test WCAG AA contrast (`>= 4.5:1` body text), `prefers-reduced-motion`, and `@media (forced-colors: active)` (`Highlight`/`CanvasText`).',
    lang: 'css',
    code: `:root {
  color-scheme: light dark;
  --bg-canvas: light-dark(#f4f7fa, #0b1015);
  --text-primary: light-dark(#0f172a, #ecf2f8);
}`,
    tradeoff: 'Native `color-scheme` automatically styles native scrollbars, form controls, and date inputs consistently across themes.',
    pitfall: 'Low-contrast muted grey text (`#64748b` on `#141e28`) fails WCAG AA accessibility checks.',
    diagram: 'flowchart LR\n  Pref["OS / User Toggle"] -->|meta color-scheme| CSS["light-dark() Tokens"] --> UI["Matched Native Controls + UI"]',
    qa: ['What does `color-scheme: light dark` update automatically beyond your custom CSS variables?', 'Browser default canvas background, native form inputs, date pickers, checkboxes, and scrollbars.'],
    mcqs: [{
      prompt: 'Minimum WCAG AA contrast ratio required for normal body text:',
      options: ['4.5 : 1', '1.5 : 1', '2.0 : 1', '12 : 1'],
      correctIndex: 0,
      explanation: 'Normal text requires >= 4.5:1 contrast; large text >= 3:1.',
    }],
  },
];

export { SPECS_A };
