import type { RoleAdvancedSpec } from '@/content/roadmaps/roleAdvancedLessonsA';

export const SPECS_B: RoleAdvancedSpec[] = [
  // ================= DATA & PRODUCT ANALYST (12) =================
  {
    id: 'ADV-ANALYST-01',
    roleId: 'data_analyst',
    title: 'SQL Cohort Retention Matrices & Survival Curves',
    summary: 'Cohort retention tracks how a group sharing a signup/first-purchase week retains over subsequent weeks (`period_number = 0, 1, 2...`). Always keep denominators fixed at original cohort size (`cohort_size`), never just active users in week N!',
    lang: 'sql',
    code: `WITH cohorts AS (
  SELECT user_id, DATE_TRUNC('month', MIN(signup_at)) AS cohort_month FROM users GROUP BY 1
),
activity AS (
  SELECT DISTINCT c.user_id, c.cohort_month,
    (EXTRACT(YEAR FROM AGE(DATE_TRUNC('month', e.event_at), c.cohort_month)) * 12
     + EXTRACT(MONTH FROM AGE(DATE_TRUNC('month', e.event_at), c.cohort_month)))::int AS month_num
  FROM cohorts c JOIN events e ON e.user_id = c.user_id
)
SELECT cohort_month, month_num, COUNT(DISTINCT user_id) AS active_users FROM activity GROUP BY 1, 2;`,
    tradeoff: 'Cohort tables isolate product onboarding improvements cleanly from marketing acquisition spikes.',
    pitfall: 'Dividing active users by total current users hides rapid churn masked by heavy ad spend.',
    diagram: 'flowchart LR\n  Sign["Cohort Month"] --> Act["Monthly Activity Distinct"] --> Diff["Month Offset 0..N"] --> Matrix["Retention % Matrix"]',
    qa: ['Why can blended overall retention rise even while product quality worsens?', 'If a shift in acquisition channel brings temporarily sticky whales or fewer new trials, blended metrics hide underlying cohort decay (mix-shift / Simpson\'s paradox).'],
    mcqs: [{
      prompt: 'Denominator of Week-4 retention for the January cohort:',
      options: ['Total users who signed up in the January cohort (Week 0 size)', 'Active users in Week 3', 'Total platform revenue', 'Random sample'],
      correctIndex: 0,
      explanation: 'Cohort retention always divides by original cohort size.',
    }],
  },
  {
    id: 'ADV-ANALYST-02',
    roleId: 'data_analyst',
    title: 'Sessionization & Gap-and-Islands Streaks in PostgreSQL',
    summary: 'Detect user sessions (30-min inactivity splits) and consecutive activity streaks cleanly without procedural loops using `LAG()` gap flags + running `SUM()`, or subtracting `ROW_NUMBER()` days from calendar dates (`date - row_num`).',
    lang: 'sql',
    code: `WITH ranked AS (
  SELECT user_id, active_date,
    active_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY active_date))::int AS island_key
  FROM daily_logins
)
SELECT user_id, MIN(active_date) AS streak_start, MAX(active_date) AS streak_end, COUNT(*) AS streak_days
FROM ranked GROUP BY user_id, island_key;`,
    tradeoff: 'The `date - ROW_NUMBER()` island trick identifies arbitrary streak runs in a single O(N log N) window pass.',
    pitfall: 'Forgetting to deduplicate multiple same-day logins before running `ROW_NUMBER()` breaks date-minus-rank offsets!',
    diagram: 'flowchart LR\n  Dedup["Distinct (user, date)"] --> Rank["ROW_NUMBER() OVER (user)"] --> Sub["island = date - rn"] --> Group["Group By island"]',
    qa: ['Why must you deduplicate `(user_id, active_date)` before using the `date - row_number` streak trick?', 'Duplicate rows on the same date advance `ROW_NUMBER()` while `date` stays constant, splitting one continuous streak into broken islands.'],
    mcqs: [{
      prompt: 'Why use `LAG(event_at)` + `SUM(is_new_session) OVER (...)` for sessionization?',
      options: ['Assigns deterministic incremental session IDs whenever inactivity gap > 30 min', 'Deletes old events', 'Compresses images', 'Creates foreign keys'],
      correctIndex: 0,
      explanation: 'Running sum of boolean session-boundary flags creates exact session IDs.',
    }],
  },
  {
    id: 'ADV-ANALYST-03',
    roleId: 'data_analyst',
    title: 'A/B Testing: Sample Size Power, MDE & Stopping Traps',
    summary: 'Never peek at p-values daily and stop early the moment `p < 0.05` ("peeking" inflates false-positive rate from 5% to 25%+!). Calculate sample size upfront using baseline conversion, Minimum Detectable Effect (MDE), `alpha = 0.05`, and `power = 0.80`, and run full weekly cycles to neutralize day-of-week effects.',
    lang: 'python',
    code: `# Rule-of-thumb two-proportion sample size per variant (alpha=0.05, power=0.80):
# n ~= 16 * p * (1 - p) / (mde ** 2)
def required_n_per_arm(baseline_rate: float, abs_mde: float) -> int:
    return int(round(16 * baseline_rate * (1 - baseline_rate) / (abs_mde ** 2)))`,
    tradeoff: 'Higher traffic MDE sensitivity demands exponentially larger samples (`1 / mde^2`); prioritize high-leverage surfaces.',
    pitfall: 'Checking Sample Ratio Mismatch (SRM) last—always run a chi-square SRM check (50/50 split check) BEFORE trusting any lift!',
    diagram: 'flowchart LR\n  MDE["Define MDE + Power (80%)"] --> Size["Compute N / Arm"] --> SRM{"Check SRM 50/50"} --> Eval["Run Welch t / Z-Test"]',
    qa: ['What is Sample Ratio Mismatch (SRM) and what does failing it mean?', 'When assigned 50/50 traffic splits deviate significantly (e.g., 48.5/51.5), indicating buggy randomization, logging drops, or bot skew—invalidate test results until fixed.'],
    mcqs: [{
      prompt: 'What happens if you check p-values daily and stop the A/B test as soon as p < 0.05?',
      options: ['False-positive Type I error rate inflates far above 5%', 'Statistical power doubles cleanly', 'Variance becomes zero', 'SRM disappears'],
      correctIndex: 0,
      explanation: 'Repeated peeking breaks fixed-horizon null hypothesis thresholds.',
    }],
  },
  {
    id: 'ADV-ANALYST-04',
    roleId: 'data_analyst',
    title: 'CUPED Variance Reduction & Clustered Metrics',
    summary: 'When experimentation traffic is noisy, CUPED uses pre-experiment covariate `X_pre` (`Y_cuped = Y - theta * (X_pre - mean(X_pre))`) to strip pre-existing user variance without biasing the mean, cutting required experiment duration by 30–50%. Watch cluster-correlation when measuring per-session metrics while randomizing by user!',
    lang: 'python',
    code: `# CUPED adjusted outcome removes pre-experiment user variance:
theta = np.cov(y_post, x_pre)[0, 1] / np.var(x_pre)
y_cuped = y_post - theta * (x_pre - np.mean(x_pre))`,
    tradeoff: 'Zero-bias variance reduction shortens test wait times on high-variance metrics like revenue per user.',
    pitfall: 'Applying simple user-level t-test formulas to unaggregated page-view rows ignores within-user correlation and creates fake statistical significance.',
    diagram: 'flowchart LR\n  Pre["Pre-Exp Baseline X"] --> Theta["Compute Cov(Y,X)/Var(X)"] --> Adj["Y_cuped (Lower Variance)"] --> Faster["Smaller Sample / Faster Result"]',
    qa: ['Why can\'t you run a naive Z-test across raw session/click rows when randomization happened at user_id?', 'Sessions from the same user are correlated, breaking independence assumptions and underestimating variance (use user-level aggregation or delta-method).'],
    mcqs: [{
      prompt: 'Main benefit of CUPED in product experimentation:',
      options: ['Reduces metric variance using pre-experiment data without biasing the estimate', 'Changes 50/50 split', 'Skips randomization', 'Replaces SQL joins'],
      correctIndex: 0,
      explanation: 'Adjusting for pre-experiment baseline accelerates test velocity cleanly.',
    }],
  },
  {
    id: 'ADV-ANALYST-05',
    roleId: 'data_analyst',
    title: 'Simpson\'s Paradox, Selection Bias & Funnel Denominator Pitfalls',
    summary: 'Aggregate averages can completely reverse segment trends when segment sizes shift sharply! Always slice conversion metrics by platform (`Android` vs `iOS` vs `Web`), tenure (`New` vs `Returning`), and geography before claiming improvement.',
    lang: 'sql',
    code: `-- Always report segment volume + rate side by side:
SELECT platform,
  COUNT(*) AS sessions,
  ROUND(100.0 * COUNT(*) FILTER (WHERE converted) / NULLIF(COUNT(*), 0), 2) AS conv_pct
FROM funnel_sessions GROUP BY platform;`,
    tradeoff: 'Reporting weighted contributions alongside segment rates prevents executive misreads from mix shifts.',
    pitfall: 'Evaluating opt-in feature users against non-opt-in users mistakes self-selection motivation for causal lift.',
    diagram: 'flowchart LR\n  Agg["Blended Metric (+2%)"] -->|Slice by Platform| Seg["iOS (-1%), Android (-1%), Mix Shift (+iOS)"]',
    qa: ['How do you separate a real conversion drop from a traffic mix-shift?', 'Compute a **mix-adjusted (Oaxaca-Blinder)** counterfactual: apply old segment rates to current segment volume shares.'],
    mcqs: [{
      prompt: 'Simpson\'s Paradox occurs when:',
      options: ['A trend in aggregated data reverses when broken into underlying segments', 'SQL lacks an ORDER BY', 'Zero rows exist', 'CSV uses commas'],
      correctIndex: 0,
      explanation: 'Lurking weighting variables flip aggregate rates.',
    }],
  },
  {
    id: 'ADV-ANALYST-06',
    roleId: 'data_analyst',
    title: 'Root-Cause Metric Trees & Diagnosing Sudden KPI Drops',
    summary: 'In product case rounds ("Cart conversion dropped 15% yesterday, investigate"), decompose the top metric mathematically (`Revenue = Traffic * CheckoutStart% * PaymentSuccess% * AOV`) and isolate internal breaks (deploy bugs, payment gateway 5xx, tracking loss) vs external shifts (competitor promo, holiday).',
    lang: 'markdown',
    code: `Revenue = Users
  × Session_per_User
  × AddToCart_Rate (Slice: Web/iOS/Android)
  × Payment_Success_Rate (Slice: UPI/Card/Gateway)
  × Average_Order_Value`,
    tradeoff: 'Multiplicative metric trees pinpoint the exact broken step in 3 minutes instead of guessing random causes.',
    pitfall: 'Jumping straight to external reasons before checking telemetry/logging pipeline drops or recent app releases.',
    diagram: 'flowchart TD\n  Rev["Revenue Drop"] --> Log{"Logging Broken?"}\n  Log -->|No| Tech{"iOS/Android/UPI Failure?"} --> Funnel["Step Conversion Drop"]',
    qa: ['First check whenever an analyst sees a sudden 30% metric drop at midnight:', 'Verify data pipeline completeness & client event instrumentation (did ETL fail or tracking break?) before diagnosing user behavior.'],
    mcqs: [{
      prompt: 'First diagnostic step for an abrupt single-day 40% metric crash:',
      options: ['Verify ETL/telemetry pipeline integrity and recent releases before assuming user shift', 'Redesign brand logo', 'Delete historical partitions', 'Run k-means clustering'],
      correctIndex: 0,
      explanation: 'Broken telemetry and deploy bugs account for huge sudden drops cleanly.',
    }],
  },
  {
    id: 'ADV-ANALYST-07',
    roleId: 'data_analyst',
    title: 'Dimensional Modeling: Star Schema & Slowly Changing Dimensions (SCD Type 2)',
    summary: 'Analytical warehouses separate granular numeric **Fact tables** (`fact_orders`) from descriptive **Dimension tables** (`dim_customers`). Use **SCD Type 2** (`valid_from`, `valid_to`, `is_current`) when historical attributes like customer subscription tier must join accurately as of the transaction date.',
    lang: 'sql',
    code: `-- Join fact order against exact historical customer tier at purchase time:
SELECT o.order_id, o.amount, c.plan_tier
FROM fact_orders o
JOIN dim_customers_scd2 c
  ON o.customer_id = c.customer_id
 AND o.ordered_at >= c.valid_from AND o.ordered_at < COALESCE(c.valid_to, '9999-12-31');`,
    tradeoff: 'SCD Type 2 preserves accurate historical reporting at modest extra storage and range-join complexity.',
    pitfall: 'Overwriting `dim_customers.plan_tier` in-place (Type 1) retroactively corrupts last year\'s tier revenue slices.',
    diagram: 'flowchart LR\n  Fact["fact_orders (ordered_at)"] -->|Range Join| SCD2["dim_customers (valid_from..valid_to)"]',
    qa: ['Difference between SCD Type 1 and SCD Type 2?', 'Type 1 overwrites attributes in-place losing history; Type 2 inserts a new versioned row with validity date bounds.'],
    mcqs: [{
      prompt: 'When is SCD Type 2 essential in analytics warehouses?',
      options: ['When historical queries must reflect what tier/territory applied at transaction time', 'For temporary scratch tables', 'To save 1 column', 'When disabling keys'],
      correctIndex: 0,
      explanation: 'Type 2 prevents retroactive distortion of historical segments.',
    }],
  },
  {
    id: 'ADV-ANALYST-08',
    roleId: 'data_analyst',
    title: 'High-Speed Local Analytics: DuckDB, Parquet & Vectorized Pandas',
    summary: 'Replace sluggish Python `df.iterrows()` loops with vectorized NumPy/Pandas ops or query multi-gigabyte Parquet files directly in SQL via **DuckDB** (`SELECT ... FROM "events_*.parquet"`). Columnar compression + predicate pushdown accelerates analytical exploration 20–100x locally.',
    lang: 'python',
    code: `import duckdb
# Query compressed Parquet directly in-process with zero ETL server:
res = duckdb.sql("""
  SELECT country, COUNT(*) AS orders, SUM(amount) AS gmv
  FROM 'orders_2026_*.parquet' WHERE status = 'paid' GROUP BY 1
""").df()`,
    tradeoff: 'DuckDB + Parquet gives warehouse-grade columnar SQL locally on your laptop without cloud bills.',
    pitfall: 'Using `.apply(lambda row: ...)` row-by-row over 2M rows instead of vectorized boolean masks and `.groupby()`.',
    diagram: 'flowchart LR\n  Parquet["Columnar Parquet"] -->|Projection & Pushdown| Duck["DuckDB Vector Engine"] --> DF["Clean Summary DF"]',
    qa: ['Why is Parquet dramatically faster than CSV for analytical queries?', 'Columnar storage reads only requested columns + skips non-matching row-groups using min/max statistics, with dictionary/ZSTD compression.'],
    mcqs: [{
      prompt: 'Fastest way to transform columns across 5 million Pandas rows:',
      options: ['Vectorized NumPy/Pandas operations or DuckDB SQL', 'df.iterrows() for-loop', 'Recursive Python generator', 'Converting each row to JSON string'],
      correctIndex: 0,
      explanation: 'Vectorization executes tight C/SIMD loops without Python interpreter overhead.',
    }],
  },
  {
    id: 'ADV-ANALYST-09',
    roleId: 'data_analyst',
    title: 'Data Quality Contracts: Null Checks, Uniqueness & Freshness SLAs',
    summary: 'Garbage-in corrupts executive decisions. Enforce automated warehouse assertions (`not_null`, `unique`, `accepted_values`, foreign-key completeness, and max-timestamp freshness SLA) before BI dashboards refresh.',
    lang: 'sql',
    code: `-- Automated data contract check: fail pipeline if any condition returns > 0 rows
SELECT 'null_order_id' AS check_name, COUNT(*) AS violations FROM fact_orders WHERE order_id IS NULL
UNION ALL
SELECT 'negative_amount', COUNT(*) FROM fact_orders WHERE amount_cents < 0;`,
    tradeoff: 'Explicit pre-publish quality gates stop bad ETL runs before stakeholders quote wrong KPIs.',
    pitfall: 'Silently dropping corrupt rows without logging volume alerts masks upstream tracking outages.',
    diagram: 'flowchart LR\n  Raw["Ingest"] --> Transform["SQL / dbt Model"] --> Gate{"Contract Tests Pass?"}\n  Gate -->|Yes| BI["Publish Dashboards"]\n  Gate -->|No| Halt["Quarantine + Alert"]',
    qa: ['Why check row-count freshness alongside schema uniqueness?', 'A pipeline can succeed with 0 schema errors yet publish stale yesterday data or half-empty partitions.'],
    mcqs: [{
      prompt: 'What happens if dashboards update despite failed upstream source freshness?',
      options: ['Stakeholders make decisions off incomplete/misleading partial-day dips', 'Charts load faster', 'Storage shrinks', 'Indexes rebuild cleanly'],
      correctIndex: 0,
      explanation: 'Freshness SLAs alert teams when upstream ingestion lags.',
    }],
  },
  {
    id: 'ADV-ANALYST-10',
    roleId: 'data_analyst',
    title: 'SQL Fan-Out Joins & Attribution Modeling Pitfalls',
    summary: 'Joining `orders` (`1` row) directly to `order_items` (`3` rows) and `payments` (`2` rows) multiplies `orders.total_amount` by `6x`! Always check join grain (`1:N` vs `N:1`) and pre-aggregate child tables in CTEs before joining across distinct branches.',
    lang: 'sql',
    code: `WITH order_refunds AS (
  SELECT order_id, SUM(refund_cents) AS total_refund FROM refunds GROUP BY 1
),
order_items_agg AS (
  SELECT order_id, SUM(qty) AS item_count FROM order_items GROUP BY 1
)
SELECT o.id, o.total_cents, COALESCE(r.total_refund, 0), COALESCE(i.item_count, 0)
FROM orders o
LEFT JOIN order_refunds r ON o.id = r.order_id
LEFT JOIN order_items_agg i ON o.id = i.order_id;`,
    tradeoff: 'Pre-aggregating to the target join grain guarantees zero accidental sum multiplication.',
    pitfall: 'Calling `SUM(DISTINCT o.total_cents)` hides fan-outs imperfectly and fails whenever two genuine orders share the exact same dollar total!',
    diagram: 'flowchart LR\n  Items["order_items (Group->order_id)"] --> O["orders (1:1 Safe Join)"]\n  Refs["refunds (Group->order_id)"] --> O',
    qa: ['Why is `SUM(DISTINCT o.amount)` dangerous as a fix for fan-out joins?', 'If two separate items/rows belong to orders sharing identical `amount`, `DISTINCT` collapses distinct amounts and undercounts revenue!'],
    mcqs: [{
      prompt: 'Safe way to combine totals from two separate 1:N child tables (items & refunds) onto orders:',
      options: ['Pre-aggregate each child table to order_id grain in CTEs before joining', 'Use SUM(DISTINCT amount)', 'Cross join all three', 'Use SELECT *'],
      correctIndex: 0,
      explanation: 'Matching cardinality at the parent grain prevents row multiplication.',
    }],
  },
  {
    id: 'ADV-ANALYST-11',
    roleId: 'data_analyst',
    title: 'North-Star Metrics, Guardrails & Counter-Metrics',
    summary: 'Optimizing a single metric blindly breaks user trust (e.g., maximizing click-through via clickbait kills 7-day retention). Pair every **North-Star / Driver Metric** with explicit **Guardrail Metrics** (latency, unsubscribe/refund rate, spam reports) so experiments prove net-healthy growth.',
    lang: 'markdown',
    code: `- Primary Metric: Qualified Weekly Active Teams (completed >= 3 workflows)
- Counter / Guardrail Metrics:
  1. Notification Opt-Out Rate (must NOT rise > +0.3%)
  2. API p95 Latency (must stay < 180ms)
  3. Support Ticket Volume per 1k Users`,
    tradeoff: 'Guardrails catch short-term hacks early before they erode long-term retention.',
    pitfall: 'Picking vanity cumulative metrics ("Total Signups Ever") that only go up and hide shrinking active usage.',
    diagram: 'flowchart LR\n  NS["Primary Driver Metric"] --> Ship{"Lift > MDE AND Guardrails Green?"}\n  Ship -->|Yes| Launch["Roll Out"]\n  Ship -->|No| Iterate["Refine"]',
    qa: ['Why are cumulative lifetime counts bad product North-Star metrics?', 'They never go down even if new signups and retention collapse completely; prefer rate/active-cohort metrics cleanly.'],
    mcqs: [{
      prompt: 'Why pair conversion lift with guardrail metrics like refund rate or latency?',
      options: ['Prevents short-term dark patterns or performance degradation from passing as wins', 'Makes charts colorful', 'Eliminates SQL indexes', 'Halves database cost'],
      correctIndex: 0,
      explanation: 'Guardrails protect long-term product quality and reliability.',
    }],
  },
  {
    id: 'ADV-ANALYST-12',
    roleId: 'data_analyst',
    title: 'Executive Analytics Storytelling & Decision Memos',
    summary: 'Stakeholders don\'t buy raw tables—they buy clear decisions. Lead with the **1-sentence takeaway & financial/user impact**, show one crystal-clear annotated chart, state confidence/caveats honestly (never hiding sample limitations), and recommend the exact next action.',
    lang: 'markdown',
    code: `## Takeaway: Fixing UPI timeout retries recovers ~₹18L/mo GMV
- Evidence: Checkout drop-off is isolated to Android UPI (19% failure vs 3% Web Card).
- Caveat: Measured across n=42,100 checkouts Dec 1–14; excludes corporate invoiced accounts.
- Next Action: Deploy idempotent gateway retry + fallback QR prompt (ETA: 1 sprint).`,
    tradeoff: 'Leading with recommendation + crisp scope caveats builds executive trust infinitely faster than dumping 15 unannotated charts.',
    pitfall: 'Hiding uncertainty or claiming causation from observational correlations without mentioning confounders.',
    diagram: 'flowchart LR\n  Ask["Business Question"] --> SQL["Verified Analysis + Caveats"] --> Memo["1-Line Decision + Evidence Chart"]',
    qa: ['What separates a senior-minded analyst presentation from a junior notebook dump?', 'Leading with the clear decision & quantified impact, explicitly stating scope/data limitations, and tying every chart to one action.'],
    mcqs: [{
      prompt: 'Where should the core recommendation appear in an analytics executive memo?',
      options: ['Right at the top (BLUF: Bottom Line Up Front) backed by clear evidence', 'Buried on slide 28', 'Omitted completely', 'Inside raw SQL comments'],
      correctIndex: 0,
      explanation: 'Decision-makers scan the core finding and action immediately.',
    }],
  },

  // ================= CLOUD & DEVOPS / SRE (12) =================
  {
    id: 'ADV-CLOUD-01',
    roleId: 'cloud_devops',
    title: 'Linux Container Internals: Namespaces, cgroups v2 & Capabilities',
    summary: 'Containers aren\'t lightweight VMs—they are ordinary Linux processes isolated by **namespaces** (`pid`, `net`, `mnt`, `uts`, `ipc`, `user`) and resource-capped by **cgroups v2** (`memory.max`, `cpu.max`). Dropping Linux capabilities (`CAP_DROP=ALL`) and running non-root cuts container breakout blast radius drastically.',
    lang: 'dockerfile',
    code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci && npm run build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
COPY --from=builder /app/dist /app/dist
USER nonroot:nonroot
CMD ["/app/dist/server.js"]`,
    tradeoff: 'Distroless non-root images have no shell/apt-get inside prod—reducing CVEs and attacker post-exploitation tools.',
    pitfall: 'Mounting `/var/run/docker.sock` inside a container effectively grants root access over the entire host.',
    diagram: 'flowchart LR\n  Proc["App Process"] --> NS["Namespaces (PID/Net/Mnt)"] --> CG["cgroups v2 (CPU/RAM Caps)"] --> Kernel["Shared Linux Kernel"]',
    qa: ['What Linux mechanism enforces container memory limits and triggers OOMKill?', '**cgroups (Control Groups)** track RSS + page cache against `memory.max`, invoking the OOM killer when exceeded.'],
    mcqs: [{
      prompt: 'Which Linux kernel feature limits a container\'s maximum RAM and CPU quota?',
      options: ['cgroups (Control Groups)', 'systemd timers', 'DNS A records', 'TLS certificates'],
      correctIndex: 0,
      explanation: 'Namespaces isolate visibility; cgroups meter and cap resource usage.',
    }],
  },
  {
    id: 'ADV-CLOUD-02',
    roleId: 'cloud_devops',
    title: 'Linux Networking Troubleshooting: DNS -> TCP -> TLS -> Nginx',
    summary: 'Diagnose production timeouts systematically from bottom up: resolve DNS (`dig +short`), verify listening sockets (`ss -tulpn`), test TCP handshake & TLS chain (`openssl s_client -connect host:443 -servername host`), inspect HTTP headers (`curl -sv`), and capture packets when needed (`tcpdump`).',
    lang: 'bash',
    code: `# Systematic 4-step network isolation check:
dig +short api.example.com
ss -tulpn | grep :8080
curl -svI --connect-timeout 3 https://api.example.com/health`,
    tradeoff: 'Layer-by-layer isolation eliminates blind guessing between DNS failures, firewall drops, TLS SNI mismatches, and slow upstream apps.',
    pitfall: 'Leaving Docker/Nginx resolver DNS cached forever while upstream ALB/Service IP changes behind the scenes.',
    diagram: 'flowchart LR\n  DNS["1. DNS (dig)"] --> TCP["2. TCP/Socket (ss/nc)"] --> TLS["3. TLS SNI (openssl)"] --> HTTP["4. App HTTP (curl -sv)"]',
    qa: ['What causes `Connection refused` vs `Connection timed out`?', '`Connection refused` means an RST packet came back (host reachable, port not listening); `timed out` means packets are silently dropped by firewall/security-group or routing blackhole.'],
    mcqs: [{
      prompt: 'Difference between TCP Connection Refused and Connection Timed Out:',
      options: ['Refused = reachable host with closed port (RST); Timeout = packet dropped/firewall', 'Both mean invalid SSL', 'Refused = DNS typo', 'Timeout = port listening normally'],
      correctIndex: 0,
      explanation: 'AWS Security Group silent drops produce timeouts, not connection refused.',
    }],
  },
  {
    id: 'ADV-CLOUD-03',
    roleId: 'cloud_devops',
    title: 'Kubernetes Workload Reliability: Probes, Requests/Limits, PDB & HPA',
    summary: 'Never deploy K8s Pods without `readinessProbe` (controls Service traffic routing), `livenessProbe` (restarts deadlocked containers), `startupProbe` (protects slow JVM boots), **PodDisruptionBudget (PDB)** (`minAvailable` during node drains), and explicit CPU requests/memory limits.',
    lang: 'yaml',
    code: `resources:
  requests: { cpu: "250m", memory: "256Mi" }
  limits: { memory: "512Mi" } # Avoid strict CPU limits if micro-burst throttling hurts p99!
readinessProbe:
  httpGet: { path: /readyz, port: 8080 }`,
    tradeoff: 'Keeping CPU `limits` unset (or generous) while setting `requests` avoids CFS bandwidth throttling spikes while scheduling accurately.',
    pitfall: 'Putting downstream DB checks inside `livenessProbe`—if Postgres blips 5 seconds, Kubernetes restarts ALL healthy app pods simultaneously creating a cascading outage!',
    diagram: 'flowchart LR\n  Start["startupProbe"] --> Ready{"readinessProbe"} -->|Fail| PullTraffic["Remove from Service Endpoints"]\n  Ready -->|Pass| Live{"livenessProbe"} -->|Fail| Restart["Restart Container"]',
    qa: ['Why must `livenessProbe` NEVER depend on external databases or Redis?', 'A brief DB hiccup causes Kubernetes to kill and restart every healthy app pod across the cluster simultaneously, amplifying downtime.'],
    mcqs: [{
      prompt: 'Which Kubernetes probe removes a busy/warming pod from Service traffic WITHOUT restarting it?',
      options: ['readinessProbe', 'livenessProbe', 'cronJob', 'configMap'],
      correctIndex: 0,
      explanation: 'Readiness gates Service Endpoints; liveness kills/restarts the container.',
    }],
  },
  {
    id: 'ADV-CLOUD-04',
    roleId: 'cloud_devops',
    title: 'Terraform Production Architecture: Remote State, Locking & Modules',
    summary: 'Local `terraform.tfstate` files break teams immediately. Store state encrypted remotely (S3 + DynamoDB lock or GCS native lock), pin provider & module versions, separate stateful DB infra from stateless app stacks, and run `terraform plan` cleanly on PRs.',
    lang: 'hcl',
    code: `terraform {
  required_version = ">= 1.8"
  backend "s3" {
    bucket       = "org-tf-state-prod"
    key          = "ascend/network/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}`,
    tradeoff: 'Splitting small blast-radius state files (`network/`, `data/`, `compute/`) prevents an accidental change from threatening live databases.',
    pitfall: 'Putting everything into one monolithic `main.tf` slows every plan and puts stateful RDS instances inside routine app deploys.',
    diagram: 'flowchart LR\n  PR["PR Plan"] --> Lock["Acquire State Lock"] --> Apply["Apply Small Blast-Radius Stack"] --> Unlock["Commit Encrypted State"]',
    qa: ['Why never put your production PostgreSQL RDS resource in the same Terraform state as stateless app deploys?', 'State locking blocks deploys, plan latency spikes, and a bad refactor could accidentally trigger DB replacement/downtime.'],
    mcqs: [{
      prompt: 'Purpose of Terraform remote state locking:',
      options: ['Prevents concurrent engineers/CI from corrupting infrastructure state simultaneously', 'Encrypts HTML CSS', 'Runs unit tests', 'Replaces Docker'],
      correctIndex: 0,
      explanation: 'Exclusive state locks serialize conflicting applies cleanly.',
    }],
  },
  {
    id: 'ADV-CLOUD-05',
    roleId: 'cloud_devops',
    title: 'GitOps & Zero-Downtime Rollouts: Blue/Green vs Canary',
    summary: 'With **GitOps** (ArgoCD/Flux), Git commits declare exact cluster state and controllers reconcile drift automatically. Roll out risky releases via **Canary** (`5% -> 25% -> 100%` gated by error-rate/p99 checks) or **Blue/Green** instant traffic swap.',
    lang: 'yaml',
    code: `# ArgoCD / Rollout Canary progression concept:
steps:
  - setWeight: 10
  - pause: { duration: 5m } # Verify 5xx < 0.5% and p99 < 250ms before continuing
  - setWeight: 50`,
    tradeoff: 'Canary limits blast radius to 5–10% of traffic initially; Blue/Green doubles temporary compute cost while allowing instant DNS/LB cutback.',
    pitfall: 'Rolling back app binaries after a destructive non-backward-compatible DB migration breaks both old and new versions.',
    diagram: 'flowchart LR\n  Git["Git Manifest"] --> Argo["ArgoCD Sync"] --> Canary["10% Canary"] -->|SLO Pass| Full["100% Rollout"]\n  Canary -->|Error Spike| AutoRB["Auto Rollback"]',
    qa: ['What prerequisite makes Blue/Green and Canary rollbacks actually safe when schemas change?', 'Backward-compatible expand-contract database migrations so old and new app versions run cleanly side by side.'],
    mcqs: [{
      prompt: 'Key advantage of Canary deployments over big-bang all-at-once replacement:',
      options: ['Limits blast radius of bugs to a small fraction of traffic with fast automated rollback', 'Uses zero memory', 'Skips TLS', 'Removes CI pipelines'],
      correctIndex: 0,
      explanation: 'Gradual traffic shifting detects regressions before full impact.',
    }],
  },
  {
    id: 'ADV-CLOUD-06',
    roleId: 'cloud_devops',
    title: 'Observability: PromQL Golden Signals & Multi-Burn-Rate SLO Alerts',
    summary: 'Monitor Google SRE\'s **Four Golden Signals**: Latency (p95/p99), Traffic (RPS), Errors (`5xx`), and Saturation (CPU/Memory/DB Pool). Alert on **SLO error-budget burn rate** (e.g., 2% budget burned in 1 hour -> page now) instead of noisy single-CPU threshold spikes.',
    lang: 'promql',
    code: `# 5xx Error Ratio over 5m window:
sum(rate(http_requests_total{status=~"5.."}[5m]))
/
sum(rate(http_requests_total[5m]))`,
    tradeoff: 'Multi-window burn-rate alerts eliminate 3 AM false-positive pages while catching fast severe outages within minutes.',
    pitfall: 'Alerting on `CPU > 80%` pages engineers during healthy batch jobs when users experience zero latency degradation.',
    diagram: 'flowchart LR\n  Metrics["Golden Signals"] --> Burn{"Fast & Slow Burn Rate"} -->|Breach| Page["Urgent Page (Symptom-Based)"]\n  Burn -->|Low| Ticket["Ticket / Day Review"]',
    qa: ['Difference between cause-based alerting (`CPU > 85%`) and symptom-based SLO alerting?', 'Symptom-based alerts fire when user experience degrades (5xx error budget or p99 latency SLO burning), eliminating noisy false pages.'],
    mcqs: [{
      prompt: 'Which set represents the 4 SRE Golden Signals?',
      options: ['Latency, Traffic, Errors, Saturation', 'HTML, CSS, JS, SQL', 'Git, Docker, SSH, Cron', 'RAM, SSD, Fan, PSU'],
      correctIndex: 0,
      explanation: 'Latency, Traffic, Errors, Saturation measure true service health.',
    }],
  },
  {
    id: 'ADV-CLOUD-07',
    roleId: 'cloud_devops',
    title: 'IAM Least Privilege, VPC Subnets, NAT & Zero-Trust Boundaries',
    summary: 'Databases and internal workers belong in **private subnets** with zero public IPs; only ALBs/Ingress Gateways sit in public subnets. Grant cloud roles minimal scoped permissions (never `Action: "*"` on `Resource: "*"`) and enforce strict egress/ingress Security Groups.',
    lang: 'json',
    code: `{
  "Effect": "Allow",
  "Action": ["s3:GetObject", "s3:PutObject"],
  "Resource": "arn:aws:s3:::ascend-artifacts-prod/*"
}`,
    tradeoff: 'Private subnets + scoped IAM policies block lateral movement cleanly even if one frontend container gets compromised.',
    pitfall: 'Placing PostgreSQL on a public subnet with `0.0.0.0/0` port `5432` open invites instant credential brute-forcing.',
    diagram: 'flowchart LR\n  Net["Internet"] --> ALB["Public Subnet: ALB/WAF"] --> App["Private Subnet: App Pods"] --> DB["Private Subnet: Postgres"]',
    qa: ['How do containers in a private subnet download OS updates or call Stripe without exposing inbound public IPs?', 'Route outbound traffic through a NAT Gateway in the public subnet (or PrivateLink VPC endpoints for AWS services).'],
    mcqs: [{
      prompt: 'Where should production PostgreSQL and Redis instances reside in cloud VPCs?',
      options: ['Private subnets accepting traffic strictly from app security groups', 'Public subnet open to 0.0.0.0/0', 'Inside browser localStorage', 'In Git repositories'],
      correctIndex: 0,
      explanation: 'Zero public IP exposure limits database attack surface dramatically.',
    }],
  },
  {
    id: 'ADV-CLOUD-08',
    roleId: 'cloud_devops',
    title: 'Container Supply-Chain Security: Scanning, Non-Root & Read-Only FS',
    summary: 'Scan images cleanly in CI (`trivy`, `grype`) for critical CVEs, pin base image digests/versions (`postgres:16.4-alpine`, never `:latest`), set `readOnlyRootFilesystem: true` + `allowPrivilegeEscalation: false` in K8s `securityContext`, and generate SBOMs.',
    lang: 'yaml',
    code: `securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop: ["ALL"]`,
    tradeoff: 'Read-only root FS requires mounting `emptyDir` cleanly for legitimate `/tmp` scratch paths while blocking binary drops.',
    pitfall: 'Deploying `:latest` tags causes non-reproducible builds and surprise breaking upgrades during node autoscaling.',
    diagram: 'flowchart LR\n  Build["Pinned Image"] --> Scan["Trivy CVE + SBOM"] --> Sign["Cosign / Registry"] --> Run["K8s NonRoot + ReadOnlyFS"]',
    qa: ['Why ban `:latest` container tags in Kubernetes production deployments?', 'Nodes pulling images at different times can run completely different versions of code, breaking rollbacks and reproducibility.'],
    mcqs: [{
      prompt: 'What does `readOnlyRootFilesystem: true` block inside a compromised container?',
      options: ['Writing malicious binaries or modifying system scripts on container root disk', 'Reading environment variables', 'Outgoing HTTP GET requests', 'JSON serialization'],
      correctIndex: 0,
      explanation: 'Prevents persistent runtime tampering on container rootfs.',
    }],
  },
  {
    id: 'ADV-CLOUD-09',
    roleId: 'cloud_devops',
    title: 'Load Testing (`k6`), Capacity Planning & Saturation Cliffs',
    summary: 'Services don\'t degrade linearly—latency climbs slowly until a bottleneck (DB connection pool, CPU, lock) hits 100%, then p99 shoots to 10s+ ("the hockey stick"). Run realistic `k6` ramp + soak tests in staging and document *measured* RPS, p95, and error rates honestly.',
    lang: 'js',
    code: `import http from 'k6/http';
import { check } from 'k6';
export const options = { stages: [{ duration: '1m', target: 50 }, { duration: '2m', target: 50 }] };
export default function () {
  const res = http.get('https://staging.example.com/api/tasks');
  check(res, { 'status is 200': (r) => r.status === 200 });
}`,
    tradeoff: 'Soak tests (30–60 minutes at steady RPS) uncover slow memory/connection leaks invisible in 10-second burst tests.',
    pitfall: 'Testing only `/health` endpoint latency and claiming the whole platform handles 5,000 RPS.',
    diagram: 'flowchart LR\n  Ramp["k6 Ramp VUs"] --> Bottleneck["Identify 1st Saturation (DB/CPU)"] --> Fix["Tune Index / Pool"] --> Remeasure["Record True p95/p99"]',
    qa: ['Why run a 30-minute steady-load soak test in addition to short peak stress tests?', 'Memory leaks, unclosed file descriptors, and connection-pool exhaustion accumulate gradually over time, missed by short spikes.'],
    mcqs: [{
      prompt: 'Why is measuring only `average` latency misleading under load tests?',
      options: ['Averages hide severe p95/p99 tail latency affecting real users when queues back up', 'Averages require GPUs', 'DNS ignores averages', 'p99 is always zero'],
      correctIndex: 0,
      explanation: 'Tail latency percentiles reveal queuing bottlenecks clearly.',
    }],
  },
  {
    id: 'ADV-CLOUD-10',
    roleId: 'cloud_devops',
    title: 'Cloud FinOps, Autoscaling & Cost Guardrails',
    summary: 'Over-provisioned dev clusters burn cloud budgets quietly. Combine **Horizontal Pod Autoscaler (HPA)**, Spot/Preemptible node groups for stateless fault-tolerant workers, budget billing alerts, S3/GCS lifecycle expiration for old logs, and right-sized resource requests based on actual VPA metrics.',
    lang: 'yaml',
    code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  minReplicas: 2
  maxReplicas: 12
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 65 } }`,
    tradeoff: 'Spot instances cut compute spend 60–80% while requiring graceful `SIGTERM` 2-minute drain handlers + min 2 On-Demand baseline pods.',
    pitfall: 'Forgetting S3/CloudWatch retention policies accumulates terabytes of useless stale debug logs forever.',
    diagram: 'flowchart LR\n  Usage["Actual VPA Usage"] --> RightSize["Right-Size Requests"] --> Spot["On-Demand Base + Spot Burst"] --> Alerts["Budget Alarms"]',
    qa: ['Why keep a small On-Demand baseline alongside Spot instances in Kubernetes?', 'So critical control/ingress workloads stay available cleanly if Spot capacity is reclaimed across a zone.'],
    mcqs: [{
      prompt: 'What causes HPA scaling to misbehave if Pod CPU requests are set way too high?',
      options: ['Actual utilization stays low %, preventing scale-out and wasting idle node RAM/CPU', 'Pods crash instantly', 'TLS expires', 'Git stops pushing'],
      correctIndex: 0,
      explanation: 'HPA calculates utilization relative to requested CPU.',
    }],
  },
  {
    id: 'ADV-CLOUD-11',
    roleId: 'cloud_devops',
    title: 'OpenTelemetry Distributed Tracing & Tail-Based Sampling',
    summary: 'Traces tie API gateway -> microservice -> Redis -> PostgreSQL latencies onto one timeline. Use head-based sampling (e.g., 5% of normal traffic) plus tail-based sampling keeping **100% of error (`5xx`) and slow (`>500ms`) traces** for root-cause forensics.',
    lang: 'yaml',
    code: `# OTel Collector tail_sampling keeps errors & slow traces without paying 100% storage cost:
