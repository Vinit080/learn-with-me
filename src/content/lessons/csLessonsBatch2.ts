import { buildCsLesson, type CsLessonSeed } from '@/content/lessons/csLessonBuilder';
import type { LessonDocument } from '@/domain/types/lesson';

interface CompactSpec {
  id: string;
  title: string;
  prereq: string;
  summary: string;
  codeLang: string;
  code: string;
  tradeoff: string;
  pitfall: string;
  qa: [string, string];
  mcqs: CsLessonSeed['mcqs'];
}

const BATCH_2_SPECS: CompactSpec[] = [
  // Week 8 — Virtual memory, paging, stack vs heap, race conditions, deadlock prevention
  {
    id: 'CS08-1',
    title: 'Virtual memory',
    prereq: 'CS07-3',
    summary: 'Virtual memory gives every process an isolated contiguous logical address space mapped onto scattered physical RAM frames via OS page tables and hardware MMU.',
    codeLang: 'text',
    code: 'Virtual Address = [ Page Number | Page Offset ] --MMU+TLB--> [ Physical Frame | Page Offset ]',
    tradeoff: 'Enables memory protection, overcommit, and swap backing at the cost of TLB translation latency.',
    pitfall: 'Thrashing when working set exceeds physical RAM, causing continuous page-fault disk I/O.',
    qa: ['Why does virtual memory simplify process isolation?', 'Each process sees private virtual addresses mapped to disjoint physical frames, preventing accidental or malicious cross-process reads.'],
    mcqs: [
      { prompt: 'Which hardware unit translates virtual addresses to physical frames?', options: ['MMU (with TLB cache)', 'ALU', 'NIC', 'DMA'], correctIndex: 0, explanation: 'MMU consults page tables cached in TLB.' },
      { prompt: 'What is thrashing?', options: ['Excessive paging where CPU spends more time swapping pages than executing code', 'Fast sorting', 'Thread pooling', 'Lock-free CAS'], correctIndex: 0, explanation: 'Occurs when active working set > available RAM.' },
      { prompt: 'Do two separate processes share the same physical address when both access 0x7fff0000?', options: ['No, separate page tables map them to different physical frames', 'Yes always', 'Only in C++', 'Only on Windows'], correctIndex: 0, explanation: 'Address spaces are per-process.' },
      { prompt: 'What triggers a page fault?', options: ['Accessing a virtual page whose present bit is 0 or violating page permissions', 'Calling printf', 'Using Stack', 'DNS timeout'], correctIndex: 0, explanation: 'OS traps and loads page or sends SIGSEGV on invalid access.' },
      { prompt: 'Why keep hot data structures compact and contiguous?', options: ['Maximizes CPU cache hits and minimizes TLB page misses', 'Reduces disk size only', 'Prevents TCP errors', 'Removes pointers'], correctIndex: 0, explanation: 'Locality keeps working sets within fewer pages/cache lines.' },
    ],
  },
  {
    id: 'CS08-2',
    title: 'Paging',
    prereq: 'CS08-1',
    summary: 'Paging splits virtual memory into fixed-size pages (typically 4 KB) and physical RAM into equal-sized frames, eliminating external fragmentation. Multi-level page tables (e.g. 4-level x86_64) avoid allocating gigabytes for sparse virtual spaces.',
    codeLang: 'text',
    code: '4 KB page = 12-bit offset; x86-64 4-level table: PML4 -> PDPT -> PD -> PT -> 4KB Frame',
    tradeoff: 'Smaller pages reduce internal waste; huge pages (2 MB) cut TLB misses for large DB/JVM heaps.',
    pitfall: 'Assuming multi-level page tables fit everything in 1 lookup—without TLB, a 4-level walk costs 4 extra memory reads.',
    qa: ['Why use multi-level page tables instead of one flat array?', 'A 48-bit virtual space with 4 KB pages would need millions of entries per process even if only a few MB are mapped; multi-level tables allocate leaves lazily.'],
    mcqs: [
      { prompt: 'What type of fragmentation does fixed-size paging eliminate?', options: ['External fragmentation', 'Network fragmentation', 'Stack overflow', 'SQL joins'], correctIndex: 0, explanation: 'Any free physical frame fits any virtual page.' },
      { prompt: 'What is a typical default OS page size?', options: ['64 bytes', '4 KB', '1 GB', '1 byte'], correctIndex: 1, explanation: 'Standard page size on x86_64/ARM64 Linux is 4 KB.' },
      { prompt: 'How do 2 MB HugePages help PostgreSQL/JVM?', options: ['Fewer TLB entries cover larger heaps, cutting TLB misses', 'Disable paging security', 'Double disk RPM', 'Remove garbage collection'], correctIndex: 0, explanation: 'Each TLB slot covers 512x more memory.' },
      { prompt: 'What happens during a minor (soft) page fault?', options: ['Page is already in RAM (page cache/CoW) and just needs page-table mapping updated', 'Disk read is mandatory', 'Process crashes', 'Reboot'], correctIndex: 0, explanation: 'No slow disk seek required.' },
      { prompt: 'Which replacement policy approximates LRU cheaply in OS kernels?', options: ['Clock (Second-Chance) algorithm', 'FIFO always', 'Random only', 'Bubble sort'], correctIndex: 0, explanation: 'Uses a hardware reference bit scanned circularly.' },
    ],
  },
  {
    id: 'CS08-3',
    title: 'Stack vs heap',
    prereq: 'CS08-2',
    summary: 'The **call stack** allocates per-thread LIFO frames in O(1) (moving stack pointer) for local primitives/references and auto-frees on return. The **heap** holds dynamically sized objects shared across threads, managed via `malloc/free` or JVM Garbage Collection (G1/ZGC).',
    codeLang: 'java',
    code: `void compute() {
    int local = 42;             // Stack frame (or register)
    List<String> list = new ArrayList<>(); // Reference on stack -> Object on Heap
}`,
    tradeoff: 'Stack is ultra-fast and cache-warm with bounded size (~1 MB/thread); heap is flexible and long-lived with GC/allocator overhead.',
    pitfall: 'Infinite/deep recursion exhausting thread stack (`StackOverflowError`), or retaining static caches on heap (`OutOfMemoryError`).',
    qa: ['Where do Java objects live vs local primitive variables?', 'Java objects always logically live on the Heap (unless JIT escape analysis scalar-replaces them); local primitives and object references live on the thread Stack.'],
    mcqs: [
      { prompt: 'Which error occurs when unbounded recursion fills a thread call stack?', options: ['OutOfMemoryError: Heap', 'StackOverflowError', 'NullPointerException', 'Deadlock'], correctIndex: 1, explanation: 'Fixed-size thread stack runs out of frame space.' },
      { prompt: 'Why is stack allocation faster than heap allocation?', options: ['Simply bumps the stack pointer LIFO with no allocator free-list search', 'Stack runs on GPU', 'Heap uses disk', 'Stack disables types'], correctIndex: 0, explanation: 'LIFO pointer arithmetic is a single CPU instruction.' },
      { prompt: 'What JIT optimization can place non-escaping objects onto the stack/registers?', options: ['Escape Analysis / Scalar Replacement', 'Deadlock detection', 'DNS prefetch', 'Minification'], correctIndex: 0, explanation: 'HotSpot proves the object never leaves the method.' },
      { prompt: 'Who frees unused Java Heap objects?', options: ['Garbage Collector (G1GC / ZGC)', 'Manual free()', 'OS on every return', 'Compiler'], correctIndex: 0, explanation: 'Tracing GC reclaims unreachable heap objects.' },
      { prompt: 'Can multiple threads share a single object on the Heap?', options: ['Yes', 'No', 'Only Strings', 'Only ints'], correctIndex: 0, explanation: 'Heap is shared across all threads of the process.' },
    ],
  },
  {
    id: 'CS08-4',
    title: 'Race conditions',
    prereq: 'CS07-4',
    summary: 'A race condition occurs when correctness depends on unpredictable thread/process timing—most commonly **check-then-act** (`if (!map.containsKey(k)) map.put(k, v)`) or **read-modify-write** (`x++`). Fix with atomic operations (`computeIfAbsent`, SQL `ON CONFLICT`, CAS) or mutual exclusion.',
    codeLang: 'java',
    code: `// Atomic check-then-insert on ConcurrentHashMap:
counts.compute(key, (k, v) -> v == null ? 1 : v + 1);`,
    tradeoff: '`ConcurrentHashMap.compute` locks only the target bucket rather than the entire map.',
    pitfall: 'Writing `if (!cmap.containsKey(k)) cmap.put(k, v)` on a ConcurrentHashMap—each individual call is thread-safe, yet the compound check-then-put still races!',
    qa: ['Why can two individually thread-safe ConcurrentHashMap calls still produce a race condition?', 'Between `containsKey` returning false and `put` executing, another thread can insert the key. Use atomic `putIfAbsent` or `computeIfAbsent`.'],
    mcqs: [
      { prompt: 'Which ConcurrentHashMap method performs atomic check-and-insert safely?', options: ['containsKey + put', 'computeIfAbsent / putIfAbsent', 'size + put', 'get + remove'], correctIndex: 1, explanation: 'Single atomic bucket operation prevents interleaving.' },
      { prompt: 'What is a TOCTOU (Time-of-Check to Time-of-Use) bug?', options: ['State changes between checking a condition and acting on it', 'A CSS bug', 'A syntax error', 'A sorting bug'], correctIndex: 0, explanation: 'Classic check-then-act race condition.' },
      { prompt: 'Why is `count++` racy across threads?', options: ['It compiles to 3 steps: load, add, store', 'Java forbids ++', 'Stack overflow', 'GC pauses'], correctIndex: 0, explanation: 'Interleaved reads overwrite increments.' },
      { prompt: 'In SQL, what prevents race conditions on "check balance >= 100 then deduct"?', options: ['Atomic `UPDATE ... WHERE balance >= 100` or `SELECT ... FOR UPDATE`', 'Two separate SELECT then UPDATE queries without locks', 'LIMIT 1', 'ORDER BY'], correctIndex: 0, explanation: 'Conditional atomic update or row lock serializes access.' },
      { prompt: 'Does making a HashMap field `final` make its contents thread-safe?', options: ['No, final only freezes the reference, not internal mutable buckets', 'Yes', 'Only for Integers', 'Only in Java 21'], correctIndex: 0, explanation: 'Use ConcurrentHashMap or immutable copies.' },
    ],
  },
  {
    id: 'CS08-5',
    title: 'Deadlock prevention',
    prereq: 'CS06-2',
    summary: 'Break one of the 4 necessary Coffman conditions: (1) **Circular wait** -> total lock ordering (`id1 < id2`), (2) **Hold and wait** -> acquire all locks atomically or `tryLock` with backoff, (3) **No preemption** -> timed `tryLock(timeout)` + release held locks on failure.',
    codeLang: 'java',
    code: `if (lockA.tryLock(50, TimeUnit.MILLISECONDS)) {
    try { if (lockB.tryLock(50, TimeUnit.MILLISECONDS)) { try { work(); } finally { lockB.unlock(); } } }
    finally { lockA.unlock(); }
}`,
    tradeoff: 'Strict global lock ordering is fastest and livelock-free; timed `tryLock` + randomized backoff prevents deadlock when dynamic ordering is hard.',
    pitfall: 'Symmetric timed retries without jitter causing **livelock** (both threads repeatedly acquire A, fail B, release A in lockstep).',
    qa: ['Deadlock vs Livelock vs Starvation?', 'Deadlock: threads blocked forever waiting on each other. Livelock: threads actively retry/yield without progressing. Starvation: runnable thread never scheduled/granted lock.'],
    mcqs: [
      { prompt: 'Which condition is broken by acquiring locks in consistent global ID order?', options: ['Circular wait', 'Mutual exclusion', 'Preemption', 'Context switch'], correctIndex: 0, explanation: 'A cycle cannot exist in an increasing order.' },
      { prompt: 'What is Livelock?', options: [
        'Threads remain active and keep changing state/retrying in lockstep without making progress',
        'Process exits with 0',
        'Fast lock acquisition',
        'Garbage collection',
      ], correctIndex: 0, explanation: 'Add randomized backoff jitter to break symmetry.' },
      { prompt: 'Why use `tryLock(timeout)` instead of unbounded `lock()` in distributed/multi-lock code?', options: [
        'Allows backing off and releasing held locks instead of hanging permanently',
        'Disables mutual exclusion',
        'Skips finally blocks',
        'Speeds up hashing',
      ], correctIndex: 0, explanation: 'Bounded waits avoid permanent hangs.' },
      { prompt: 'Which 4 conditions must ALL hold simultaneously for a deadlock?', options: [
        'Mutual exclusion, Hold-and-wait, No preemption, Circular wait',
        'ACID',
        'SOLID',
        'HTTP, TCP, DNS, TLS',
      ], correctIndex: 0, explanation: 'Breaking any single Coffman condition prevents deadlock.' },
      { prompt: 'If Thread 1 locks (A -> B) and Thread 2 locks (B -> A), what fixes it immediately?', options: ['Both threads lock A before B', 'Add sleep(10)', 'Use volatile', 'Ignore'], correctIndex: 0, explanation: 'Canonical ordering prevents circular wait.' },
    ],
  },
  {
    id: 'CS08-6',
    title: 'OS review',
    prereq: 'CS08-5',
    summary: 'Integrates Week 7–8 OS concepts: processes vs threads, virtual memory + TLB, stack vs heap, CPU scheduling, mutex/semaphore, and deadlock/race prevention.',
    codeLang: 'text',
    code: 'OS Checklist: Isolation (Process/VM) | Scheduling (CFS/MLFQ) | Sync (Lock/CAS/Ordered Locks)',
    tradeoff: 'Pick concurrency primitive by contention & blocking profile: virtual threads/async for I/O wait, bounded thread pools for CPU, CAS/ConcurrentHashMap for shared counters.',
    pitfall: 'Treating OS virtual memory as infinite physical RAM without capping JVM/Node heap limits inside containers.',
    qa: ['Why set explicit container memory limits (`--max-old-space-size` / `-Xmx`)?', 'So runtimes respect cgroup container limits rather than reading host physical RAM and getting OOM-killed by Kubernetes/Docker.'],
    mcqs: [
      { prompt: 'Which structure maps virtual pages to physical frames?', options: ['Page table (accelerated by TLB)', 'HashMap', 'TCP buffer', 'DOM'], correctIndex: 0, explanation: 'MMU uses page tables + TLB.' },
      { prompt: 'How does `ConcurrentHashMap` achieve high concurrency?', options: ['Per-bucket synchronization + CAS on empty bins rather than one global map lock', 'Single global synchronized lock', 'No locks or CAS', 'Disk WAL'], correctIndex: 0, explanation: 'Fine-grained bucket locking allows parallel updates across bins.' },
      { prompt: 'Which OS memory bug happens when a process ignores container cgroup memory limits?', options: ['Container OOMKill (exit 137)', 'StackOverflowError', '404 Not Found', 'DNS NXDOMAIN'], correctIndex: 0, explanation: 'Kernel cgroup OOM killer terminates exceeding processes.' },
      { prompt: 'What is a zombie process in Linux?', options: [
        'A terminated child process whose exit status has not yet been reaped via wait()/waitpid() by its parent',
        'A high-CPU thread',
        'A deadlocked mutex',
        'A browser tab',
      ], correctIndex: 0, explanation: 'Only PCB exit entry remains until reaped.' },
      { prompt: 'Which synchronization tool limits concurrent workers to at most N slots?', options: ['Counting Semaphore(N)', 'Mutex(1)', 'volatile', 'ThreadLocal'], correctIndex: 0, explanation: 'Semaphore issues N permits.' },
    ],
  },
  // Week 9 — REST, Pagination, Idempotency, Versioning, OpenAPI
  {
    id: 'CS09-1',
    title: 'REST contracts',
    prereq: 'CS04-1',
    summary: 'Clean REST contracts model nouns (`/v1/projects/:id/tasks`), use consistent JSON envelopes/error shapes (RFC 9457 Problem Details), strict DTO validation, and proper status codes.',
    codeLang: 'json',
    code: `{
  "type": "https://api.example.com/errors/validation",
  "title": "Invalid request payload",
  "status": 400,
  "detail": "title must be 1..160 characters"
}`,
    tradeoff: 'Consistent RFC 9457 error shapes let frontend clients handle validation and auth errors uniformly.',
    pitfall: 'Returning HTTP 200 OK with `{ "ok": false, "error": "..." }` (breaks HTTP caches, monitoring, and SDKs).',
    qa: ['Why avoid returning 200 OK for errors?', 'HTTP proxies, observability tools, and client libraries treat 2xx as success; use 4xx for client errors and 5xx for server faults.'],
    mcqs: [
      { prompt: 'Which error payload standardizes REST HTTP errors with type, title, status, detail?', options: ['RFC 9457 (Problem Details)', 'CSV', 'YAML', 'FTP'], correctIndex: 0, explanation: 'RFC 9457 / 7807 defines standard HTTP problem JSON.' },
      { prompt: 'Why use plural resource nouns like `/v1/tasks` instead of `/v1/getAllTasks`?', options: ['HTTP methods already express the verb (GET/POST/PATCH/DELETE)', 'Verbs fail TLS', 'JSON forbids verbs', 'Shorter URLs only'], correctIndex: 0, explanation: 'Uniform REST semantics map verbs to HTTP methods.' },
      { prompt: 'Which status code fits missing resource vs unauthorized user?', options: ['404 vs 401/403', '200 vs 201', '500 vs 502', '301 vs 302'], correctIndex: 0, explanation: '404 for missing/hidden resource; 401/403 for auth.' },
      { prompt: 'Why return 404 (or 403) carefully on multi-tenant cross-org lookups?', options: ['Returning 403 leaks that the foreign ID exists; 404 avoids existence enumeration', '403 is invalid HTTP', '404 deletes the row', 'No difference'], correctIndex: 0, explanation: 'Scoped `WHERE id = $1 AND org_id = $2` returns 404 cleanly.' },
      { prompt: 'What header declares JSON body media type?', options: ['Content-Type: application/json', 'Accept-Encoding', 'Cache-Control', 'ETag'], correctIndex: 0, explanation: 'Content-Type identifies payload format.' },
    ],
  },
  {
    id: 'CS09-2',
    title: 'Pagination',
    prereq: 'CS09-1',
    summary: 'Compare **Offset pagination** (`?page=50&limit=20`) vs **Cursor / Keyset pagination** (`?cursor=eyJ0cyI6Li4ufQ&limit=20`). Offset drifts (skips or duplicates items) when new rows arrive mid-scroll and degrades linearly at deep offsets; keyset stays O(log n) and consistent.',
    codeLang: 'sql',
    code: `SELECT id, created_at, title FROM tasks
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC LIMIT 21; -- fetch limit+1 to detect hasMore`,
    tradeoff: 'Offset suits small admin tables needing arbitrary page-number jumps; Keyset suits feeds, timelines, and multi-million-row lists.',
    pitfall: 'Sorting by non-unique `created_at` alone without tying to `id` (two rows with the same timestamp get skipped across pages!).',
    qa: ['How do you detect `hasNextPage` without running a separate slow `COUNT(*)` query?', 'Query `LIMIT pageSize + 1`: if you receive pageSize + 1 rows, `hasNextPage = true` and return only the first `pageSize` rows.'],
    mcqs: [
      { prompt: 'Why does keyset pagination require a unique tie-breaker like `(created_at, id)`?', options: [
        'Prevents skipping or repeating rows that share identical created_at timestamps',
        'Required by JSON',
        'Speeds up CSS',
        'Allows negative limits',
      ], correctIndex: 0, explanation: 'Tuple ordering must be strict and total.' },
      { prompt: 'What happens with OFFSET pagination when a new item is inserted at the top while a user moves from page 1 to page 2?', options: [
        'The last item of page 1 shifts down and appears duplicated at the top of page 2',
        'Nothing changes',
        'DB crashes',
        'Page 2 becomes empty',
      ], correctIndex: 0, explanation: 'Offset counts shift whenever earlier rows are inserted/deleted.' },
      { prompt: 'How can an API compute `hasMore` without `SELECT COUNT(*)`?', options: ['Request LIMIT (N + 1) and check if N+1 rows returned', 'Guess true', 'Run full scan', 'Check RAM'], correctIndex: 0, explanation: 'Avoids expensive full-table count scans.' },
      { prompt: 'Why encode keyset cursors as opaque Base64URL tokens?', options: [
        'Hides internal column shapes and lets the backend evolve cursor fields cleanly (always validate/sign if needed)',
        'Encrypts TLS',
        'Replaces HTTPS',
        'Turns GET into POST',
      ], correctIndex: 0, explanation: 'Clients simply pass back nextCursor.' },
      { prompt: 'When is OFFSET pagination still reasonable?', options: ['Small bounded tables (< few thousand rows) needing direct page-5 jumps', 'Infinite social feeds', '100M-row audit logs', 'Never'], correctIndex: 0, explanation: 'Small admin grids benefit from page numbers.' },
    ],
  },
  {
    id: 'CS09-3',
    title: 'Idempotency',
    prereq: 'CS09-2',
    summary: 'Networks fail after a server processes a POST request but before the client receives 201 OK. An **Idempotency-Key** stored atomically in DB/Redis alongside a request payload hash ensures retries return the exact original outcome instead of double-charging or creating duplicates.',
    codeLang: 'sql',
    code: `CREATE TABLE idempotency_keys (
  org_id BIGINT NOT NULL,
  key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response_status INT,
  response_body JSONB,
  PRIMARY KEY (org_id, key)
);`,
    tradeoff: 'Reject with `409` or `422` if the client reuses the same Idempotency-Key with a DIFFERENT payload (`request_hash` mismatch).',
    pitfall: 'Checking idempotency in Redis only without a DB transaction/unique constraint when the mutation writes to PostgreSQL.',
    qa: ['What if two identical requests with the same Idempotency-Key arrive simultaneously in parallel?', 'Insert the key as `in_progress` under a unique PK constraint first: the winner executes and saves the response; the concurrent duplicate waits or receives 409 Conflict / Retry-After.'],
    mcqs: [
      { prompt: 'What should happen if a client sends the same Idempotency-Key with a DIFFERENT request body?', options: ['Execute the new body', 'Return 409/422 error rejecting key reuse across different payloads', 'Delete the previous order', 'Ignore body'], correctIndex: 1, explanation: 'Hash verification catches buggy client key reuse.' },
      { prompt: 'Why scope idempotency keys by `(org_id/user_id, key)`?', options: ['Prevents one tenant from colliding with or snooping another tenant\'s keys', 'Saves 1 byte', 'Required by HTTP', 'Disables indexes'], correctIndex: 0, explanation: 'Tenant isolation applies to idempotency records too.' },
      { prompt: 'Which HTTP methods are naturally idempotent without an Idempotency-Key?', options: ['GET, PUT, DELETE', 'POST only', 'CONNECT', 'None'], correctIndex: 0, explanation: 'PUT replaces full state; DELETE removes target resource.' },
      { prompt: 'How long should idempotency keys be retained?', options: ['Bounded TTL (e.g. 24–72 hours) matching client retry windows', '1 millisecond', '100 years uncompressed', '0 seconds'], correctIndex: 0, explanation: 'TTL keeps table size bounded.' },
      { prompt: 'What prevents double inserts if two identical POST retries arrive at the exact same millisecond?', options: ['UNIQUE constraint / PRIMARY KEY on the idempotency record', 'setTimeout(100)', 'Logging', 'CORS'], correctIndex: 0, explanation: 'Database uniqueness serializes the race safely.' },
    ],
  },
  {
    id: 'CS09-4',
    title: 'API versioning',
    prereq: 'CS09-3',
    summary: 'Prefer **additive backward-compatible evolution** (new optional fields, ignoring unknown fields, never renaming/removing existing JSON fields). Only introduce `/v2/...` or header versioning when breaking contract semantics are unavoidable, with explicit deprecation windows (`Deprecation`, `Sunset` headers).',
    codeLang: 'http',
    code: `HTTP/1.1 200 OK
Deprecation: true
Sunset: Wed, 30 Jun 2027 23:59:59 GMT`,
    tradeoff: 'URL path versioning (`/v1/...`) is explicit, cache-friendly, and trivial to route at gateways compared to Accept-header media versioning.',
    pitfall: 'Changing a JSON field type (e.g. string `"12"` -> number `12`) in place under `/v1` and breaking mobile/typed clients.',
    qa: ['What changes are backward-compatible vs breaking in JSON APIs?', 'Compatible: adding optional response fields or optional request params. Breaking: removing/renaming fields, tightening validation, changing types or enum meanings.'],
    mcqs: [
      { prompt: 'Which change is a BREAKING API change?', options: ['Adding an optional field to JSON response', 'Renaming `userId` to `accountId` in `/v1` response', 'Adding a new endpoint `/v1/exports`', 'Adding an optional query filter'], correctIndex: 1, explanation: 'Renaming breaks existing client parsers.' },
      { prompt: 'Why do most public REST APIs prefer URL path versioning (`/v1/`)?', options: ['Explicit, browser/CDN-cache friendly, and easy to route/inspect in logs', 'Accept headers are illegal', 'Faster JSON', 'No TLS needed'], correctIndex: 0, explanation: 'Operational clarity outweighs purist header negotiation.' },
      { prompt: 'Which response headers communicate upcoming API retirement?', options: ['Deprecation and Sunset', 'Set-Cookie', 'Host', 'User-Agent'], correctIndex: 0, explanation: 'Standardized deprecation signaling.' },
      { prompt: 'Before deleting `/v1`, what telemetry must you inspect?', options: ['Active traffic metrics per route/client version', 'CSS colors', 'Disk temperature', 'Unit test count only'], correctIndex: 0, explanation: 'Verify client migration before sunsetting.' },
      { prompt: 'Best strategy to minimize creating `/v2`, `/v3`, `/v4` frequently?', options: ['Evolve `/v1` additively and thoughtfully', 'Break contracts weekly', 'Version per user', 'Remove types'], correctIndex: 0, explanation: 'Additive evolution prevents version sprawl.' },
    ],
  },
  {
    id: 'CS09-5',
    title: 'OpenAPI docs',
    prereq: 'CS09-4',
    summary: 'OpenAPI 3.1 defines machine-readable API contracts (paths, schemas, auth schemes, error responses). Generating OpenAPI directly from code/DTOs (`zod-to-openapi` or NestJS Swagger decorators) prevents docs from drifting away from actual handlers.',
    codeLang: 'yaml',
    code: `openapi: 3.1.0
info: { title: EOP API, version: 1.0.0 }
paths:
  /v1/tasks:
    get:
      responses:
        '200': { description: Paginated task list }`,
    tradeoff: 'Code-first schema generation keeps docs synchronized with runtime validation; contract-first lets frontend/backend parallelize via mock servers.',
    pitfall: 'Hand-editing stale Swagger YAML files that diverge from production controllers.',
    qa: ['How do you guarantee OpenAPI documentation stays accurate?', 'Generate OpenAPI specs from the same DTO/Zod schemas that validate requests at runtime, and run a CI check verifying spec diffs/linting.'],
    mcqs: [
      { prompt: 'Why derive OpenAPI schemas from runtime DTOs/Zod validators?', options: ['Docs and validation share one source of truth and never drift silently', 'Eliminates HTTP', 'Replaces PostgreSQL', 'Disables auth'], correctIndex: 0, explanation: 'Single source of truth.' },
      { prompt: 'What extra benefit does a machine-readable OpenAPI spec enable?', options: ['Automated TypeScript client SDK generation and contract testing', 'Faster SQL indexes', 'Hardware acceleration', 'CSS Grid'], correctIndex: 0, explanation: 'Type-safe frontend clients generate directly from openapi.json.' },
      { prompt: 'Where should auth requirements (Bearer JWT / API key) be documented in OpenAPI?', options: ['components.securitySchemes + security', 'README only', 'CSS', 'Query string examples'], correctIndex: 0, explanation: 'Security schemes explicitly describe required auth.' },
      { prompt: 'Should OpenAPI docs include 4xx error response schemas?', options: ['Yes (400, 401, 403, 404, 409)', 'No, only 200', 'Only 500', 'Never'], correctIndex: 0, explanation: 'Clients rely on documented error contracts.' },
      { prompt: 'Can OpenAPI specs be served safely in production for internal/sensitive admin APIs?', options: ['Gate internal Swagger UI behind auth/VPN rather than exposing publicly by default', 'Always leave admin docs open', 'Embed admin passwords in examples', 'Disable HTTPS'], correctIndex: 0, explanation: 'Avoid leaking internal admin surfaces unnecessarily.' },
    ],
  },
  {
    id: 'CS09-6',
    title: 'API design mock',
    prereq: 'CS09-5',
    summary: 'API mock interview synthesis: design a clean multi-endpoint contract with cursor pagination, idempotent writes, optimistic ETag concurrency, rate-limit headers, and structured errors.',
    codeLang: 'http',
    code: `PATCH /v1/tasks/102
If-Match: "v3"
-> 200 OK (ETag: "v4") OR 412 Precondition Failed / 409 Conflict`,
    tradeoff: 'Explicit `If-Match` / `version` prevents silent overwrite lost updates in collaborative Kanban boards.',
    pitfall: 'Forgetting pagination caps (`limit = Math.min(requested, 100)`), letting a caller request `?limit=1000000` and OOM the server.',
    qa: ['How do you prevent a client from requesting 10 million rows in a single list endpoint?', 'Enforce strict `min(1).max(100)` page-size clamping and default pagination on every collection endpoint.'],
    mcqs: [
      { prompt: 'Why clamp `limit` (e.g. max 100) on all list APIs?', options: ['Protects DB and server memory from unbounded payload dumps', 'Required by JSON', 'Makes cursors invalid', 'Removes indexes'], correctIndex: 0, explanation: 'Unbounded queries are a classic DoS vector.' },
      { prompt: 'Which header supports optimistic concurrency on PATCH/PUT?', options: ['ETag + If-Match', 'User-Agent', 'Referer', 'Accept-Language'], correctIndex: 0, explanation: 'If-Match fails cleanly when another user edited first.' },
      { prompt: 'What HTTP code signals rate limiting?', options: ['429 Too Many Requests (+ Retry-After)', '200 OK', '301', '404'], correctIndex: 0, explanation: '429 tells clients to back off.' },
      { prompt: 'When should POST return 202 Accepted instead of 201 Created?', options: ['When heavy work is queued asynchronously and not yet complete', 'On validation error', 'On DELETE', 'Always'], correctIndex: 0, explanation: '202 indicates accepted for async processing.' },
      { prompt: 'Should internal database auto-increment errors leak raw SQL to API clients?', options: ['No, map known constraints (e.g. 23505 unique violation) to clean 409 messages', 'Yes, always return raw stack', 'Return 200', 'Ignore errors'], correctIndex: 0, explanation: 'Translate DB codes safely.' },
    ],
  },
  // Week 10 — Caching, TTL, invalidation, Redis, stampede
  {
    id: 'CS10-1',
    title: 'Cache-aside',
    prereq: 'CS05-5',
    summary: 'In **Cache-Aside (Lazy Loading)**, reads check Redis first; on miss, read DB, populate Redis with a TTL, and return. Writes update DB first then invalidate (`DEL`) the cache key.',
    codeLang: 'ts',
    code: `async function getProject(id: string) {
  const cached = await redis.get(\`proj:\${id}\`);
  if (cached) return JSON.parse(cached);
  const row = await db.findProject(id);
  if (row) await redis.set(\`proj:\${id}\`, JSON.stringify(row), 'EX', 300);
  return row;
}`,
    tradeoff: 'Only requested data enters cache and cache outage degrades gracefully to DB (if sized safely), vs Write-Through adding write latency.',
    pitfall: 'Caching `null` misses without care (or NOT caching short-TTL negative markers, exposing DB to cache penetration attacks on non-existent IDs).',
    qa: ['Why prefer deleting (`DEL`) the cache key on DB write rather than `SET`ing the new value?', 'Concurrent writes A and B can finish DB commits in order A->B while updating Redis in order B->A, leaving stale A in cache; deleting forces fresh read-repair.'],
    mcqs: [
      { prompt: 'In Cache-Aside, what happens on a cache miss?', options: [
        'App reads from DB, writes result to cache with TTL, and returns it',
        'App returns 404',
        'Cache queries DB itself automatically',
        'App deletes the DB row',
      ], correctIndex: 0, explanation: 'Application orchestrates cache + DB.' },
      { prompt: 'Why delete cache key on update rather than overwriting cache blindly from concurrent writers?', options: [
        'Concurrent writers can overwrite cache out of order leaving stale data until TTL expires',
        'Redis lacks SET',
        'DEL is synchronous across browsers',
        'TTL forbids SET',
      ], correctIndex: 0, explanation: 'Invalidation avoids out-of-order stale cache writes.' },
      { prompt: 'What is Cache Penetration?', options: [
        'Repeated requests for non-existent keys missing cache every time and hitting DB directly',
        'Cache hit rate 100%',
        'LRU eviction',
        'TLS failure',
      ], correctIndex: 0, explanation: 'Mitigate with short-TTL negative cache entries or Bloom filter.' },
      { prompt: 'Unlike Cache-Aside, what does Write-Through do?', options: [
        'Writes synchronously to cache and DB together on every mutation',
        'Never writes to DB',
        'Deletes DB rows',
        'Runs only in browsers',
      ], correctIndex: 0, explanation: 'Keeps cache warm at the cost of write latency.' },
      { prompt: 'Why must Redis keys always carry an expiration TTL in cache-aside?', options: [
        'Bounds stale window and prevents unbounded memory growth from cold keys',
        'Required by TCP',
        'Enables SQL joins',
        'Encrypts values',
      ], correctIndex: 0, explanation: 'TTL caps staleness and reclaims memory.' },
    ],
  },
  {
    id: 'CS10-2',
    title: 'TTL and eviction',
    prereq: 'CS10-1',
    summary: 'When cache memory reaches `maxmemory`, Redis evicts keys according to `maxmemory-policy`: **allkeys-lru** (evict least recently used), **allkeys-lfu** (evict least frequently used—better for skewed hot sets), or **noeviction** (return OOM errors on writes—required when Redis stores queues like BullMQ!).',
    codeLang: 'text',
    code: 'Cache Redis: maxmemory-policy allkeys-lfu\nQueue/BullMQ Redis: maxmemory-policy noeviction (NEVER evict queued jobs!)',
    tradeoff: 'Adding random TTL jitter (`ttl + random(0..60s)`) prevents thousands of keys seeded at boot from expiring simultaneously (cache avalanche).',
    pitfall: 'Running BullMQ job queues on the SAME Redis instance configured with `allkeys-lru`—Redis silently evicts job payloads when memory fills!',
    qa: ['Why must Redis for BullMQ/queues use `noeviction` instead of `allkeys-lru`?', 'Evicting cache items merely causes DB misses; evicting BullMQ keys permanently destroys queued jobs and locks.'],
    mcqs: [
      { prompt: 'Which Redis `maxmemory-policy` is mandatory for job queues like BullMQ?', options: ['allkeys-lru', 'volatile-ttl', 'noeviction', 'allkeys-random'], correctIndex: 2, explanation: 'Never allow Redis to evict queue state.' },
      { prompt: 'Why add +/-10% random jitter to cache TTLs?', options: [
        'Prevents mass synchronized expirations (cache avalanche) at the same second',
        'Makes JSON smaller',
        'Enables sorting',
        'Avoids TCP ports',
      ], correctIndex: 0, explanation: 'Spreads cache refresh load smoothly.' },
      { prompt: 'Difference between LRU and LFU eviction?', options: [
        'LRU evicts oldest accessed key; LFU evicts least frequently accessed key (protecting viral hot keys)',
        'Identical',
        'LFU requires SQL',
        'LRU deletes newest key',
      ], correctIndex: 0, explanation: 'LFU avoids one-time scan bursts evicting hot items.' },
      { prompt: 'What happens if a cache fills under `noeviction`?', options: ['Write commands fail with OOM error while reads succeed', 'Oldest keys drop', 'Redis deletes DB', 'Auto-scales disk'], correctIndex: 0, explanation: 'Preserves existing keys.' },
      { prompt: 'What is active vs passive TTL expiration in Redis?', options: [
        'Passive checks expiry on read; active samples random keys periodically to reclaim unaccessed expired keys',
        'Both block single thread for 10s',
        'Only passive exists',
        'Only active exists',
      ], correctIndex: 0, explanation: 'Hybrid expiry balances CPU and RAM reclamation.' },
    ],
  },
  {
    id: 'CS10-3',
    title: 'Cache invalidation',
    prereq: 'CS10-2',
    summary: 'Cache invalidation strategies: **TTL-only** (eventual freshness), **Explicit key delete on mutation** (low staleness), **Versioned key prefix** (`org:42:v7:tasks`—invalidates entire tenant collections in O(1) by incrementing `v7 -> v8`), and **CDC/Outbox invalidation**.',
    codeLang: 'ts',
    code: `// O(1) collection invalidation via version bump instead of slow KEYS org:42:* scan
const ver = await redis.get(\`org:\${orgId}:ver\`) ?? '1';
const cacheKey = \`org:\${orgId}:v\${ver}:dashboard\`;`,
    tradeoff: 'Never run Redis `KEYS pattern*` in production—it blocks the single-threaded Redis event loop for O(N) keys!',
    pitfall: 'Running `KEYS user:*` inside an HTTP handler, freezing Redis for hundreds of milliseconds.',
    qa: ['How do you invalidate 500 paginated list cache keys for one organization without running KEYS *?', 'Include a per-org version counter in the key (`org:{id}:v{ver}:page:{p}`) and simply `INCR org:{id}:ver` in O(1).'],
    mcqs: [
      { prompt: 'Why is `KEYS prefix:*` dangerous in production Redis?', options: [
        'It blocks Redis\'s single event loop scanning every key in memory',
        'It deletes the whole DB',
        'It requires TLS',
        'It returns unsorted JSON',
      ], correctIndex: 0, explanation: 'Use SCAN (cursor-based) or versioned key namespaces.' },
      { prompt: 'How do versioned key prefixes invalidate a whole tenant\'s cached pages in O(1)?', options: [
        'Increment a single `org:{id}:ver` integer so old keys become unreachable and expire via TTL',
        'Loop over 10,000 keys synchronously',
        'Restart Redis',
        'Flush all DBs',
      ], correctIndex: 0, explanation: 'O(1) INCR avoids scanning.' },
      { prompt: 'What race condition can happen between DB commit and cache DEL?', options: [
        'Concurrent reader fetches old DB value just before commit and writes stale data after DEL',
        'JSON fails',
        'TCP drops',
        'No race possible',
      ], correctIndex: 0, explanation: 'Short TTLs (or delayed double-delete / CDC) bound the window.' },
      { prompt: 'What is `FLUSHALL`?', options: ['Wipes all keys across all Redis databases immediately', 'Saves snapshot', 'Checks health', 'Rotates logs'], correctIndex: 0, explanation: 'Never invoke accidentally in prod.' },
      { prompt: 'When is TTL-only caching acceptable without explicit invalidation?', options: ['Public stats, leaderboards, or reference data tolerating 30–300s staleness', 'Account balance checks', 'Auth permission revocation', 'Password resets'], correctIndex: 0, explanation: 'Security/financial checks require fresh or explicitly invalidated state.' },
    ],
  },
  {
    id: 'CS10-4',
    title: 'Redis data types',
    prereq: 'CS10-3',
    summary: 'Beyond plain String JSON blobs, Redis provides **Hashes** (`HSET`/`HGET` for partial field updates), **Lists** (`LPUSH`/`BRPOP` queues), **Sets** (`SADD`/`SISMEMBER` unique tags), **Sorted Sets (`ZSET`)** (leaderboards, sliding-window rate limiters via score timestamps), and **Streams** (`XADD`/`XREADGROUP`).',
    codeLang: 'text',
    code: `Sliding Window Rate Limiter with ZSET:
ZREMRANGEBYSCORE rl:user1 0 (now - 60000)
ZCARD rl:user1   # count in last 60s
ZADD rl:user1 now requestId`,
    tradeoff: 'ZSET gives exact sliding-window counts in O(log N + K) with atomic Lua scripts; Strings with `INCR`/`EXPIRE` give O(1) fixed-window counters with 10x less RAM.',
    pitfall: 'Storing huge 10 MB JSON blobs under one String key in Redis (blocks single thread during serialization and network write).',
    qa: ['Which Redis data structure fits a real-time Top-100 leaderboard?', 'Sorted Set (`ZSET`) using `ZINCRBY` (O(log N)) and `ZREVRANGE leaderboard 0 99 WITHSCORES` (O(log N + 100)).'],
    mcqs: [
      { prompt: 'Which Redis structure stores unique members ordered by a floating-point score?', options: ['List', 'Hash', 'Sorted Set (ZSET)', 'HyperLogLog'], correctIndex: 2, explanation: 'ZSET supports O(log N) score updates and range queries.' },
      { prompt: 'What is HyperLogLog in Redis used for?', options: [
        'Memory-efficient (~12 KB) approximate unique cardinality counting (e.g. unique daily visitors)',
        'Exact financial ledger',
        'Pub/Sub messaging',
        'Full-text search',
      ], correctIndex: 0, explanation: 'Estimates millions of uniques in 12 KB with ~0.81% error.' },
      { prompt: 'Why execute multi-step Redis rate-limit checks inside a Lua script?', options: [
        'Redis executes Lua scripts atomically without interleaving other commands',
        'Lua compiles to SQL',
        'To persist to S3',
        'To bypass memory limits',
      ], correctIndex: 0, explanation: 'Eliminates GET-then-SET races.' },
      { prompt: 'Which structure models a consumer-group event log with acknowledgments (`XACK`)?', options: ['Redis Streams', 'Redis String', 'Redis Set', 'Redis Hash'], correctIndex: 0, explanation: 'Streams support persistent logs and consumer groups.' },
      { prompt: 'Why keep Redis values compact (< tens of KB)?', options: [
        'Redis is single-threaded for command execution; huge keys stall all other clients',
        'Redis caps strings at 1 KB',
        'JSON fails above 4 KB',
        'TCP forbids > 1 KB',
      ], correctIndex: 0, explanation: 'Avoid head-of-line stalls on the Redis event loop.' },
    ],
  },
  {
    id: 'CS10-5',
    title: 'Cache stampede',
    prereq: 'CS10-4',
    summary: 'When a viral hot cache key expires, thousands of concurrent requests miss simultaneously and stampede the database (**Thundering Herd**). Mitigate via **singleflight / request coalescing** (only 1 worker queries DB per key while peers await its promise), **distributed mutex**, or **probabilistic early expiration (XFetch)**.',
    codeLang: 'ts',
    code: `const inflight = new Map<string, Promise<unknown>>();
async function getCoalesced<T>(key: string, loader: () => Promise<T>): Promise<T> {
  if (inflight.has(key)) return inflight.get(key) as Promise<T>;
  const p = loader().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}`,
    tradeoff: 'In-process singleflight collapses per-instance bursts with zero extra infra; background refresh-ahead prevents user-facing miss latency altogether.',
    pitfall: 'Forgetting `.finally(() => inflight.delete(key))` so a failed loader permanently caches a rejected promise.',
    qa: ['How does probabilistic early expiration prevent stampedes without locks?', 'As a key approaches TTL, requests randomly recompute it early in the background with probability rising near expiry, refreshing before total expiration.'],
    mcqs: [
      { prompt: 'What causes a Cache Stampede (Thundering Herd)?', options: [
        'Many concurrent requests miss an expired hot key simultaneously and hammer the DB',
        'Too many CSS files',
        'Cache hit rate 99%',
        'Low CPU usage',
      ], correctIndex: 0, explanation: 'Synchronized misses overwhelm the origin DB.' },
      { prompt: 'What does request coalescing (singleflight) do on a cache miss?', options: [
        'Allows one in-flight DB fetch per key while concurrent callers await the same Promise',
        'Drops extra requests with 500',
        'Disables TTL',
        'Writes to disk',
      ], correctIndex: 0, explanation: 'Collapses N misses into 1 DB query per app instance.' },
      { prompt: 'Why use `.finally()` to clean up an in-flight Promise map?', options: [
        'Ensures the entry is removed on both success and failure so errors do not stick',
        'Makes Promises synchronous',
        'Speeds up JSON',
        'Required by SQL',
      ], correctIndex: 0, explanation: 'Failed lookups must clear so subsequent calls can retry.' },
      { prompt: 'What is "stale-while-revalidate" caching?', options: [
        'Serves slightly stale cached data instantly while asynchronously refreshing in the background',
        'Throws 503 during refresh',
        'Never caches',
        'Deletes DB rows',
      ], correctIndex: 0, explanation: 'Eliminates tail-latency spikes on expiry.' },
      { prompt: 'Which failure happens when a cache server crashes completely and DB lacks capacity for 100% uncached load?', options: ['Cascading overload / Cache Avalanche', 'SQL normalization', 'XSS', 'Heap compaction'], correctIndex: 0, explanation: 'Circuit breakers + rate limits protect the DB during cache loss.' },
    ],
  },
  {
    id: 'CS10-6',
    title: 'Caching trade-offs',
    prereq: 'CS10-5',
    summary: 'Synthesis: decide where caching belongs (CDN edge, HTTP `Cache-Control`, in-memory LRU, Redis cluster, DB buffer pool) and when NOT to cache (low hit-rate user-specific writes, strict linearizable financial balances).',
    codeLang: 'http',
    code: 'Cache-Control: public, max-age=60, stale-while-revalidate=300',
    tradeoff: 'Remember the golden rule: optimize slow DB queries and missing indexes BEFORE slapping Redis in front of bad SQL.',
    pitfall: 'Caching sensitive user-specific responses with `Cache-Control: public` at a shared CDN (leaking user A\'s data to user B!).',
    qa: ['When should you NOT add a Redis cache?', 'When the underlying DB query is already sub-millisecond with proper indexing, or when hit ratio is near zero (e.g. unique search queries) or strict immediate consistency is required.'],
    mcqs: [
      { prompt: 'What header prevents shared CDNs/proxies from caching private authenticated API responses?', options: [
        'Cache-Control: private, no-store',
        'Cache-Control: public, max-age=86400',
        'ETag: *',
        'Accept: */*',
      ], correctIndex: 0, explanation: 'private/no-store protects user-specific payloads from shared caches.' },
      { prompt: 'Before introducing Redis caching, what should you check first?', options: [
        'Whether the SQL query simply lacks an index or has an N+1 bug',
        'Whether CSS is dark mode',
        'Whether font is monospace',
        'Change HTTP to UDP',
      ], correctIndex: 0, explanation: 'Fixing a bad query/index is simpler and avoids cache invalidation complexity.' },
      { prompt: 'Which layer caches static immutable hashed JS bundles best?', options: [
        'CDN / Browser with `Cache-Control: public, max-age=31536000, immutable`',
        'PostgreSQL',
        'BullMQ',
        'Session cookie',
      ], correctIndex: 0, explanation: 'Content-hashed filenames allow 1-year edge caching.' },
      { prompt: 'What happens if hit ratio on a cache is 5%?', options: [
        'Cache adds serialization/network overhead on 95% of requests for almost zero DB savings',
        'DB becomes 20x faster',
        'Memory drops to 0',
        'Always beneficial',
      ], correctIndex: 0, explanation: 'Low hit-ratio caches are net negative.' },
      { prompt: 'How do you avoid thundering herd when deploying a cold Redis cluster?', options: [
        'Warm critical hot keys gradually or use singleflight + rate limiting',
        'Flush DB',
        'Set TTL=0',
        'Disable healthchecks',
      ], correctIndex: 0, explanation: 'Gradual warmup prevents overwhelming the origin DB.' },
    ],
  },
  // Week 11 — Message queues, retries, DLQ, delivery guarantees, workers
  {
    id: 'CS11-1',
    title: 'Message queues',
    prereq: 'CS10-6',
    summary: 'Message queues decouple producers from consumers asynchronously, absorbing traffic spikes (load leveling) and isolating slow downstream providers (email, webhooks, PDF export). Compare point-to-point **queues** (each message processed by one worker) vs **pub/sub topics** (broadcast to multiple independent subscriber groups).',
    codeLang: 'ts',
    code: `await emailQueue.add('welcome', { userId, template: 'welcome' }, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
});`,
    tradeoff: 'Queues improve API p95 latency and resilience at the expense of eventual consistency and operational monitoring.',
    pitfall: 'Publishing a queue job BEFORE the DB transaction commits (the worker reads the DB before the row is committed and throws NotFound!).',
    qa: ['Why must you enqueue jobs AFTER DB commit (or via Outbox pattern)?', 'If enqueued before `COMMIT`, a fast worker may query the DB before the transaction is visible, or execute a job whose transaction later rolled back.'],
    mcqs: [
      { prompt: 'What bug happens if you enqueue a job before the database transaction commits?', options: [
        'Worker may fail finding the uncommitted row or process work for a rolled-back transaction',
        'Queue sorts backward',
        'HTTP returns 301',
        'Redis deletes the DB',
      ], correctIndex: 0, explanation: 'Enqueue after commit or use the Transactional Outbox pattern.' },
      { prompt: 'What is the Transactional Outbox pattern?', options: [
        'Write the event row to an outbox table in the SAME DB transaction, then relay it to the queue reliably',
        'Send emails inside SQL triggers',
        'Disable DB commits',
        'Use localStorage',
      ], correctIndex: 0, explanation: 'Guarantees atomicity between DB state and published events.' },
      { prompt: 'Difference between a point-to-point Queue and Pub/Sub?', options: [
        'Queue delivers each message to one competing consumer; Pub/Sub delivers copies to every subscriber group',
        'Identical',
        'Queues only run in browsers',
        'Pub/Sub drops messages',
      ], correctIndex: 0, explanation: 'Queues distribute work; topics fan out events.' },
      { prompt: 'How do queues act as shock absorbers?', options: [
        'Producers enqueue fast into durable buffer while workers drain at a sustainable rate',
        'They block HTTP clients for 10 minutes',
        'They increase CPU clock',
        'They skip validation',
      ], correctIndex: 0, explanation: 'Prevents burst traffic from crushing downstream DBs/APIs.' },
      { prompt: 'What should a job payload carry?', options: [
        'Compact immutable IDs / event fields rather than huge stale snapshots when possible',
        'Database passwords',
        '100 MB raw video',
        'Plaintext private keys',
      ], correctIndex: 0, explanation: 'Keep queue payloads lightweight and secret-free.' },
    ],
  },
  {
    id: 'CS11-2',
    title: 'Retries and backoff',
    prereq: 'CS11-1',
    summary: 'Only retry **transient** errors (network timeouts, 429, 502/503/504)—NEVER retry permanent 400 validation or 401/403 auth errors. Always combine **exponential backoff** with **random jitter** (`delay * 2^attempt + random`) and cap maximum attempts.',
    codeLang: 'ts',
    code: `function backoffWithJitterMs(attempt: number, base = 500, cap = 30000): number {
  const exp = Math.min(cap, base * 2 ** attempt);
  return Math.round(Math.random() * exp); // Full jitter
}`,
    tradeoff: 'Full jitter spreads retry storms across time; retry budgets cap total retry amplification when a dependency is down.',
    pitfall: 'Retrying immediately in a tight loop (`while(true) call()`) without backoff/jitter, turning a brief hiccup into a self-inflicted DDoS.',
    qa: ['Why add jitter to exponential backoff?', 'If 1,000 workers fail at t=0, plain exponential backoff wakes all 1,000 at t=2s, t=4s, t=8s in synchronized waves; jitter desynchronizes retries.'],
    mcqs: [
      { prompt: 'Which HTTP error should NOT be retried automatically?', options: ['503 Service Unavailable', '400 Bad Request', '429 Too Many Requests', '504 Gateway Timeout'], correctIndex: 1, explanation: '400 indicates permanent invalid payload.' },
      { prompt: 'Why combine exponential backoff with random jitter?', options: [
        'Prevents synchronized retry waves (thundering herd) across failing callers',
        'Encrypts payloads',
        'Makes delays deterministic',
        'Eliminates timeouts',
      ], correctIndex: 0, explanation: 'Jitter spreads retries evenly.' },
      { prompt: 'What is a "retry storm" or retry amplification?', options: [
        'Each failing service layer retries 3x, multiplying 3*3*3 = 27x traffic against a struggling DB',
        'Fast caching',
        'Zero-downtime deploy',
        'SQL indexing',
      ], correctIndex: 0, explanation: 'Limit retries at edges and enforce circuit breakers + retry budgets.' },
      { prompt: 'Before retrying a non-idempotent operation safely, what must the receiver support?', options: ['Idempotency / deduplication key', 'HTTP/1.0', 'No timeouts', 'Plaintext HTTP'], correctIndex: 0, explanation: 'Prevents duplicate charges or emails on timeout retries.' },
      { prompt: 'What is a Circuit Breaker\'s Open state?', options: [
        'Fails fast immediately without calling the unhealthy downstream until a cooldown probe succeeds',
        'Retries 100 times',
        'Deletes logs',
        'Restarts OS',
      ], correctIndex: 0, explanation: 'Protects threads and gives failing upstreams time to recover.' },
    ],
  },
  {
    id: 'CS11-3',
    title: 'Dead letter queues',
    prereq: 'CS11-2',
    summary: 'A **Dead Letter Queue (DLQ)** captures messages that fail after max retries or crash parsing ("poison pills"), preventing one broken message from blocking healthy queue throughput forever. Pair DLQs with alerts, root-cause inspection, bug fix, and controlled replay.',
    codeLang: 'text',
    code: 'Main Queue --(max attempts exhausted)--> DLQ -> Alert On-Call -> Inspect Error -> Fix Code -> Replay Safe Subset',
    tradeoff: 'Isolates poison pills safely; requires operational runbook and metrics (`dlq_depth`) so failed jobs do not rot silently.',
    pitfall: 'Configuring a DLQ with zero monitoring/alerting—messages silently pile up unnoticed for weeks.',
    qa: ['How do you handle a "poison pill" message safely?', 'Route it to a DLQ after bounded retries (or immediately on schema deserialization failure), alert on DLQ depth > 0, fix the bug, and replay.',],
    mcqs: [
      { prompt: 'What is a "poison pill" message in a queue?', options: [
        'A malformed/unrecoverable message that repeatedly crashes workers on every attempt',
        'A fast message',
        'An encrypted TLS packet',
        'A SQL view',
      ], correctIndex: 0, explanation: 'Without DLQ eviction, poison pills starve or crash workers.' },
      { prompt: 'When should a message move to the Dead Letter Queue?', options: [
        'After exhausting max retry attempts or hitting an unrecoverable permanent error',
        'On every first run',
        'Never',
        'Before validation',
      ], correctIndex: 0, explanation: 'Gives transient issues a chance to recover first.' },
      { prompt: 'What critical operational setup makes a DLQ actually useful?', options: [
        'Alerting on DLQ depth + storing failure reason/stack + safe replay tooling',
        'Auto-deleting every 5 seconds',
        'Hiding logs',
        'Disabling retries',
      ], correctIndex: 0, explanation: 'Silent DLQs lose business events quietly.' },
      { prompt: 'Should you blindly replay all DLQ messages without fixing the underlying bug first?', options: [
        'No, they will simply fail again and cycle back into the DLQ',
        'Yes immediately',
        'Only at midnight',
        'Yes with 0 backoff',
      ], correctIndex: 0, explanation: 'Inspect error metadata and deploy fix/migration before replay.' },
      { prompt: 'What metadata should accompany a DLQ record?', options: [
        'Original payload, attempt count, last error message, and failure timestamp',
        'Only boolean true',
        'User plaintext password',
        'Nothing',
      ], correctIndex: 0, explanation: 'Essential context for debugging and selective replay.' },
    ],
  },
  {
    id: 'CS11-4',
    title: 'Delivery guarantees',
    prereq: 'CS11-3',
    summary: 'Distributed messaging offers **At-Most-Once** (fire-and-forget, may lose), **At-Least-Once** (retry until ACK; may deliver duplicates), and **Effectively-Once** (**At-Least-Once delivery + Idempotent Consumer** via deduplication table/key). True network-level exactly-once without consumer cooperation is impossible due to the Two Generals problem.',
    codeLang: 'sql',
    code: `-- Idempotent consumer pattern:
INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING;
-- Proceed with side effects ONLY if 1 row was inserted!`,
    tradeoff: 'At-least-once + idempotent consumer is the industry-standard practical recipe for reliable payments, webhooks, and alerts.',
    pitfall: 'Claiming "Kafka guarantees exactly-once so my webhook handler does not need idempotency"—external HTTP/DB side effects still require consumer idempotency!',
    qa: ['How do you achieve "effectively-once" processing in practice?', 'Combine at-least-once queue delivery (ACK only after DB commit) with an idempotent consumer (dedup key checked atomically in DB).'],
    mcqs: [
      { prompt: 'Which practical combination achieves effectively-once business state updates?', options: [
        'At-least-once delivery + idempotent consumer deduplication',
        'At-most-once UDP',
        'No ACKs',
        'Random sleep',
      ], correctIndex: 0, explanation: 'Duplicate deliveries become harmless no-ops.' },
      { prompt: 'When should a worker ACK a queue message?', options: [
        'After durable processing/DB commit succeeds (never before)',
        'Before reading payload',
        'Before DB write',
        'Every 10ms regardless',
      ], correctIndex: 0, explanation: 'ACKing before commit risks losing the message on crash.' },
      { prompt: 'What happens with At-Most-Once delivery if a worker crashes mid-job?', options: ['Message is lost (never retried)', 'Message retries forever', 'Duplicate created', 'DB rolls back'], correctIndex: 0, explanation: 'Acceptable only for non-critical telemetry/logs.' },
      { prompt: 'Why is an in-memory Set insufficient for consumer deduplication in production?', options: [
        'Lost on worker restart and not shared across multiple worker replicas',
        'Sets are O(n)',
        'JS lacks Set',
        'Too fast',
      ], correctIndex: 0, explanation: 'Persist dedup keys in PostgreSQL or durable Redis.' },
      { prompt: 'Which problem illustrates why two nodes over an unreliable network cannot achieve 100% coordinated certainty without retries?', options: ['Two Generals Problem', 'Traveling Salesman', 'N-Queens', 'Binary Search'], correctIndex: 0, explanation: 'Any final ACK could itself be dropped.' },
    ],
  },
  {
    id: 'CS11-5',
    title: 'Background workers',
    prereq: 'CS11-4',
    summary: 'Background workers should manage bounded concurrency, visibility timeouts/lock renewal for long jobs, graceful shutdown (`SIGTERM` stops pulling new jobs and waits for active jobs to finish), and clear heartbeat/progress metrics.',
    codeLang: 'ts',
    code: `process.on('SIGTERM', async () => {
  await worker.close(); // Stop claiming new jobs, finish active job cleanly
  process.exit(0);
});`,
    tradeoff: 'Graceful SIGTERM draining prevents half-finished jobs during rolling Kubernetes/Docker deploys.',
    pitfall: 'Running CPU-heavy work (video transcoding, huge PDF parsing) directly inside a Node worker event loop without offloading to child processes/worker threads, starving Redis lock renewal heartbeats!',
    qa: ['Why can blocking the Node event loop inside a BullMQ worker cause duplicate job execution?', 'The worker cannot send periodic lock-renewal heartbeats to Redis, so Redis thinks the worker died and hands the same job to another worker!'],
    mcqs: [
      { prompt: 'What should a worker do upon receiving SIGTERM during deployment?', options: [
        'Stop accepting new jobs, allow active jobs to finish within grace window, then close connections cleanly',
        'Exit immediately killing active DB writes',
        'Ignore SIGTERM forever',
        'Clear Redis',
      ], correctIndex: 0, explanation: 'Graceful shutdown prevents interrupted jobs.' },
      { prompt: 'Why can blocking synchronous CPU work inside a Node worker cause duplicate job runs?', options: [
        'Stalls lock-renewal heartbeats, causing Redis visibility lease to expire',
        'Turns TCP into UDP',
        'Deletes PostgreSQL',
        'Increases concurrency',
      ], correctIndex: 0, explanation: 'Offload heavy CPU to worker_threads or separate processes.' },
      { prompt: 'What controls how many jobs one worker process runs simultaneously?', options: ['Worker concurrency setting', 'CSS flex', 'DNS TTL', 'HTTP 404'], correctIndex: 0, explanation: 'Match concurrency to DB pool and downstream rate limits.' },
      { prompt: 'What does a visibility timeout / lock duration guarantee?', options: [
        'If a worker crashes mid-job, the job becomes visible again for another worker after timeout',
        'Hides logs',
        'Encrypts queue',
        'Disables retries',
      ], correctIndex: 0, explanation: 'Prevents crashed workers from stranding jobs forever.' },
      { prompt: 'Why configure per-job execution timeouts?', options: [
        'Stops a hung external socket from occupying a worker slot indefinitely',
        'Makes loops faster',
        'Disables ACKs',
        'Removes DLQ',
      ], correctIndex: 0, explanation: 'Always bound external network calls.' },
    ],
  },
  {
    id: 'CS11-6',
    title: 'Queue design mock',
    prereq: 'CS11-5',
    summary: 'Design synthesis for reliable async pipelines (EOP notifications, Heimdall ingestion): outbox publishing, partitioned queues, exponential backoff + jitter, DLQ + replay, and graceful worker scaling.',
    codeLang: 'text',
    code: 'API -> DB Tx (State + Outbox) -> Relay -> Queue (Partitions) -> Idempotent Workers -> DLQ',
    tradeoff: 'Simple Redis/BullMQ queues cover 95% of startup workloads; move to Kafka when you need multi-consumer replayable event logs at high throughput.',
    pitfall: 'Over-engineering Kafka + ZooKeeper for 50 emails/hour when PostgreSQL/BullMQ is simpler and sufficient.',
    qa: ['BullMQ/RabbitMQ vs Kafka?', 'Message queues (BullMQ/RabbitMQ) shine for task queues with per-message routing/retry/delete-on-ack; Kafka shines for high-throughput durable partitioned logs with multiple independent consumer groups replaying history.'],
    mcqs: [
      { prompt: 'When is Kafka a better fit than a standard task queue?', options: [
        'High-throughput event streaming where multiple consumer groups independently replay historical partitions',
        'Sending 10 welcome emails per day',
        'Browser UI state',
        'Simple cron timer',
      ], correctIndex: 0, explanation: 'Kafka\'s retained commit log supports multi-consumer replay.' },
      { prompt: 'How do you preserve ordering per tenant while scaling workers horizontally?', options: [
        'Partition/shard queue by `org_id` so one consumer handles one partition sequentially',
        'Run 1 global thread for everything',
        'Disable ACKs',
        'Use random delays',
      ], correctIndex: 0, explanation: 'Partitioning by key preserves per-key FIFO while scaling across partitions.' },
      { prompt: 'What metric detects worker saturation earliest?', options: ['Queue depth / oldest unacked message age rising steadily', 'HTML tag count', 'Favicon size', 'Disk label'], correctIndex: 0, explanation: 'Rising lag indicates consumers cannot keep up with producers.' },
      { prompt: 'What protects downstream rate-limited third-party APIs from worker bursts?', options: ['Queue-level rate limiter / concurrency cap + backoff', 'Infinite concurrency', 'No retries', 'Removing timeouts'], correctIndex: 0, explanation: 'Throttle worker throughput to match downstream SLA.' },
      { prompt: 'Why combine Outbox + Idempotent Consumer?', options: [
        'Guarantees neither lost events on producer side nor duplicate mutations on consumer side',
        'Eliminates SQL',
        'Replaces HTTPS',
        'Avoids tests',
      ], correctIndex: 0, explanation: 'End-to-end reliability across DB and queue boundaries.' },
    ],
  },
  // Week 12 — JWT, OAuth2, RBAC, XSS/CSRF, SQLi, Security review
  {
    id: 'CS12-1',
    title: 'JWT and sessions',
    prereq: 'CS04-4',
    summary: '**Stateful sessions** store a random opaque session ID in Redis/DB and send it in an `HttpOnly; Secure; SameSite=Lax` cookie—trivial to revoke instantly. **JWTs** are signed (`header.payload.signature`) stateless tokens (readable base64url—NEVER put secrets inside JWT payload!). Use short-lived access JWTs (5–15m) + rotating revocable refresh tokens.',
    codeLang: 'http',
    code: 'Set-Cookie: refresh_token=...; HttpOnly; Secure; SameSite=Lax; Path=/v1/auth/refresh',
    tradeoff: 'Opaque server sessions win on instant logout/revocation; JWTs shine for short-lived stateless microservice verification via JWKS.',
    pitfall: 'Storing JWTs in `localStorage` (accessible to any XSS script!) or accepting `alg: "none"` in weak JWT libraries.',
    qa: ['Are JWT payloads encrypted by default?', 'NO! Standard JWS JWTs are only Base64URL-encoded and signed for integrity—anyone can decode and read the payload. Never store secrets or sensitive PII in a JWT.'],
    mcqs: [
      { prompt: 'Why avoid storing long-lived auth tokens in `localStorage`?', options: [
        'Any XSS vulnerability can read localStorage directly, whereas HttpOnly cookies are invisible to JS',
        'localStorage expires every 5 seconds',
        'HTTPS blocks localStorage',
        'localStorage is encrypted',
      ], correctIndex: 0, explanation: 'HttpOnly cookies mitigate token theft via XSS.' },
      { prompt: 'Can anyone decode a standard signed JWT payload without knowing the secret key?', options: [
        'Yes, header and payload are plain Base64URL-encoded JSON',
        'No, it is AES encrypted',
        'Only the browser can',
        'Only SHA-256',
      ], correctIndex: 0, explanation: 'Signature verifies authenticity, not confidentiality.' },
      { prompt: 'How do you support instant logout with short-lived JWT access tokens?', options: [
        'Keep access TTL short (e.g. 10m) and store/revoke refresh tokens server-side (plus optional blocklist)',
        'Set JWT expiry to 10 years',
        'Never verify signatures',
        'Use HTTP GET',
      ], correctIndex: 0, explanation: 'Revoking the refresh token stops new access token minting.' },
      { prompt: 'What must `jwt.verify(token, key, { algorithms: ["RS256"] })` always specify?', options: [
        'Explicit allowed algorithms to block `alg: none` or HS256/RS256 key-confusion attacks',
        'User password',
        'CSS theme',
        'Browser name',
      ], correctIndex: 0, explanation: 'Never trust the unverified `alg` header blindly.' },
      { prompt: 'When is a stateful Redis session simpler and safer than JWT?', options: [
        'Monolith/BFF web apps needing immediate single-session revocation and zero token bloat',
        'Never',
        'Static HTML with no login',
        'DNS servers',
      ], correctIndex: 0, explanation: 'Opaque session cookies are simple and instantly revocable.' },
    ],
  },
  {
    id: 'CS12-2',
    title: 'OAuth2',
    prereq: 'CS12-1',
    summary: 'OAuth 2.0 delegates authorization via **Authorization Code Flow + PKCE**: browser redirects to provider -> user consents -> provider redirects back with short-lived `code` + `state` -> backend exchanges `code` + `code_verifier` (+ `client_secret`) server-to-server for tokens. **OIDC** adds an `id_token` for authentication.',
    codeLang: 'text',
    code: 'Browser -> Auth Server (/authorize + state + code_challenge) -> Callback (?code&state) -> Backend POST /token (+ code_verifier) -> Access/ID Token',
    tradeoff: 'Authorization Code + PKCE prevents token exposure in browser URL fragments/history (replacing deprecated Implicit Flow).',
    pitfall: 'Omitting `state` parameter verification (exposing login CSRF) or returning raw OAuth access tokens in frontend URLs.',
    qa: ['Why does PKCE protect Authorization Code flow?', 'The client generates a random `code_verifier` and sends its SHA-256 `code_challenge` initially; even if an attacker intercepts the authorization `code`, they cannot exchange it without the `code_verifier`.'],
    mcqs: [
      { prompt: 'What does the `state` parameter prevent in OAuth2?', options: ['Login CSRF attacks on the redirect callback', 'SQL injection', 'XSS', 'Cache stampede'], correctIndex: 0, explanation: 'Binds callback to the initiating browser session.' },
      { prompt: 'Which OAuth2 flow is deprecated for SPAs/mobile apps in favor of Auth Code + PKCE?', options: ['Implicit Flow (token in URL hash)', 'Client Credentials', 'PKCE', 'Device Code'], correctIndex: 0, explanation: 'Tokens in URLs leak via history and Referer headers.' },
      { prompt: 'Difference between OAuth 2.0 and OpenID Connect (OIDC)?', options: [
        'OAuth 2.0 is authorization (delegated API access); OIDC adds an authentication layer (`id_token` JWT) on top',
        'Identical',
        'OIDC replaces HTTPS',
        'OAuth 2.0 is for SQL only',
      ], correctIndex: 0, explanation: 'OIDC standardizes user identity claims.' },
      { prompt: 'Which OAuth2 flow is used for machine-to-machine backend service calls with no human user?', options: ['Client Credentials Flow', 'Implicit Flow', 'PKCE', 'Password Grant'], correctIndex: 0, explanation: 'Service authenticates directly with client credentials.' },
      { prompt: 'How should RepoTracker store a user\'s GitHub OAuth refresh/access token?', options: [
        'Encrypted at rest (e.g. AES-256-GCM) on backend, never committed or sent to browser logs',
        'Plaintext in public GitHub',
        'In URL query params',
        'In browser document.title',
      ], correctIndex: 0, explanation: 'Protect third-party tokens as high-value secrets.' },
    ],
  },
  {
    id: 'CS12-3',
    title: 'RBAC and tenancy',
    prereq: 'CS12-2',
    summary: 'Multi-tenant RBAC enforces **both** *who you are / what role you hold* (Admin, Member, Viewer) **and** *which tenant (`org_id`) you belong to* on every resource query. Never trust a client-supplied `org_id` in body/query without checking membership from the verified session.',
    codeLang: 'sql',
    code: `-- Defense in depth: scope every query by verified req.user.orgId
SELECT * FROM projects WHERE id = $1 AND org_id = $2;`,
    tradeoff: 'PostgreSQL Row-Level Security (RLS) acts as a DB-level safety net alongside application-layer guards.',
    pitfall: '**IDOR (Insecure Direct Object Reference)**: `GET /v1/invoices/304` checks authentication (`req.user`) but forgets `AND org_id = req.user.orgId`, leaking another org\'s invoice!',
    qa: ['What is an IDOR vulnerability in a multi-tenant SaaS?', 'An authenticated user modifies an ID parameter (`/invoices/304`) and accesses another organization\'s record because the backend failed to check tenant ownership.'],
    mcqs: [
      { prompt: 'What causes an IDOR vulnerability in a multi-tenant endpoint?', options: [
        'Checking login only without verifying resource ownership (`org_id`) on the requested record',
        'Using HTTPS',
        'Using parameterized SQL',
        'Setting SameSite cookies',
      ], correctIndex: 0, explanation: 'Always scope reads/writes by verified tenant context.' },
      { prompt: 'Where should `org_id` for authorization come from?', options: [
        'Verified server session / JWT claims + DB membership check, never unverified request body alone',
        'document.cookie read by client JS',
        'URL hash',
        'User-Agent',
      ], correctIndex: 0, explanation: 'Never trust client-asserted tenant IDs blindly.' },
      { prompt: 'What does PostgreSQL Row-Level Security (RLS) add?', options: [
        'Enforces tenant filtering policies inside the database engine itself as defense-in-depth',
        'Encrypts disks',
        'Replaces JWT',
        'Disables indexes',
      ], correctIndex: 0, explanation: 'Protects against missing WHERE clauses in app code.' },
      { prompt: 'Should a Viewer role be prevented in backend guards, or only hidden in React UI?', options: [
        'Enforced strictly in backend guards/policies (UI hiding is convenience only, not security)',
        'UI hiding is enough',
        'Only in CSS',
        'Only on Tuesdays',
      ], correctIndex: 0, explanation: 'Attackers call APIs directly bypassing UI.' },
      { prompt: 'What is Principle of Least Privilege?', options: [
        'Grant each user, token, and service only the minimal permissions needed for its task',
        'Give every user Admin first',
        'Share one root DB user across all apps',
        'Disable auth in staging',
      ], correctIndex: 0, explanation: 'Minimizes blast radius on compromise.' },
    ],
  },
  {
    id: 'CS12-4',
    title: 'XSS and CSRF',
    prereq: 'CS12-3',
    summary: '**XSS (Cross-Site Scripting)** injects untrusted JS into a page; prevent it via contextual output escaping (React JSX auto-escapes text), sanitizing any Markdown/HTML (disable raw HTML, use Sanitizer API / DOMPurify), blocking `javascript:` URLs, and **CSP**. **CSRF (Cross-Site Request Forgery)** tricks an authenticated browser into sending cookies cross-site; prevent via `SameSite=Lax/Strict`, CSRF tokens, and CORS/Origin checks.',
    codeLang: 'ts',
    code: `// Safe external URL check (blocks javascript: and data: URIs)
const isHttps = (url: string) => new URL(url).protocol === 'https:';`,
    tradeoff: 'Strict CSP (`script-src \'self\'; object-src \'none\'`) blocks inline injected scripts as a strong second line of defense.',
    pitfall: 'Using `dangerouslySetInnerHTML` on unescaped Markdown, or accepting `href={userUrl}` without validating `https:` protocol (`javascript:alert(1)` executes on click!).',
    qa: ['Why does `href={userProvidedUrl}` still cause XSS in React even though JSX escapes text?', 'React escapes text content, NOT `javascript:` URIs inside `href`; clicking the link executes arbitrary JS in the origin unless `https:`/`http:` is validated.'],
    mcqs: [
      { prompt: 'How can `href={untrustedUrl}` execute XSS in React?', options: [
        'If untrustedUrl starts with `javascript:`, clicking the link runs script unless protocol is validated',
        'React never escapes anything',
        'CSS runs JS',
        'HTTP GET steals cookies',
      ], correctIndex: 0, explanation: 'Validate URL protocols explicitly (https: only).' },
      { prompt: 'Which cookie attribute is the primary modern defense against CSRF?', options: ['SameSite=Lax (or Strict)', 'Max-Age', 'Domain=*', 'Path=/'], correctIndex: 0, explanation: 'SameSite prevents sending cookies on cross-site state-changing requests.' },
      { prompt: 'Why is `eval()` or `new Function()` on user/workbook input dangerous?', options: [
        'Executes arbitrary injected code with full origin/IndexedDB access',
        'Slows CSS',
        'Breaks TypeScript',
        'Blocks Flexbox',
      ], correctIndex: 0, explanation: 'Treat imported data strictly as inert data.' },
      { prompt: 'What does `rel="noopener noreferrer"` on external `target="_blank"` links prevent?', options: [
        'Reverse tabnabbing (`window.opener` access) and Referer URL leakage',
        'SQL injection',
        'Deadlocks',
        'DNS caching',
      ], correctIndex: 0, explanation: 'Isolates the opened tab from the opener window.' },
      { prompt: 'Does CORS stop a malicious site from sending a simple POST with cookies?', options: [
        'No—CORS only blocks reading the response; the request can still hit the server unless SameSite/CSRF token/Origin checks block it',
        'Yes always',
        'CORS stops all TCP packets',
        'Only in Firefox',
      ], correctIndex: 0, explanation: 'Enforce SameSite cookies + CSRF/Origin validation server-side.' },
    ],
  },
  {
    id: 'CS12-5',
    title: 'SQL injection prevention',
    prereq: 'CS12-4',
    summary: 'SQL injection occurs when untrusted input concatenates into SQL syntax, changing query structure. Always use **parameterized queries / prepared statements** (`$1`, `$2` placeholders) so input is bound strictly as literal values, never parsed as SQL.',
    codeLang: 'ts',
    code: `// SAFE: Parameterized query binds $1 as data literal, never SQL syntax
await pool.query('SELECT id, email FROM users WHERE org_id = $1 AND email = $2', [orgId, email]);`,
    tradeoff: 'For dynamic `ORDER BY` column names (which SQL parameters cannot bind!), validate against an explicit **allowlist map** (`const SORT_COLS = { created: "created_at", amount: "amount" }`).',
    pitfall: 'Assuming an ORM makes you immune while still writing `prisma.$queryRawUnsafe(`... ORDER BY ${req.query.sort}`)`!',
    qa: ['How do you safely handle dynamic ORDER BY sort columns when SQL parameters only bind values?', 'Map user sort keys through a strict static allowlist dictionary (`SORT_MAP[key] ?? "created_at"`)—never interpolate user strings directly into SQL.'],
    mcqs: [
      { prompt: 'What is the primary defense against SQL injection?', options: [
        'Parameterized queries / prepared statements separating SQL syntax from data values',
        'Replacing single quotes manually in JS',
        'Base64 encoding inputs',
        'Using POST instead of GET',
      ], correctIndex: 0, explanation: 'Prepared statements bind parameters strictly as non-executable data.' },
      { prompt: 'How do you make dynamic `ORDER BY` column names safe from SQL injection?', options: [
        'Map input against a strict hardcoded allowlist of permitted column identifiers',
        'Wrap column name in `$1` (SQL ignores/breaks)',
        'Use string template directly',
        'Use regex strip spaces',
      ], correctIndex: 0, explanation: 'Identifiers cannot be parameterized, so allowlisting is mandatory.' },
      { prompt: 'Why is escaping quotes manually (`str.replace("\'", "")`) brittle compared to prepared statements?', options: [
        'Fails on numeric/identifier contexts, multi-byte encodings, and complex SQL dialects',
        'Slows CPU by 50%',
        'Requires Java 21',
        'Breaks JSON',
      ], correctIndex: 0, explanation: 'Prepared statements solve the root parsing boundary.' },
      { prompt: 'Why pair parameterized queries with least-privilege DB roles?', options: [
        'Limits damage if any flaw occurs (e.g. app DB user cannot DROP DATABASE or read unrelated schemas)',
        'Replaces prepared statements',
        'Disables TLS',
        'Avoids indexes',
      ], correctIndex: 0, explanation: 'Defense-in-depth.' },
      { prompt: 'Is `SELECT * FROM tasks WHERE id = ${id}` safe if TypeScript types `id: string`?', options: [
        'No! TypeScript types vanish at runtime and string interpolation allows SQLi',
        'Yes',
        'Only in Vite',
        'Only in Postgres',
      ], correctIndex: 0, explanation: 'Never interpolate variables into SQL strings.' },
    ],
  },
  {
    id: 'CS12-6',
    title: 'Security review',
    prereq: 'CS12-5',
    summary: 'OWASP Top 10 security checklist across Ascend, EOP, Heimdall, and RepoTracker: Broken Access Control (IDOR/RBAC), Injection (SQLi/XSS), Cryptographic Failures (Argon2id, TLS, secret hygiene), SSRF (allowlist URLs/blocks internal metadata IPs), and Rate Limiting.',
    codeLang: 'text',
    code: 'Security Gate: AuthN (HttpOnly/Argon2) + AuthZ (tenant+role) + Parameterized SQL + Escaped/Sanitized UI + Secret Hygiene',
    tradeoff: 'Automated SAST/secret scanning + dependency audits catch trivial leaks early, while threat modeling catches logic flaws like IDOR and SSRF.',
    pitfall: 'Embedding secret API keys in `VITE_*` client env vars (every `VITE_*` variable is bundled publicly into browser JS!).',
    qa: ['Why must you NEVER put secret API keys in `VITE_*` environment variables?', 'Vite inlines `VITE_*` values directly into static browser JavaScript bundles served to every visitor; use a backend proxy or user-supplied local config instead.'],
    mcqs: [
      { prompt: 'Which OWASP #1 vulnerability occurs when a user reads another tenant\'s record by changing an ID?', options: ['Broken Access Control (IDOR)', 'XSS', 'Buffer overflow', 'Clickjacking'], correctIndex: 0, explanation: 'Always verify ownership + role server-side.' },
      { prompt: 'Why are `VITE_*` environment variables unsuitable for private API secrets?', options: [
        'Vite embeds them verbatim into public client-side JS bundles',
        'Vite deletes them',
        'They only work in CSS',
        'They expire in 1 minute',
      ], correctIndex: 0, explanation: 'Client bundles are public.' },
      { prompt: 'What is SSRF (Server-Side Request Forgery)?', options: [
        'Tricking a backend into fetching attacker-chosen internal URLs like `http://169.254.169.254` cloud metadata',
        'CSS layout shift',
        'Slow SQL query',
        'Browser back button',
      ], correctIndex: 0, explanation: 'Validate URLs, enforce HTTPS, and block private/link-local IP ranges.' },
      { prompt: 'Which password hashing algorithms are recommended today?', options: ['Argon2id (or bcrypt with strong cost)', 'MD5', 'SHA-1', 'Base64'], correctIndex: 0, explanation: 'Memory-hard salted slow hashes resist GPU cracking.' },
      { prompt: 'How should secrets like webhook HMAC secrets reach production containers?', options: [
        'Runtime secret manager / environment injection, never committed in git',
        'Committed in `.env` inside git',
        'Inside README.md',
        'In index.html',
      ], correctIndex: 0, explanation: 'Keep secrets strictly out of git and bundles.' },
    ],
  },
  // Week 13 — SOLID, Factory & Strategy, DI, Repository, Clean Architecture, LLD
  {
    id: 'CS13-1',
    title: 'SOLID',
    prereq: 'CS02-5',
    summary: 'Deepening SOLID for backend LLD: isolate business domain rules from HTTP controllers and SQL drivers so rules can be unit tested in milliseconds without booting Postgres or HTTP.',
    codeLang: 'ts',
    code: 'interface Clock { nowIso(): string; } // Inject Clock instead of calling new Date() everywhere',
    tradeoff: 'Injecting clocks, ID generators, and repositories eliminates flaky time-dependent unit tests.',
    pitfall: 'Putting business state transitions inside React JSX or SQL stored procedures scattered across layers.',
    qa: ['How does Dependency Inversion improve testability?', 'By accepting narrow interfaces (Repository, Clock, PaymentGateway) via constructor, tests pass lightweight in-memory fakes without Docker or network.'],
    mcqs: [
      { prompt: 'Why inject a `Clock` or pass `referenceDate` into pure domain functions?', options: [
        'Makes date/streak/overdue tests deterministic regardless of when CI runs',
        'Replaces TypeScript',
        'Makes UI dark mode',
        'Disables timezones',
      ], correctIndex: 0, explanation: 'Pure date/time injection prevents midnight/timezone flakiness.' },
      { prompt: 'Which SOLID principle keeps domain logic decoupled from concrete Postgres/Redis drivers?', options: ['Dependency Inversion Principle', 'Liskov Substitution', 'Interface Segregation', 'SRP only'], correctIndex: 0, explanation: 'Domain defines interfaces; infra implements them.' },
      { prompt: 'Why keep domain calculation modules (`src/domain/calculations/*`) free of DOM or IndexedDB calls?', options: [
        'Pure functions are trivial to reason about, compose, and unit-test',
        'Browsers forbid pure functions',
        'Vite requires it',
        'Makes bundles bigger',
      ], correctIndex: 0, explanation: 'Pure core + thin I/O shell.' },
      { prompt: 'What is a "God Object" anti-pattern?', options: [
        'One giant class/module owning unrelated auth, billing, UI, and DB responsibilities (violating SRP)',
        'A small record',
        'An enum',
        'A pure helper',
      ], correctIndex: 0, explanation: 'Split along cohesive responsibility boundaries.' },
      { prompt: 'When should you extract an interface in TypeScript/Java?', options: [
        'At true architectural boundaries or multiple implementations, not for single-use trivial helpers',
        'For every single 2-line function',
        'Never',
        'Only in tests',
      ], correctIndex: 0, explanation: 'Avoid speculative over-engineering.' },
    ],
  },
  {
    id: 'CS13-2',
    title: 'Factory and strategy',
    prereq: 'CS13-1',
    summary: '**Strategy** encapsulates interchangeable algorithms behind one interface (e.g. shipping/discount rules, rate-limit algorithms). **Factory** centralizes object creation based on type/config without scattering `if/else new Concrete()` blocks across callers.',
    codeLang: 'ts',
    code: `const STRATEGIES: Record<string, (amt: number) => number> = {
  flat: (a) => Math.max(0, a - 100),
  percent: (a) => Math.round(a * 0.9),
};`,
    tradeoff: 'Table-driven strategy maps eliminate repetitive `switch/if-else` branches cleanly.',
    pitfall: 'Duplicating identical `switch (type)` logic in 5 places instead of using a single Strategy map/Factory.',
    qa: ['Difference between Strategy and State pattern?', 'Strategy swaps an algorithm chosen externally by caller/config; State transitions an object\'s internal behavior as its lifecycle state changes (e.g. Order: Pending -> Paid -> Shipped).'],
    mcqs: [
      { prompt: 'Which pattern replaces long `if/else` chains selecting pricing/routing algorithms?', options: ['Strategy pattern (or mapping table)', 'Singleton', 'Decorator', 'Proxy'], correctIndex: 0, explanation: 'Maps keys to uniform Strategy implementations.' },
      { prompt: 'What does a Factory encapsulate?', options: [
        'Object instantiation and variant selection logic',
        'SQL queries',
        'CSS colors',
        'Event loops',
      ], correctIndex: 0, explanation: 'Callers request an abstraction without coupling to concrete constructors.' },
      { prompt: 'Which pattern dynamically wraps an object to add cross-cutting behavior (logging, caching, retries) without modifying it?', options: ['Decorator / Wrapper', 'Singleton', 'Iterator', 'Memento'], correctIndex: 0, explanation: 'Decorators compose cleanly around an interface.' },
      { prompt: 'Why prefer table-driven dispatch maps over giant switch statements?', options: [
        'Uniform handling, easy extensibility, and less duplicated boilerplate',
        'Switches are illegal in TS',
        'Maps disable types',
        'Slower',
      ], correctIndex: 0, explanation: 'Clean extensible lookup.' },
      { prompt: 'Why are global mutable Singletons risky in server tests?', options: [
        'Shared mutable state leaks across parallel tests',
        'Singletons cannot compile',
        'Singletons block HTTP',
        'They require React',
      ], correctIndex: 0, explanation: 'Prefer scoped DI instances per container/test.' },
    ],
  },
  {
    id: 'CS13-3',
    title: 'Dependency injection',
    prereq: 'CS13-2',
    summary: 'Dependency Injection supplies collaborators via constructor parameters instead of internal `new PostgresClient()` calls. DI containers (NestJS, Spring) wire the object graph at startup, while keeping classes framework-agnostic when constructors accept plain interfaces.',
    codeLang: 'ts',
    code: `export class AlertService {
  constructor(private readonly repo: AlertRepo, private readonly notifier: Notifier) {}
}`,
    tradeoff: 'Constructor DI fails fast at startup on missing bindings rather than crashing mid-request.',
    pitfall: 'Circular dependencies (`ServiceA` injects `ServiceB` which injects `ServiceA`)—fix by extracting a shared lower-level service or domain event.',
    qa: ['How do you resolve a circular dependency between ServiceA and ServiceB?', 'Extract the shared logic into a third ServiceC depended upon by both, or invert one direction using domain events/callbacks.'],
    mcqs: [
      { prompt: 'What is the cleanest form of Dependency Injection?', options: ['Constructor injection', 'Global static mutable setter', 'Field reflection override', 'eval()'], correctIndex: 0, explanation: 'Makes required dependencies explicit and immutable.' },
      { prompt: 'What does a circular dependency between ServiceA and ServiceB usually indicate?', options: [
        'Blurred responsibility boundary—extract shared logic into ServiceC or use events',
        'Good architecture',
        'Fast CPU',
        'Required by SOLID',
      ], correctIndex: 0, explanation: 'Module graphs should form a DAG.' },
      { prompt: 'Why pass `database: AscendDatabase = db` as an optional parameter in repository functions?', options: [
        'Production uses singleton `db`, while tests inject isolated temporary Dexie instances cleanly',
        'To break IndexedDB',
        'To avoid TypeScript',
        'Required by Vite',
      ], correctIndex: 0, explanation: 'Zero-boilerplate test isolation.' },
      { prompt: 'IoC (Inversion of Control) means:', options: [
        'The framework/composition root wires dependencies and calls your handlers rather than your code manually constructing everything',
        'Disabling error handling',
        'Running code backward',
        'Using raw HTML',
      ], correctIndex: 0, explanation: 'Inverts instantiation control to the composition root.' },
      { prompt: 'When does DI fail fast vs fail late?', options: [
        'Constructor wiring checks dependencies at app boot rather than at runtime request',
        'Always fails only in prod',
        'Never fails',
        'Fails in CSS',
      ], correctIndex: 0, explanation: 'Startup graph validation catches missing bindings early.' },
    ],
  },
  {
    id: 'CS13-4',
    title: 'Repository pattern',
    prereq: 'CS13-3',
    summary: 'Repositories encapsulate persistence queries behind collection-like domain methods (`findByOrgAndStatus`, `saveAtomically`), keeping SQL/Dexie details out of controllers and domain services.',
    codeLang: 'ts',
    code: `export interface TaskRepository {
  findByProject(orgId: string, projectId: string): Promise<Task[]>;
  save(task: Task): Promise<void>;
}`,
    tradeoff: 'Explicit repository methods prevent leaky arbitrary query objects and enforce tenant scoping (`orgId`) centrally.',
    pitfall: 'Creating a generic `Repository<T>` with `query(rawSql)` that leaks SQL/ORM specifics straight back into services.',
    qa: ['Why pass `orgId` explicitly into every repository method in multi-tenant apps?', 'Makes tenant isolation part of the type signature so callers cannot accidentally query across tenants.'],
    mcqs: [
      { prompt: 'Primary purpose of the Repository pattern?', options: [
        'Encapsulate persistence details and present a clean domain-oriented storage boundary',
        'Replace Git',
        'Render React components',
        'Remove primary keys',
      ], correctIndex: 0, explanation: 'Separates domain logic from SQL/IndexedDB mechanics.' },
      { prompt: 'Where should transactional boundaries (`BEGIN ... COMMIT` / Dexie `transaction`) live?', options: [
        'At the unit-of-work / repository operation encapsulating an atomic business action',
        'Inside JSX click handlers',
        'Inside CSS',
        'Inside HTML meta tags',
      ], correctIndex: 0, explanation: 'Keeps multi-table writes atomic.' },
      { prompt: 'Why separate canonical plan tables from user `taskProgress` in Ascend\'s repositories?', options: [
        'Seed workbook reimports upsert canonical syllabus safely without wiping user progress',
        'IndexedDB allows only 1 row per table',
        'For JSON minification',
        'To prevent CSS conflicts',
      ], correctIndex: 0, explanation: 'Clean separation of seed state vs mutable user state.' },
      { prompt: 'What is a N+1 risk hidden behind naive repositories?', options: [
        'Calling `repo.findUser(t.assigneeId)` inside a loop over 100 tasks',
        'Returning arrays',
        'Using async/await',
        'Using TypeScript',
      ], correctIndex: 0, explanation: 'Provide batch `findByIds` or joined projections.' },
      { prompt: 'Should repository methods return raw HTTP Response objects?', options: ['No, return typed domain models or DTOs', 'Yes', 'Only 404', 'Only strings'], correctIndex: 0, explanation: 'Keep HTTP concerns in controllers.' },
    ],
  },
  {
    id: 'CS13-5',
    title: 'Clean architecture',
    prereq: 'CS13-4',
    summary: 'Clean / Hexagonal (Ports & Adapters) Architecture places **Domain Entities & Rules** at the center with inward-only dependencies: Controllers/UI and DB/External Clients sit on the outer edge implementing Ports owned by the core.',
    codeLang: 'text',
    code: 'UI / Controllers  -->  Application Use Cases  -->  Pure Domain Core\nDB / Workers      -->  (implement core Ports)  --^',
    tradeoff: 'Avoid over-layering trivial CRUD scripts; use Hexagonal ports where business invariants, multiple UIs/workers, or external APIs evolve independently.',
    pitfall: 'Mapping the exact same 15 fields across 5 redundant DTO classes when a single shared domain type suffices.',
    qa: ['What is the Dependency Rule in Clean Architecture?', 'Source code dependencies must point strictly inward toward higher-level domain policies; inner domain code never imports Express, React, or SQL drivers.'],
    mcqs: [
      { prompt: 'In Clean/Hexagonal Architecture, which direction do source dependencies point?', options: [
        'Inward: outer adapters (UI, DB) depend on inner domain/use-case ports',
        'Outward: domain imports React and Postgres',
        'Randomly',
        'Circularly',
      ], correctIndex: 0, explanation: 'Keeps core rules framework-independent.' },
      { prompt: 'What is a "Port" vs an "Adapter"?', options: [
        'Port = interface defined by core; Adapter = concrete implementation (e.g. PostgresRepo, HttpController)',
        'TCP port 80 only',
        'USB cable',
        'Identical',
      ], correctIndex: 0, explanation: 'Adapters plug into ports.' },
      { prompt: 'When is Clean Architecture overkill?', options: [
        'Tiny throwaway scripts or simple pass-through CRUD with zero domain logic',
        'Multi-tenant SaaS backends',
        'Payment/ledger systems',
        'Long-lived products',
      ], correctIndex: 0, explanation: 'Match architectural ceremony to domain complexity.' },
      { prompt: 'Where do `src/domain/calculations/*` live in Ascend?', options: [
        'Pure inner core with zero UI/DB imports',
        'Inside React JSX',
        'Inside CSS',
        'Inside Service Worker only',
      ], correctIndex: 0, explanation: 'Cleanly testable pure logic.' },
      { prompt: 'Why keep domain entities independent of ORM decorators when logic is complex?', options: [
        'Allows fast pure unit testing and swapping storage engines cleanly',
        'ORMs forbid classes',
        'TypeScript forbids decorators',
        'No benefit',
      ], correctIndex: 0, explanation: 'Decouples business rules from persistence libraries.' },
    ],
  },
  {
    id: 'CS13-6',
    title: 'LLD interview',
    prereq: 'CS13-5',
    summary: 'Low-Level Design (LLD) 45-minute structure: (1) Clarify requirements & constraints (concurrency? extensibility?), (2) Identify core entities & value objects, (3) Define interfaces/patterns (Strategy, State, Factory), (4) Implement key thread-safe methods cleanly with edge-case checks.',
    codeLang: 'java',
    code: '// LLD example: ParkingLot / RateLimiter / Splitwise\n// Always discuss concurrency (locks/atomics) + extensibility (Strategy) + edge cases',
    tradeoff: 'Clean small interfaces + working core method beats 15 empty boilerplate classes.',
    pitfall: 'Writing getters/setters for 20 minutes and running out of time before coding the core algorithm or concurrency guard.',
    qa: ['What separates a strong fresher LLD interview from an average one?', 'Explicitly handling edge cases (invalid inputs, capacity full, concurrency safety) and naming real extension seams (Strategy/Factory) without over-engineering.'],
    mcqs: [
      { prompt: 'What should you do in the first 5 minutes of an LLD interview?', options: [
        'Clarify core use cases, constraints, scale/concurrency expectations, and out-of-scope items',
        'Write 12 empty files immediately',
        'Code a UI',
        'Skip requirements',
      ], correctIndex: 0, explanation: 'Scoping avoids designing the wrong system.' },
      { prompt: 'Which aspects elevate a Parking Lot or Splitwise LLD solution?', options: [
        'Clean domain invariants, Strategy for pricing/splitting, and thread-safe state updates',
        'Using global variables',
        'Ignoring invalid inputs',
        'Hardcoding 1 user',
      ], correctIndex: 0, explanation: 'Shows production rigor.' },
      { prompt: 'Why avoid excessive unused getter/setter boilerplate in whiteboard LLD?', options: [
        'Wastes time—focus on meaningful behavior, invariants, and core contracts',
        'Getters are illegal in Java',
        'Causes OOM',
        'Breaks polymorphism',
      ], correctIndex: 0, explanation: 'Prioritize core behavior and edge cases.' },
      { prompt: 'How do you make a money-splitting LLD safe from rounding errors?', options: [
        'Use integer minor units (paise/cents) and distribute remainder paise deterministically',
        'Use float',
        'Truncate randomly',
        'Ignore remainders',
      ], correctIndex: 0, explanation: 'Sum of splits must equal exact total.' },
      { prompt: 'What should you do after coding the core LLD classes?', options: [
        'Walk through a concrete test scenario and edge cases line-by-line',
        'Stop immediately',
        'Delete tests',
        'Switch languages',
      ], correctIndex: 0, explanation: 'Dry-run verification catches off-by-one and null bugs.' },
    ],
  },
  // Week 14 — Unit tests, Integration tests, Mock vs stub, E2E, CI/CD, Testing mock
  {
    id: 'CS14-1',
    title: 'Unit tests',
    prereq: 'CS13-6',
    summary: 'Unit tests verify pure functions and domain rules in milliseconds using Arrange-Act-Assert. Focus on boundary conditions (empty inputs, leap years, zero denominators, negative numbers, cycle edges) rather than testing trivial language getters.',
    codeLang: 'ts',
    code: `it('rejects Excel fake leap day 1900-02-29 (serial 60)', () => {
  expect(excelSerialToIsoDate(60)).toBeNull();
});`,
    tradeoff: 'Fast deterministic unit tests give instant feedback; avoid brittle mocks tightly coupled to private implementation details.',
    pitfall: 'Relaxing assertions or writing tests that mirror mocked return values without exercising real code.',
    qa: ['What makes a great unit test?', 'Fast, deterministic (no wall-clock/network dependency), tests observable behavior and edge cases cleanly, and fails for one clear reason.'],
    mcqs: [
      { prompt: 'What is the standard 3-step structure of a clean unit test?', options: ['Arrange, Act, Assert', 'Connect, Sleep, Retry', 'Parse, Eval, Drop', 'Build, Deploy, Pray'], correctIndex: 0, explanation: 'Arrange inputs, Act on unit, Assert expected outputs.' },
      { prompt: 'Which inputs give the highest bug-finding ROI in unit tests?', options: [
        'Boundaries & edge cases (0, empty, null, leap day, duplicates, cycles)',
        'Only 1 happy-path constant',
        'Getter tests',
        'CSS colors',
      ], correctIndex: 0, explanation: 'Bugs cluster at boundary conditions.' },
      { prompt: 'Why are real-time `new Date()` calls inside tests risky?', options: [
        'Tests can flake across midnight or different developer/CI timezones',
        'Date throws SyntaxError',
        'Vitest bans Date',
        'Slows CPU',
      ], correctIndex: 0, explanation: 'Inject fixed dates or use `vi.useFakeTimers()`.' },
      { prompt: 'What happens if you mock every collaborator inside a trivial test?', options: [
        'Test merely verifies your mock setup rather than real behavior',
        'Better coverage',
        'Faster DB',
        'Zero bugs',
      ], correctIndex: 0, explanation: 'Test real pure logic and real in-memory/fake DBs whenever practical.' },
      { prompt: 'Why avoid `expect(true).toBe(true)` or skipping failing assertions?', options: [
        'Creates false confidence while real regressions slip into production',
        'Vitest optimizes it away',
        'Improves CI speed',
        'Required by ESLint',
      ], correctIndex: 0, explanation: 'Every test must assert meaningful outcomes.' },
    ],
  },
  {
    id: 'CS14-2',
    title: 'Integration tests',
    prereq: 'CS14-1',
    summary: 'Integration tests verify real boundaries working together—API controller + validation + PostgreSQL/Dexie persistence + migrations—catching SQL syntax bugs, constraint errors, transaction leaks, and serialization mismatches that unit tests miss.',
    codeLang: 'ts',
    code: '// Integration test: import workbook -> persist to Dexie -> mutate progress -> export & restore',
    tradeoff: 'Slightly slower than unit tests; isolate per test with fresh DB schema/transactions so tests can run reliably in any order.',
    pitfall: 'Mocking out the SQL database in a "database integration test" (which fails to test real SQL queries, foreign keys, or constraints!).',
    qa: ['What bugs do integration tests catch that unit tests miss?', 'SQL syntax errors, missing migrations, unique/FK constraint violations, transaction rollback behavior, and JSON/DTO serialization mismatches.'],
    mcqs: [
      { prompt: 'Why run backend integration tests against a real PostgreSQL (or PGlite/Testcontainers) rather than mocking the DB driver?', options: [
        'Mocks do not validate SQL syntax, indexes, constraints, or transaction isolation',
        'Mocks are slower than Postgres',
        'Postgres lacks SQL',
        'Unit tests fail without Docker',
      ], correctIndex: 0, explanation: 'Real DB checks catch real query/constraint issues.' },
      { prompt: 'How do you keep integration tests independent?', options: [
        'Reset/truncate tables or use isolated per-test DB/transaction between tests',
        'Rely on test 1 creating data for test 2',
        'Run only once a year',
        'Share prod DB',
      ], correctIndex: 0, explanation: 'Order-dependent tests flake under parallel execution.' },
      { prompt: 'What is contract testing between frontend and backend?', options: [
        'Verifying producer and consumer agree on exact request/response schemas',
        'Legal NDA signing',
        'CSS snapshot',
        'CPU profiling',
      ], correctIndex: 0, explanation: 'Catches breaking field renames before deploy.' },
      { prompt: 'Should integration tests ever hit live production databases?', options: ['Never', 'Yes on Fridays', 'Only for DELETEs', 'Only for reads'], correctIndex: 0, explanation: 'Always use isolated test environments.' },
      { prompt: 'What does Ascend\'s importer integration test verify?', options: [
        'End-to-end XLSX buffer -> validation -> atomic Dexie storage -> reimport preservation -> JSON backup restore',
        'Only CSS colors',
        'Only font sizes',
        'Only HTML title',
      ], correctIndex: 0, explanation: 'Exercises the real persistence pipeline.' },
    ],
  },
  {
    id: 'CS14-3',
    title: 'Mock vs stub',
    prereq: 'CS14-2',
    summary: 'Test Doubles (Meszaros taxonomy): **Stub** returns canned answers to drive a test; **Fake** is a working lightweight implementation (e.g. `fake-indexeddb`, in-memory repo); **Spy** records calls for later inspection; **Mock** pre-programs and verifies call expectations.',
    codeLang: 'ts',
    code: `// Fake: fast in-memory repo; Stub: () => fixedResponse; Spy: vi.fn()`,
    tradeoff: 'Prefer **Fakes** and **Stubs** over over-specified Mocks—mocks that assert exact internal helper call counts break during harmless refactoring.',
    pitfall: 'Asserting `expect(internalHelper).toHaveBeenCalledTimes(2)` on private refactoring details instead of verifying the observable return value/state.',
    qa: ['Difference between a Stub, a Fake, and a Mock?', 'Stub returns fixed canned responses; Fake is a real working simplified implementation (like in-memory DB); Mock verifies interaction expectations (called with X).'],
    mcqs: [
      { prompt: 'Which test double is a real working simplified implementation like `fake-indexeddb` or an in-memory map repo?', options: ['Fake', 'Stub', 'Dummy', 'Alert'], correctIndex: 0, explanation: 'Fakes behave realistically without external infrastructure.' },
      { prompt: 'Which test double returns canned values without asserting how many times it was called?', options: ['Stub', 'Mock', 'Compiler', 'Linter'], correctIndex: 0, explanation: 'Stubs supply indirect inputs.' },
      { prompt: 'Why prefer testing observable state/output over brittle call-order mocks?', options: [
        'Refactoring internal implementation stays green as long as behavior holds',
        'Mocks are illegal in Vitest',
        'Stubs run in CSS',
        'No reason',
      ], correctIndex: 0, explanation: 'Decouples tests from internal implementation details.' },
      { prompt: 'When IS verifying an outgoing call (Spy/Mock) appropriate?', options: [
        'At external side-effect boundaries (e.g. verifying email/webhook dispatch was triggered once)',
        'On private math helpers',
        'On Array.map',
        'On getters',
      ], correctIndex: 0, explanation: 'Side-effect boundaries represent observable behavior.' },
      { prompt: 'What is a Dummy object?', options: [
        'A placeholder value passed only to satisfy a parameter list, never actually used',
        'A full database',
        'A network proxy',
        'A UI dialog',
      ], correctIndex: 0, explanation: 'Fills unused required arguments.' },
    ],
  },
  {
    id: 'CS14-4',
    title: 'E2E tests',
    prereq: 'CS14-3',
    summary: 'End-to-End tests (Playwright) drive a real headless Chromium/Firefox/WebKit browser through critical user journeys (subpath routing, keyboard navigation, offline PWA shell, form submission), waiting cleanly on **accessible roles/locators** (`getByRole`, `getByLabel`) instead of brittle CSS paths or `waitForTimeout(2000)`.',
    codeLang: 'ts',
    code: `await page.getByRole('link', { name: 'Roadmap' }).click();
await expect(page.getByRole('heading', { name: 'Roadmap' })).toBeVisible();`,
    tradeoff: 'Keep E2E suites focused on key critical paths (Testing Trophy: broad unit/integration, focused E2E) so CI stays fast and flake-free.',
    pitfall: 'Using `page.waitForTimeout(3000)` sleeps or fragile `.btn-primary:nth-child(3)` selectors.',
    qa: ['Why prefer Playwright `getByRole` / `getByLabel` over CSS class selectors?', 'Accessible locators auto-verify semantic accessibility (names/roles) AND remain resilient when Tailwind/CSS classes change.'],
    mcqs: [
      { prompt: 'Which Playwright locator strategy simultaneously validates accessibility semantics?', options: [
        'page.getByRole / page.getByLabel',
        'div > div:nth-child(4)',
        'XPath //*[@id="x"]/span[2]',
        'Pixel coordinates click(120, 400)',
      ], correctIndex: 0, explanation: 'Role/label locators test how assistive tech sees the UI.' },
      { prompt: 'Why avoid fixed `waitForTimeout(2000)` in Playwright tests?', options: [
        'Either wastes time when fast or flakes on slower CI machines; use web-first auto-retrying `expect(...).toBeVisible()`',
        'Playwright lacks timers',
        'Breaks HTTPS',
        'Clears IndexedDB',
      ], correctIndex: 0, explanation: 'Web-first assertions poll deterministically until condition or timeout.' },
      { prompt: 'In the Testing Trophy model, which layer usually gives the best confidence-to-cost balance?', options: ['Integration + focused E2E + pure unit tests', '100% manual clicking only', 'Zero tests', 'Only E2E for every math edge case'], correctIndex: 0, explanation: 'Balance speed and realism.' },
      { prompt: 'How do you test offline behavior in Playwright?', options: [
        'Load app once to activate Service Worker, then call `context.setOffline(true)` and verify navigation/data persist',
        'Unplug router',
        'Disable JS',
        'Delete dist/',
      ], correctIndex: 0, explanation: 'Simulates offline browser state deterministically.' },
      { prompt: 'Why run Playwright against the built static preview (`vite preview`) before deploying to GitHub Pages?', options: [
        'Verifies subpath asset URLs, dynamic chunks, and Service Worker caching work identically to production',
        'Preview runs faster than tests',
        'Unit tests do not run Vite',
        'Required by React',
      ], correctIndex: 0, explanation: 'Catches base-path 404s that dev server hides.' },
    ],
  },
  {
    id: 'CS14-5',
    title: 'CI/CD workflows',
    prereq: 'CS14-4',
    summary: 'CI/CD pipelines automate quality gates on every PR/push: `npm ci` (reproducible lockfile install) -> `typecheck` -> `lint` -> `test` -> `build` -> artifact/deployment. Pin GitHub Actions permissions to least privilege (`contents: read`) and use `concurrency` groups so stale deploys cancel cleanly.',
    codeLang: 'yaml',
    code: `permissions:
  contents: read
  pages: write
  id-token: write`,
    tradeoff: 'Use `npm ci` instead of `npm install` in CI so builds fail immediately if `package-lock.json` is out of sync rather than silently mutating dependencies.',
    pitfall: 'Granting `permissions: write-all` or printing secrets in CI workflow logs.',
    qa: ['Why run `npm ci` instead of `npm install` in CI?', '`npm ci` installs exact versions from `package-lock.json` cleanly (wiping node_modules first) and errors out if package.json and lockfile diverge.'],
    mcqs: [
      { prompt: 'Why use `npm ci` in GitHub Actions?', options: [
        'Reproducible clean install strictly matching package-lock.json',
        'Skips devDependencies',
        'Updates all packages to latest major',
        'Publishes to npm',
      ], correctIndex: 0, explanation: 'Ensures deterministic CI builds.' },
      { prompt: 'What does `concurrency: { group: pages, cancel-in-progress: true }` prevent?', options: [
        'Overlapping rapid pushes racing to deploy older commits over newer ones',
        'Unit tests running',
        'TypeScript checking',
        'Git commits',
      ], correctIndex: 0, explanation: 'Cancels superseded runs cleanly.' },
      { prompt: 'Why set explicit minimal `permissions:` in `.github/workflows/*.yml`?', options: [
        'Limits GITHUB_TOKEN blast radius under least privilege',
        'Speeds up npm',
        'Enables CSS Grid',
        'Required by Vite',
      ], correctIndex: 0, explanation: 'Security best practice for Actions.' },
      { prompt: 'Which check catches static subpath 404s before publishing Pages?', options: [
        'Building with `VITE_BASE_PATH=/ascend/` and previewing/testing built `dist/`',
        'Running `tsc` alone',
        'Checking README spelling',
        'Counting git commits',
      ], correctIndex: 0, explanation: 'Subpath build tests real relative/base paths.' },
      { prompt: 'Should secrets ever be echoed in GitHub Actions `run:` logs?', options: ['Never—keep secrets masked and out of client bundles', 'Yes for debugging', 'Only in public repos', 'Always'], correctIndex: 0, explanation: 'Public repo logs are readable by anyone.' },
    ],
  },
  {
    id: 'CS14-6',
    title: 'Testing mock',
    prereq: 'CS14-5',
    summary: 'Testing & QA interview synthesis: justify your test strategy for EOP/Ascend—testing DAG cycles, timezone-free dates, SQL constraints, RBAC isolation, and zero-flake Playwright journeys.',
    codeLang: 'text',
    code: 'QA Gate: Unit (fast invariants) + Integration (real DB/Dexie) + Playwright (critical user & keyboard journeys)',
    tradeoff: 'Automated tests prove confidence in invariants; never disable failing assertions or fake passing mocks to turn CI green.',
    pitfall: 'Reporting tests as passing after running only a subset or with skipped assertions.',
    qa: ['How would you test an importer or billing service thoroughly?', 'Test valid canonical fixtures, boundary/malformed inputs, idempotent retries, partial rollback on failure, and end-to-end persistence reload.'],
    mcqs: [
      { prompt: 'What should you do when a unit/integration test fails during development?', options: [
        'Diagnose and fix the real bug or outdated expectation rather than relaxing the assertion',
        'Delete the test',
        'Skip with it.skip',
        'Hardcode return true',
      ], correctIndex: 0, explanation: 'Fix root cause honestly.' },
      { prompt: 'Why test keyboard-only navigation (Tab, Enter, Esc) in web apps?', options: [
        'Ensures accessibility compliance (WCAG) and catches focus traps/missing focus indicators',
        'Keyboard users are 0%',
        'Makes CSS smaller',
        'Replaces unit tests',
      ], correctIndex: 0, explanation: 'Essential for WCAG usability.' },
      { prompt: 'What does testing idempotent reimport verify in Ascend?', options: [
        'Reimporting the same workbook preserves user taskProgress without creating duplicates',
        'Deletes all user notes',
        'Resets timer',
        'Changes theme',
      ], correctIndex: 0, explanation: 'Protects user state across syllabus updates.' },
      { prompt: 'Why run `tsc -b --noEmit` in addition to `vite build`?', options: [
        'Vite esbuild/rolldown strips types without running full strict TypeScript typechecking',
        'Vite runs tsc slowly',
        'Identical',
        'Only checks CSS',
      ], correctIndex: 0, explanation: 'Always gate builds with strict `tsc`.' },
      { prompt: 'What verifies that offline PWA mode works?', options: [
        'Load once so SW caches app shell, go offline, reload, and verify IndexedDB data remains usable',
        'Check favicon only',
        'Run eslint',
        'Check package.json',
      ], correctIndex: 0, explanation: 'Confirms offline shell + local data persistence.' },
    ],
  },
];

export const CS_LESSONS_BATCH_2: LessonDocument[] = BATCH_2_SPECS.map((c) =>
  buildCsLesson({
    id: c.id,
    title: c.title,
    prereqs: [c.prereq],
    objectives: [`Explain core mechanics, pitfalls, and real-world trade-offs of ${c.title}`],
    markdown: c.summary,
    codeTitle: `${c.title} — Practical Reference`,
    language: c.codeLang,
    code: c.code,
    codeExplanation: `Focused engineering illustration for ${c.title}.`,
    tradeoffs: c.tradeoff,
    mermaid: `flowchart LR
  A["${c.title}"] --> B["Core Invariant"] --> C["Production Safeguard"]`,
    diagramDesc: `Overview of ${c.title} connecting core invariant to production safeguard.`,
    pitfalls: [c.pitfall],
    qaQuestion: c.qa[0],
    qaAnswer: c.qa[1],
    mcqs: c.mcqs,
    exercise: `Apply ${c.title} checks to your EOP / Ascend codebase and note 2 concrete improvements.`,
  }),
);
