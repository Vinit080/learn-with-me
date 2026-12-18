export interface SqlExerciseSeed {
  id: string;
  topic: string;
  title: string;
  instructions: string;
  difficulty: 'easy' | 'medium' | 'hard';
  url: string;
}

const SQL_MODULES: Array<{
  topic: string;
  url: string;
  items: Array<[string, string, 'easy' | 'medium' | 'hard']>;
}> = [
  {
    topic: 'Filtering, Sorting & NULL Traps',
    url: 'https://sqlbolt.com/',
    items: [
      ['Active Users Ordered by Signup', 'Filter active users and order signup_at DESC.', 'easy'],
      ['Null-Safe Assignee Audit', 'Find unassigned tickets using IS NULL (never = NULL).', 'easy'],
      ['Case-Insensitive Domain Search', 'Use ILIKE / LOWER(email) cleanly without full-table function traps.', 'easy'],
      ['Multi-Status Invoice Filter', 'Use IN (...) + COALESCE on nullable discount amounts.', 'easy'],
      ['Keyset Pagination Primer', 'Fetch next 20 tasks by (created_at, id) without slow OFFSET.', 'medium'],
      ['Distinct Org Countries', 'Deduplicate active org locations cleanly.', 'easy'],
      ['High-Priority SLA Breach Check', 'Filter overdue open tickets where resolved_at IS NULL.', 'easy'],
      ['Conditional Bucketing with CASE', 'Classify invoices into Small / Medium / Enterprise tiers.', 'easy'],
      ['Date Range Boundaries in UTC/IST', 'Filter half-open [start, end) ranges without DATE() casting.', 'medium'],
      ['String Formatting & Truncation', 'Build summary labels with CONCAT / LEFT safely.', 'easy'],
    ],
  },
  {
    topic: 'Aggregations & Group Filtering',
    url: 'https://sqlbolt.com/',
    items: [
      ['Tasks Count by Status', 'COUNT(*) vs COUNT(assignee_id) nuance.', 'easy'],
      ['Revenue per Organization', 'SUM(amount_cents) / 100.0 with HAVING >= threshold.', 'easy'],
      ['COUNT(*) FILTER (WHERE ...)', 'Pivot open, in_progress, done counts in one pass.', 'medium'],
      ['Orgs With Zero Failed Invoices', 'Use HAVING COUNT(*) FILTER (WHERE status = \'failed\') = 0.', 'medium'],
      ['Average Resolution Time', 'EXTRACT(EPOCH FROM resolved_at - created_at) / 3600.', 'medium'],
      ['Daily Signup Volume Trend', 'DATE_TRUNC(\'day\', created_at) ordered chronologically.', 'easy'],
      ['Duplicate Email Detection', 'GROUP BY LOWER(email) HAVING COUNT(*) > 1.', 'easy'],
      ['Max & Median Approximation', 'PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration).', 'hard'],
      ['Weighted Average Invoice Size', 'Avoid average-of-averages bias.', 'medium'],
      ['Sparse Day Series Backfill', 'LEFT JOIN generate_series(...) so quiet days stay 0 instead of missing.', 'hard'],
    ],
  },
  {
    topic: 'Joins, Anti-Joins & Fan-Out Safety',
    url: 'https://mode.com/sql-tutorial/',
    items: [
      ['Users Without Any Assigned Task', 'LEFT JOIN + WHERE t.id IS NULL (or NOT EXISTS).', 'easy'],
      ['Safe Multi-Table Revenue Join', 'Pre-aggregate child table before joining to prevent row multiplication.', 'medium'],
      ['Projects Missing Audit Activity', 'NOT EXISTS anti-join avoiding NULL traps of NOT IN.', 'medium'],
      ['Self-Join Manager Hierarchy', 'Join users u to users m on u.manager_id = m.id.', 'easy'],
      ['Cross-Tenant Isolation Verification', 'Verify join predicates include BOTH id and org_id.', 'medium'],
      ['Orphan Foreign Key Scan', 'Detect stale references where parent row is missing.', 'medium'],
      ['Latest Ticket Comment per Ticket', 'LATERAL join / DISTINCT ON (ticket_id) ordered DESC.', 'hard'],
      ['Full Outer Join Reconciliation', 'Compare expected invoice ledger vs settled payments.', 'hard'],
      ['Top Active Contributor per Project', 'Join pre-aggregated counts cleanly.', 'medium'],
      ['Mutual Pair Deduplication', 'Ensure (a, b) with a < b avoids reversed duplicates.', 'medium'],
    ],
  },
  {
    topic: 'CTEs, Subqueries & Analytical Windows',
    url: 'https://mode.com/sql-tutorial/',
    items: [
      ['Top 3 Earners / Contributors per Org', 'DENSE_RANK() OVER (PARTITION BY org_id ORDER BY score DESC).', 'medium'],
      ['Running Cumulative Revenue', 'SUM(amount) OVER (ORDER BY paid_at ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW).', 'medium'],
      ['7-Day Rolling Moving Average', 'AVG(val) OVER (... RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW).', 'hard'],
      ['Month-over-Month Growth Rate', 'Compute (curr - prev) * 100.0 / NULLIF(prev, 0) via LAG().', 'medium'],
      ['First & Last Touch Attribution', 'FIRST_VALUE / LAST_VALUE with explicit frame clause.', 'hard'],
      ['Percentiles & Quartile Segmentation', 'NTILE(4) OVER (ORDER BY revenue DESC).', 'medium'],
      ['Time Between Consecutive Events', 'Current timestamp minus LAG(created_at) per user.', 'medium'],
      ['Duplicate Cleanup Keeping Latest', 'ROW_NUMBER() OVER (PARTITION BY key ORDER BY updated_at DESC) = 1.', 'medium'],
      ['Top-N Per Group Tie Handling', 'Contrast ROW_NUMBER vs RANK vs DENSE_RANK.', 'medium'],
      ['Percentage Share of Total Revenue', 'amount * 100.0 / SUM(amount) OVER (PARTITION BY org_id).', 'medium'],
    ],
  },
  {
    topic: 'Product Analytics: Funnels, Cohorts & Sessions',
    url: 'https://leetcode.com/studyplan/top-sql-50/',
    items: [
      ['Signup -> Activation -> Paid Funnel', 'Track monotonic step timestamps per user.', 'hard'],
      ['Monthly Retention Cohort Matrix', 'Cohort month vs months_since_signup retention %.', 'hard'],
      ['Day-1 & Day-7 User Retention', 'Self-join activity dates with INTERVAL offsets.', 'medium'],
      ['Sessionization (30-Min Inactivity Gap)', 'Flag gaps > 30m with LAG and SUM() running session_id.', 'hard'],
      ['Consecutive Active Days (Gap & Islands)', 'Subtract ROW_NUMBER() days from activity date to group streaks.', 'hard'],
      ['Churn & Reactivation Classification', 'Detect gaps across monthly activity frames.', 'hard'],
      ['Conversion Rate Without Zero Division', 'NULLIF(denominator, 0) across sparse segments.', 'medium'],
      ['LTV to CAC Cohort Slice', 'Aggregate cumulative spend per cohort month.', 'hard'],
      ['Abandonment Drop-Off Stage Breakdown', 'Compare stage entry vs completion snapshots cleanly.', 'medium'],
      ['A/B Experiment Assignment & Deduplication', 'Guard against users exposed to multiple buckets.', 'hard'],
    ],
  },
  {
    topic: 'Recursive CTEs, Hierarchies & Graphs',
    url: 'https://www.postgresql.org/docs/current/queries-with.html',
    items: [
      ['Org Chart Depth & Path', 'WITH RECURSIVE traversing parent_id -> child_id.', 'hard'],
      ['Task Dependency DAG Walk', 'Compute prerequisite chain depth safely.', 'hard'],
      ['Cycle Guard in Recursive CTE', 'Maintain visited array `NOT (id = ANY(path))` to prevent infinite loops.', 'hard'],
      ['Bill of Materials Total Cost Rollup', 'Multiply recursive quantities down tree.', 'hard'],
      ['Calendar Gap Filling via Recursive Sequence', 'Generate civil dates without generate_series.', 'medium'],
      ['Shortest Hop Count in Graph Table', 'BFS level expansion up to depth bound.', 'hard'],
      ['Folder Path Breadcrumb Builder', 'Concatenate ancestor slugs cleanly.', 'medium'],
      ['Subtree Task Completion Rollup', 'Aggregate leaf statuses up to parent modules.', 'hard'],
      ['Finding All Root Ancestors', 'Walk upward from leaf nodes to root.', 'medium'],
      ['Topological Dependency Check in SQL', 'Detect unblocked tasks whose prereqs are all complete.', 'hard'],
    ],
  },
  {
    topic: 'Transactions, UPSERT & Concurrency Locks',
    url: 'https://www.postgresql.org/docs/current/tutorial-transactions.html',
    items: [
      ['Atomic Wallet / Ledger Transfer', 'Single transaction verifying balance >= amount before debit.', 'medium'],
      ['Idempotent INSERT ... ON CONFLICT DO NOTHING', 'Prevent duplicate webhook/payment processing.', 'medium'],
      ['UPSERT Keeping Higher Version', 'ON CONFLICT DO UPDATE WHERE EXCLUDED.version > tbl.version.', 'hard'],
      ['Job Queue Pull with SKIP LOCKED', 'SELECT ... FROM jobs WHERE status=\'queued\' FOR UPDATE SKIP LOCKED LIMIT 1.', 'hard'],
      ['Optimistic Concurrency Version Check', 'UPDATE ... WHERE id = $1 AND version = $2 returning rowCount.', 'medium'],
      ['Deadlock Prevention via Lock Ordering', 'Sort locked entity IDs ascending inside multi-row transactions.', 'hard'],
      ['Transactional Audit Outbox Pattern', 'Insert domain mutation + outbox_event atomically.', 'medium'],
      ['Serializable Anomaly Demonstration', 'Spot write skew under REPEATABLE READ vs SERIALIZABLE.', 'hard'],
      ['Safe Soft-Delete Unique Index', 'Partial unique index `WHERE deleted_at IS NULL`.', 'hard'],
      ['Advisory Locks for Single-Leader Cron', 'pg_try_advisory_xact_lock(key) without row bloat.', 'hard'],
    ],
  },
  {
    topic: 'Indexes, Query Plans & Production Tuning',
    url: 'https://www.postgresql.org/docs/current/indexes.html',
    items: [
      ['Reading EXPLAIN (ANALYZE, BUFFERS)', 'Distinguish Seq Scan vs Index Scan vs Bitmap Heap Scan.', 'medium'],
      ['Composite Index Left-Prefix Ordering', 'Put equality columns first, range/sort columns after.', 'medium'],
      ['Covering Index (INCLUDE) for Index-Only Scan', 'Eliminate heap fetches on hot read endpoints.', 'hard'],
      ['Partial Index for Hot Open Queue', 'CREATE INDEX ... ON tasks(due_date) WHERE status = \'open\'.', 'hard'],
      ['Fixing Non-SARGable Predicates', 'Rewrite `WHERE EXTRACT(YEAR FROM dt) = 2026` to range predicates.', 'medium'],
      ['GIN Index for JSONB Metadata Containment', 'Accelerate `@>` containment queries.', 'hard'],
      ['Full-Text Search with tsvector & GIN', 'Rank matching lesson/issue titles locally.', 'hard'],
      ['Avoiding Slow Deep OFFSET Pagination', 'Switch `OFFSET 50000` to keyset `(created_at, id) < ($1, $2)`.', 'medium'],
      ['Correlated Subquery Rewrite to JOIN', 'Eliminate O(N^2) per-row subquery evaluations.', 'medium'],
      ['Bloat, VACUUM & Fillfactor Basics', 'Understand hot updates and dead tuple cleanup.', 'hard'],
    ],
  },
  {
    topic: 'Real Interview SQL Challenges (10-Pack)',
    url: 'https://leetcode.com/studyplan/top-sql-50/',
    items: [
      ['Consecutive Available Seats / Streaks', 'Compare adjacent IDs cleanly.', 'medium'],
      ['Department Top Three Salaries', 'DENSE_RANK per department without skipping ties.', 'hard'],
      ['Trips and Users Cancellation Rate', 'Filter banned drivers/clients before daily ratio.', 'hard'],
      ['Human Traffic of Stadium (>=100 Streak)', 'Identify >=3 consecutive rows matching threshold.', 'hard'],
      ['Nth Highest Salary Function', 'Handle fewer than N distinct values returning NULL cleanly.', 'medium'],
      ['Exchange Seats (Swap Adjacent IDs)', 'Conditional CASE handling odd last row.', 'medium'],
      ['Active Businesses Above Metric Avg', 'Compare business occurrences vs event_type global avg.', 'medium'],
      ['Median Employee Salary Without Built-in', 'Order within company and filter middle 1–2 rows.', 'hard'],
      ['Game Play Analysis IV (Next-Day Login)', 'First login + exact +1 day return ratio.', 'medium'],
      ['Market Analysis: Yearly Buyer Purchase Count', 'Preserve all users via LEFT JOIN with year predicate inside ON.', 'medium'],
    ],
  },
];

export const SQL_CATALOG_90: SqlExerciseSeed[] = SQL_MODULES.flatMap((mod, mIdx) =>
  mod.items.map(([title, instructions, difficulty], iIdx) => {
    const num = mIdx * 10 + iIdx + 1;
    return {
      id: `S${String(num).padStart(3, '0')}`,
      topic: mod.topic,
      title,
      instructions,
      difficulty,
      url: mod.url,
    };
  }),
);