policies:
  - name: errors, type: status_code, status_code: { status_codes: [ERROR] }
  - name: slow-requests, type: latency, latency: { threshold_ms: 500 }`,
    tradeoff: 'Tail-based sampling preserves every failure trace cleanly while avoiding huge observability bills on routine 200 OK health checks.',
    pitfall: 'Dropping trace context headers inside async queue messages disconnects producer and consumer timelines.',
    diagram: 'flowchart LR\n  Spans["All Spans"] --> Collector["OTel Collector"] -->|Error or >500ms| Store["100% Retained"]\n  Collector -->|Fast 200 OK| Sample["5% Sampled"]',
    qa: ['How do you trace requests across async Kafka/SQS message queues?', 'Serialize W3C `traceparent` inside message headers on produce, and extract/start a linked child span in the consumer.'],
    mcqs: [{
      prompt: 'Advantage of tail-based sampling in an OpenTelemetry Collector:',
      options: ['Retains 100% of error and high-latency traces while sampling down healthy noise', 'Compresses JS bundles', 'Replaces PostgreSQL', 'Disables authentication'],
      correctIndex: 0,
      explanation: 'Tail sampling decides after seeing the outcome and duration of the trace.',
    }],
  },
  {
    id: 'ADV-CLOUD-12',
    roleId: 'cloud_devops',
    title: 'Incident Command, Runbooks & Blameless Post-Mortems',
    summary: 'During outages, speed comes from **mitigate first, investigate root cause second** (roll back deploy, drain bad AZ, toggle feature flag). Afterward, write a blameless RCA post-mortem naming timeline, root systemic gaps, and concrete action items with owners—never blaming individuals.',
    lang: 'markdown',
    code: `## Blameless Post-Mortem Template
- **Impact & Duration:** 14m elevated 5xx (11:04–11:18 UTC) on /checkout
- **Mitigation:** Rolled back deploy #412 via ArgoCD (recovered in 90s)
- **Root Cause:** Migration missed partial index; seq scan exhausted DB pool
- **Preventive Actions:** Add PR SQL EXPLAIN check + statement_timeout=3000ms`,
    tradeoff: 'Blameless culture encourages engineers to report subtle near-misses early instead of hiding mistakes.',
    pitfall: 'Writing vague action items like "Be more careful next time" instead of automated CI/runtime guardrails.',
    diagram: 'flowchart LR\n  Alert["Page Triggered"] --> Mitigate["1. Mitigate Fast (Rollback/Flag)"] --> RCA["2. Timeline & Root Cause"] --> Guard["3. Automated Prevention"]',
    qa: ['First priority when a bad production release triggers a 5xx spike:', 'Stop the bleeding immediately (rollback or disable feature flag) before spending 30 minutes debugging in production.'],
    mcqs: [{
      prompt: 'Core rule of an effective engineering post-mortem action item:',
      options: ['Automated systemic guardrail (timeouts, CI test, alert) rather than "tell engineers to be careful"', 'Fire the engineer who deployed', 'Delete production metrics', 'Turn off monitoring'],
      correctIndex: 0,
      explanation: 'Systems fail when guardrails are missing; fix the system.',
    }],
  },

  // ================= MOBILE DEV: SWIFT / KOTLIN (12) =================
  {
    id: 'ADV-MOBILE-01',
    roleId: 'mobile_dev',
    title: 'Swift Structured Concurrency (`Actor`, `Sendable`) & Kotlin Coroutines (`StateFlow`)',
    summary: 'Never touch UI state from background threads or launch untracked fire-and-forget tasks that outlive closed screens! Use Swift `Task`/`Actor`/`@MainActor` or Kotlin `viewModelScope` + `StateFlow` + `Dispatchers.IO` with structured cancellation.',
    lang: 'kotlin',
    code: `viewModelScope.launch {
    _uiState.update { it.copy(loading = true) }
    val items = withContext(Dispatchers.IO) { repo.fetchFeed() }
    _uiState.update { it.copy(loading = false, items = items) }
}`,
    tradeoff: 'Structured concurrency automatically cancels in-flight network work when the user navigates away cleanly.',
    pitfall: 'Using `GlobalScope.launch` (Kotlin) or detached `Task.detached` without weak capture leaks memory and causes phantom UI updates.',
    diagram: 'flowchart LR\n  UI["@MainActor / ViewModel"] -->|Structured Child Task| IO["Background Thread Pool"] -->|Cancel on Exit| Cleanup["Zero Leaks"]',
    qa: ['Why avoid `GlobalScope.launch` in Android ViewModels?', 'Jobs outlive the ViewModel/Activity lifecycle, wasting battery/bandwidth and holding dead references cleanly avoidable with `viewModelScope`.'],
    mcqs: [{
      prompt: 'What enforces compile-time data-race safety across threads in Swift 6 / structured concurrency?',
      options: ['Actors + Sendable protocol + @MainActor isolation', 'sleep(100)', 'UserDefaults', 'Raw pointers'],
      correctIndex: 0,
      explanation: 'Actors serialize mutable state access cleanly across concurrency boundaries.',
    }],
  },
  {
    id: 'ADV-MOBILE-02',
    roleId: 'mobile_dev',
    title: 'Declarative UI Performance: Compose Recomposition & SwiftUI Diffing',
    summary: 'Jank happens when tiny state changes re-evaluate huge lists! Provide stable keys (`items(list, key = { it.id })` / `ForEach(..., id: \\.id)`), pass immutable/stable state classes (`@Immutable`), and avoid reading fast-changing scroll offsets high in the component tree.',
    lang: 'kotlin',
    code: `LazyColumn {
    items(items = feedItems, key = { item -> item.id }) { item ->
        FeedRow(item = item, onClick = remember(item.id) { { onSelect(item.id) } })
    }
}`,
    tradeoff: 'Stable item keys enable incremental list animations and avoid recreating heavy child view trees.',
    pitfall: 'Omitting keys on dynamic `LazyColumn` / `ForEach` forces positional re-binding and breaks scroll position on prepend.',
    diagram: 'flowchart LR\n  State["Immutable State"] --> Diff["Keyed Structural Diff"] --> Minimal["Recompose Changed Leaf Only"] --> FPS["Smooth 60/120fps"]',
    qa: ['Why does passing an unstable `List` or `var` data class trigger unnecessary Jetpack Compose recompositions?', 'The Compose compiler skips unmodified composables only when parameters are provably `@Stable` or `@Immutable` (e.g., Kotlinx ImmutableList).'],
    mcqs: [{
      prompt: 'Why specify explicit `key = { it.id }` in LazyColumn / SwiftUI ForEach?',
      options: ['Preserves row identity/state across insertions and avoids full-list recomposition', 'Encrypts network calls', 'Required for Keychain', 'Skips JSON parsing'],
      correctIndex: 0,
      explanation: 'Stable identity keys prevent wasted UI diff work.',
    }],
  },
  {
    id: 'ADV-MOBILE-03',
    roleId: 'mobile_dev',
    title: 'Offline-First Sync Architecture (Room / SwiftData + Mutation Queue)',
    summary: 'Mobile networks drop constantly in elevators and trains. Treat local SQLite (**Room** or **SwiftData**) as the single source of truth feeding reactive streams (`Flow` / `@Query`), queue mutations in an outbox table, and sync via WorkManager/BGTaskScheduler when online.',
    lang: 'kotlin',
    code: `@Dao
interface TaskDao {
    @Query("SELECT * FROM tasks ORDER BY scheduledDate ASC")
    fun observeAll(): Flow<List<TaskEntity>>
    @Upsert suspend fun upsertAll(tasks: List<TaskEntity>)
}`,
    tradeoff: 'UI renders instantaneously from local SQLite (`0ms`) while network sync reconciles silently in the background.',
    pitfall: 'Deleting local cache before confirming replacement fetch succeeds wipes user screens offline.',
    diagram: 'flowchart LR\n  DB[("Local Room/SwiftData")] -->|Reactive Flow| UI["Instant UI"]\n  UI -->|Queue Write| Outbox["Pending Sync"] -->|Online| API["Backend API"]',
    qa: ['What happens if the user edits a record offline while the server also updated it?', 'Handle conflicts explicitly using version/updatedAt timestamps (Last-Write-Wins or field-level merge) rather than silently discarding edits.'],
    mcqs: [{
      prompt: 'Single source of truth for an offline-first mobile feed:',
      options: ['Local SQLite (Room / SwiftData) observed reactively by UI, synced by background worker', 'In-memory global static array only', 'Remote server polling every 100ms', 'UIView tags'],
      correctIndex: 0,
      explanation: 'Local DB keeps UI fast and consistent offline and across restarts.',
    }],
  },
  {
    id: 'ADV-MOBILE-04',
    roleId: 'mobile_dev',
    title: 'Memory Leaks, ARC Retain Cycles & LeakCanary / Instruments',
    summary: 'In Swift (ARC), two objects holding strong references to each other (or closure capturing `self` strongly on a retained callback) never deallocate! Use `[weak self]` cleanly in escaping Swift closures, avoid holding `Activity`/`Context` references in Android singletons, and run LeakCanary / Xcode Memory Graph regularly.',
    lang: 'swift',
    code: `service.onUpdate = { [weak self] items in
    guard let self else { return }
    self.items = items
}`,
    tradeoff: '`[weak self]` prevents retain cycles effortlessly while `guard let self` keeps ergonomics clean.',
    pitfall: 'Storing `Context` instead of `applicationContext` inside static Android objects leaks entire Activity view hierarchies.',
    diagram: 'flowchart LR\n  Owner["ViewModel / VC"] -->|Strong| Handler["Async Callback"] -->|weak self| Owner',
    qa: ['Difference between `weak` and `unowned` in Swift closures?', '`weak` becomes safely `nil` if target deallocates; `unowned` assumes target always outlives closure and crashes immediately if accessed after dealloc.'],
    mcqs: [{
      prompt: 'What causes a memory retain cycle in Swift async callbacks?',
      options: ['Object holds strong reference to closure which captures `self` strongly', 'Using structs instead of classes', 'Using `let` constants', 'Using Keychain'],
      correctIndex: 0,
      explanation: 'Break strong reference cycles with `[weak self]`.',
    }],
  },
  {
    id: 'ADV-MOBILE-05',
    roleId: 'mobile_dev',
    title: 'Image Pipelines: Downsampling, Disk/Memory LRU Cache & Prefetch',
    summary: 'Decoding a raw 4000×3000 camera image (`48 MB` uncompressed RGBA!) into a 100×100 thumbnail grid triggers immediate `OutOfMemoryError` crashes! Always downsample images to exact target pixel dimensions off the main thread using Coil/Kingfisher + two-tier Memory/Disk LRU caching.',
    lang: 'kotlin',
    code: `// Coil automatically downsamples to ImageView/Modifier bounds and caches memory + disk:
AsyncImage(
    model = ImageRequest.Builder(ctx).data(url).size(240, 240).crossfade(true).build(),
    contentDescription = title,
)`,
    tradeoff: 'Downsampling + request cancellation on fast scroll keeps feed memory flat under endless scrolling.',
    pitfall: 'Rendering giant unscaled remote bitmaps on the main thread drops frames and spikes memory pressure.',
    diagram: 'flowchart LR\n  URL["Image URL"] --> Mem{"Memory LRU"} -->|Miss| Disk{"Disk Cache"} -->|Miss| Net["Fetch + Downsample"] --> UI',
    qa: ['How much RAM does one uncompressed 4000×3000 RGBA image occupy regardless of its 300KB JPEG file size?', '~48 MB (`4000 * 3000 * 4 bytes`)—which is why downsampling during decode is mandatory on mobile.'],
    mcqs: [{
      prompt: 'Why does decoding a tiny 300KB 4K JPEG still cause OutOfMemory crashes in mobile feeds?',
      options: ['Uncompressed RGBA pixel buffer in RAM scales with width * height * 4 bytes (~48MB each)', 'Disk cache blocks CPU', 'PNG uses TCP', 'Strings are UTF-8'],
      correctIndex: 0,
      explanation: 'Always downsample decoded bitmaps to target display pixel size.',
    }],
  },
  {
    id: 'ADV-MOBILE-06',
    roleId: 'mobile_dev',
    title: 'Secure Mobile Storage, OAuth PKCE & Single-Flight Token Refresh',
    summary: 'Never store OAuth refresh tokens in plain `UserDefaults` or `SharedPreferences` (easily read on rooted/jailbroken backups). Store secrets in **iOS Keychain** / Android **EncryptedSharedPreferences (Keystore)**, authenticate via `ASWebAuthenticationSession`/Custom Tabs PKCE, and coordinate concurrent `401` refreshes with a mutex so 5 failing API calls don\'t trigger 5 conflicting refresh requests!',
    lang: 'kotlin',
    code: `// OkHttp Authenticator / Mutex ensures single refresh across concurrent 401 calls:
val freshToken = refreshMutex.withLock {
    if (currentToken != failedToken) return@withLock currentToken
    authApi.refresh(storedRefreshToken).also { saveTokens(it) }.accessToken
}`,
    tradeoff: 'Single-flight token refresh prevents refresh-token-reuse revocation locks when a screen fires 4 parallel calls on token expiry.',
    pitfall: 'Embedding API private client secrets inside Android APK / iOS IPA strings (anyone extracts them with `strings` or `jadx`).',
    diagram: 'flowchart LR\n  C1["4 Parallel 401 Calls"] --> M["Mutex Single-Flight Refresh"] --> Replay["Retry All 4 With Fresh Token"]',
    qa: ['Why can mobile apps never safely keep confidential OAuth client_secret strings inside binary code?', 'Attackers decompile APKs/IPAs locally in seconds; use public client + OAuth 2.1 PKCE instead.'],
    mcqs: [{
      prompt: 'Why coordinate 401 token refreshes behind a mutex / single-flight lock?',
      options: ['Avoids sending duplicate refresh requests when multiple parallel calls fail 401 together', 'Skips HTTPS', 'Clears Keychain', 'Compresses SQLite'],
      correctIndex: 0,
      explanation: 'Rotating refresh tokens fail permanently if fired twice concurrently.',
    }],
  },
  {
    id: 'ADV-MOBILE-07',
    roleId: 'mobile_dev',
    title: 'Navigation Stacks, Deep Links (Universal Links / App Links) & State Restoration',
    summary: 'Handle cold-start deep links (`https://app.example.com/tasks/42`) cleanly without losing back-stack context, verify `.well-known/apple-app-site-association` & `assetlinks.json`, and persist process-death navigation state (`SavedStateHandle` on Android) cleanly.',
    lang: 'kotlin',
    code: `// Restore critical screen args across Android background process kill:
class DetailViewModel(savedStateHandle: SavedStateHandle) : ViewModel() {
    val taskId: String = checkNotNull(savedStateHandle["taskId"])
}`,
    tradeoff: 'Process-death survival separates polished consumer mobile apps from apps that crash or reset to login after taking a camera photo.',
    pitfall: 'Testing Android apps only on hot resume misses `SavedStateHandle` wipes during low-memory process kills.',
    diagram: 'flowchart LR\n  Link["Deep Link URL"] --> Route["Type-Safe Router Stack"] --> State["SavedStateHandle Restorable"]',
    qa: ['How do you simulate Android OS low-memory process death during development?', 'Background the app cleanly and trigger `adb shell am kill <package>`, then reopen from recents!'],
    mcqs: [{
      prompt: 'Why test Android ViewModels with `SavedStateHandle` after background process kill?',
      options: ['OS kills background apps under memory pressure and expects navigation/form args to restore cleanly', 'Speeds up Gradle', 'Avoids Keystore', 'Bypasses Play Store'],
      correctIndex: 0,
      explanation: 'Android restores Navigation arguments cleanly into SavedStateHandle.',
    }],
  },
  {
    id: 'ADV-MOBILE-08',
    roleId: 'mobile_dev',
    title: 'Frame Budget Profiling (16ms / 8ms) & Main-Thread Strictness',
    summary: 'At 120Hz ProMotion displays, you only have **8.3ms** per frame! Keep JSON decoding, SQLite disk reads, and image scaling strictly off the main thread (`StrictMode` on Android debug builds catches accidental disk/network main-thread work immediately).',
    lang: 'kotlin',
    code: `if (BuildConfig.DEBUG) {
    StrictMode.setThreadPolicy(
        StrictMode.ThreadPolicy.Builder().detectAll().penaltyLog().build()
    )
}`,
    tradeoff: 'Enabling StrictMode in debug catches accidental blocking SharedPreferences/DB calls on UI thread early.',
    pitfall: 'Profiling performance only on Debug builds (unoptimized ART/Swift compiler makes debug 5–10x slower than Release!).',
    diagram: 'flowchart LR\n  Budget["8.3ms / 16.6ms Frame Budget"] -->|Main Thread| UIOnly["UI Layout & Render Only"]\n  Work["JSON/SQL/IO"] -->|Background| Pool["IO Dispatcher"]',
    qa: ['Why must you ALWAYS benchmark scroll FPS and startup time on Release/Profileable builds, never Debug builds?', 'Debug mode disables JIT/AOT optimizations and attaches heavy debugger checks, distorting performance numbers dramatically.'],
    mcqs: [{
      prompt: 'Maximum frame budget per rendered frame on a smooth 120Hz mobile screen:',
      options: ['~8.3 ms', '200 ms', '1000 ms', '50 ms'],
      correctIndex: 0,
      explanation: '1000ms / 120fps = 8.33ms per frame.',
    }],
  },
  {
    id: 'ADV-MOBILE-09',
    roleId: 'mobile_dev',
    title: 'Push Notifications, Silent Sync & Battery-Safe Background Work',
    summary: 'Never wake radios with custom polling loops. Trigger background refreshes using FCM/APNs silent push or OS-scheduled constraints (`WorkManager` `NetworkType.CONNECTED`, battery-not-low) so Doze mode respects your app.',
    lang: 'kotlin',
    code: `val syncWork = PeriodicWorkRequestBuilder<SyncWorker>(6, TimeUnit.HOURS)
    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
    .build()`,
    tradeoff: 'WorkManager batches network wakeups cleanly with OS Doze windows, preserving battery health.',
    pitfall: 'Sending sensitive plaintext chat/OTP text directly inside unencrypted push notification payloads instead of fetching securely on wake.',
    diagram: 'flowchart LR\n  Push["FCM / APNs Wake"] --> WM["WorkManager / BGTask"] --> Constraint["Connected + Battery OK"] --> Sync',
    qa: ['Why prefer WorkManager over raw `Thread` timers for Android offline sync?', 'WorkManager survives app kills/reboots via JobScheduler and executes cleanly inside OS battery optimization windows.'],
    mcqs: [{
      prompt: 'Best Android API for guaranteed deferred offline data sync across app restarts:',
      options: ['WorkManager', 'sleep() inside Activity', 'GlobalScope Timer', 'BroadcastReceiver forever loop'],
      correctIndex: 0,
      explanation: 'WorkManager guarantees persistent constraint-aware execution.',
    }],
  },
  {
    id: 'ADV-MOBILE-10',
    roleId: 'mobile_dev',
    title: 'Unidirectional Data Flow (MVI/MVVM) & One-Off Side Effects',
    summary: 'Keep screen state cleanly represented as one immutable `UiState` (Loading / Content / Error) rather than 6 boolean flags that drift into impossible states (`isLoading=true && error!=null`). Route one-off events (navigation, snackbar) through explicit consumed effects or Channel.',
    lang: 'swift',
    code: `enum FeedState: Equatable {
    case loading
    case loaded([Post])
    case failed(String) // Mutually exclusive states prevent impossible UI combinations!
}`,
    tradeoff: 'Sealed enums/interfaces make invalid UI combinations literally unrepresentable at compile time.',
    pitfall: 'Modeling one-shot toast errors inside persistent `StateFlow` causes the toast to replay again on screen rotation!',
    diagram: 'flowchart LR\n  Intent["User Intent"] --> VM["ViewModel Reducer"] --> State["Single Immutable UiState"] --> View["Pure Declarative View"]',
    qa: ['Why can storing a "navigate" or "show toast" flag inside `StateFlow` trigger twice on screen rotation?', 'Because `StateFlow` replays its latest value to new collectors when the Activity/View recreates on rotation unless cleared/consumed explicitly.'],
    mcqs: [{
      prompt: 'Why represent Loading / Loaded / Error as a sealed enum instead of 3 separate booleans?',
      options: ['Makes impossible overlapping states unrepresentable at compile time', 'Reduces APK icon size', 'Required by SQLite', 'Bypasses Keystore'],
      correctIndex: 0,
      explanation: 'Tagged unions eliminate contradictory state bugs cleanly.',
    }],
  },
  {
    id: 'ADV-MOBILE-11',
    roleId: 'mobile_dev',
    title: 'Mobile Testing Pyramid: ViewModel Unit, Snapshot & Compose/XCUITest',
    summary: 'UI tests across emulators are slow—keep 70%+ of tests as fast JVM/XCTest unit tests testing ViewModels, reducers, and fake repositories (`Turbine` for `Flow`), 20% Compose/SwiftUI snapshot & semantic tests, and 10% critical E2E smoke flows.',
    lang: 'kotlin',
    code: `@Test
fun \`loads cached feed before refreshing\`() = runTest {
    val vm = FeedViewModel(fakeRepo)
    vm.uiState.test {
        assertEquals(FeedState.Loading, awaitItem())
        assertTrue(awaitItem() is FeedState.Loaded)
    }
}`,
    tradeoff: 'Abstracting repositories behind clean interfaces makes ViewModel coroutine flows trivial to test deterministically in milliseconds.',
    pitfall: 'Writing flaky `Thread.sleep(1000)` inside coroutine unit tests instead of virtual time `StandardTestDispatcher` (`runTest`).',
    diagram: 'flowchart TD\n  E2E["10% Critical Device E2E"] --> Snap["20% Compose / Snapshot UI"] --> Unit["70% Fast ViewModel + Repo Unit"]',
    qa: ['How does `runTest` in Kotlin Coroutines test delays cleanly without waiting real wall-clock seconds?', 'It uses `TestCoroutineScheduler` virtual time to skip `delay()` calls instantaneously and deterministically.'],
    mcqs: [{
      prompt: 'Largest layer of a fast, reliable mobile testing pyramid:',
      options: ['Fast deterministic unit tests on ViewModels, state reducers, and repositories', 'Manual tapping before release', '100% full device UI tests', 'Zero tests'],
      correctIndex: 0,
      explanation: 'Business logic isolated behind interfaces runs in milliseconds in CI.',
    }],
  },
  {
    id: 'ADV-MOBILE-12',
    roleId: 'mobile_dev',
    title: 'Release Engineering: R8/ProGuard, Crash Symbolication & Staged Rollouts',
    summary: 'Before shipping to Play Store / App Store: enable **R8/ProGuard** code shrinking & obfuscation (`@Keep` / rules for DTO serialization!), upload dSYMs / `mapping.txt` automatically in CI so Crashlytics/Sentry shows real stack traces, and roll out cleanly (`5% -> 20% -> 100%`) watching crash-free sessions (`>= 99.5%`).',
    lang: 'gradle',
    code: `buildTypes {
    release {
        isMinifyEnabled = true
        isShrinkResources = true
        proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
    }
}`,
    tradeoff: 'Uploading ProGuard mapping files / Apple dSYMs turns obfuscated `a.b.c()` crash reports back into readable source lines.',
    pitfall: 'Forgetting Gson/Moshi/Kotlinx Serialization keep rules causes JSON parsing to fail ONLY in Release builds while Debug works fine!',
    diagram: 'flowchart LR\n  Rel["Release Build + R8"] --> Map["Upload mapping.txt / dSYM"] --> Stage["5% -> 25% -> 100% Rollout"] --> Crash{"Crash-Free >= 99.5%?"}',
    qa: ['Why does JSON deserialization sometimes crash ONLY in Release APKs while working in Debug?', 'R8 strips/renames fields accessed via reflection unless annotated (`@Serializable` / `@SerializedName`) or preserved in ProGuard rules.'],
    mcqs: [{
      prompt: 'Why upload `mapping.txt` (Android) or `dSYM` (iOS) on every release build?',
      options: ['De-obfuscates minified production crash stack traces into readable lines', 'Shrinks PNGs', 'Speeds up SwiftUI', 'Enables offline SQL'],
      correctIndex: 0,
      explanation: 'Without symbol files, release crash traces show unreadable minified symbols.',
    }],
  },
];
