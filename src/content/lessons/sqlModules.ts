import type { LessonDocument } from '@/domain/types/lesson';

interface SqlModuleSpec {
  id: string;
  title: string;
  prereqs: string[];
  objectives: string[];
  markdown: string;
  sqlCode: string;
  explanation: string;
  tradeoffs: string;
  mermaid: string;
  diagramDesc: string;
  pitfalls: string[];
  qa: Array<{ question: string; answer: string }>;
  mcqs: Array<{
    prompt: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: string;
  }>;
}

const SQL_SPECS: SqlModuleSpec[] = [
  {
    id: 'sql-select-filter',
    title: 'SELECT & Filtering (PostgreSQL)',
    prereqs: ['Basic relational table concepts (rows, columns, primary keys)'],
    objectives: [
      'Write sargable WHERE predicates using comparison, IN, BETWEEN, ILIKE, and IS NULL',
      'Order results deterministically with tie-breakers and LIMIT/OFFSET',
    ],
    markdown: `PostgreSQL evaluates \`FROM\` -> \`WHERE\` -> \`SELECT\` -> \`DISTINCT\` -> \`ORDER BY\` -> \`LIMIT\`. Because \`WHERE\` runs before \`SELECT\`, column aliases created in \`SELECT\` cannot be referenced directly in \`WHERE\`.\n\nAlways handle three-valued logic (**TRUE / FALSE / UNKNOWN**) carefully: \`col = NULL\` evaluates to \`UNKNOWN\`, so use \`IS NULL\` or \`IS NOT NULL\`. For case-insensitive suffix/substring matching, PostgreSQL offers \`ILIKE\`, though leading wildcards (\`'%@example.com'\`) prevent standard B-tree index scans.`,
    sqlCode: `SELECT id, org_id, email, signup_at
FROM users
WHERE active = TRUE
  AND email ILIKE '%@example.com'
ORDER BY signup_at DESC, id DESC
LIMIT 10;`,
    explanation:
      'Filters active users matching @example.com case-insensitively and adds `id DESC` as a deterministic tie-breaker.',
    tradeoffs:
      'Using range bounds (`signup_at >= ... AND signup_at < ...`) keeps timestamp indexes sargable, unlike wrapping the column in `DATE_TRUNC(...)` inside `WHERE`.',
    mermaid: `flowchart LR
  F["FROM users"] --> W["WHERE predicates"] --> S["SELECT / DISTINCT"] --> O["ORDER BY + LIMIT"]`,
    diagramDesc: 'Logical PostgreSQL query evaluation pipeline from FROM through LIMIT.',
    pitfalls: [
      'Writing `assignee_id = NULL` instead of `assignee_id IS NULL`.',
      'Omitting an `id` tie-breaker in `ORDER BY created_at DESC LIMIT 10`, causing non-deterministic pagination.',
    ],
    qa: [
      {
        question: 'Why does `WHERE col <> 5` skip rows where `col` is `NULL`?',
        answer:
          'In SQL three-valued logic, `NULL <> 5` evaluates to `UNKNOWN`, and `WHERE` retains only rows evaluating to `TRUE`. Use `IS DISTINCT FROM 5` if `NULL` should match.',
      },
    ],
    mcqs: [
      {
        prompt: 'Which PostgreSQL operator checks equality while treating NULL as a comparable value?',
        options: ['=', '<>', 'IS NOT DISTINCT FROM', 'LIKE'],
        correctIndex: 2,
        explanation: 'NULL IS NOT DISTINCT FROM NULL evaluates to TRUE instead of UNKNOWN.',
      },
      {
        prompt: 'In logical SQL evaluation order, which clause executes BEFORE SELECT?',
        options: ['ORDER BY', 'LIMIT', 'WHERE', 'OFFSET'],
        correctIndex: 2,
        explanation: 'FROM and WHERE filter rows before SELECT expressions are projected.',
      },
      {
        prompt: 'Which predicate allows a B-tree index on `signup_at` to be used?',
        options: [
          "EXTRACT(YEAR FROM signup_at) = 2027",
          "signup_at >= '2027-01-01' AND signup_at < '2027-02-01'",
          "TO_CHAR(signup_at, 'YYYY-MM') = '2027-01'",
          "CAST(signup_at AS TEXT) LIKE '2027-01%'",
        ],
        correctIndex: 1,
        explanation: 'Keeping the indexed column bare on one side of comparison keeps the predicate sargable.',
      },
      {
        prompt: 'Is `amount BETWEEN 1000 AND 10000` inclusive or exclusive of endpoints?',
        options: ['Exclusive on both', 'Inclusive on both', 'Inclusive start only', 'Inclusive end only'],
        correctIndex: 1,
        explanation: 'BETWEEN a AND b is equivalent to >= a AND <= b.',
      },
      {
        prompt: 'What does `ILIKE` do in PostgreSQL?',
        options: [
          'Exact binary match',
          'Regex match',
          'Case-insensitive LIKE pattern match',
          'Full-text search',
        ],
        correctIndex: 2,
        explanation: 'ILIKE performs case-insensitive pattern matching with % and _.',
      },
    ],
  },
  {
    id: 'sql-aggregation',
    title: 'Aggregation & Grouping',
    prereqs: ['sql-select-filter'],
    objectives: [
      'Aggregate metrics with COUNT, SUM, AVG, MIN, MAX, and PostgreSQL FILTER clauses',
      'Distinguish WHERE (pre-group row filter) from HAVING (post-group filter)',
    ],
    markdown: `Aggregate functions collapse multiple rows into summary values per group. **\`COUNT(*)\`** counts all rows including NULLs, whereas **\`COUNT(col)\`** skips rows where \`col IS NULL\`. Use PostgreSQL's clean \`COUNT(*) FILTER (WHERE condition)\` syntax to compute conditional ratios without nested \`CASE WHEN\` boilerplate.\n\nEvery non-aggregated column in \`SELECT\` must appear in \`GROUP BY\` (unless functionally dependent on a grouped primary key in PostgreSQL).`,
    sqlCode: `SELECT p.id, p.name,
  COUNT(t.id) AS total_tasks,
  COUNT(t.id) FILTER (WHERE t.status = 'done') AS done_tasks
FROM projects p
LEFT JOIN tasks t ON t.project_id = p.id
GROUP BY p.id, p.name
HAVING COUNT(t.id) > 0
ORDER BY p.id;`,
    explanation: 'Counts total and completed tasks per project in one pass using FILTER.',
    tradeoffs: 'WHERE filters rows early before hashing/sorting groups; HAVING filters groups after aggregation.',
    mermaid: `flowchart LR
  W["WHERE (row filter)"] --> G["GROUP BY"] --> H["HAVING (group filter)"] --> S["SELECT aggregates"]`,
    diagramDesc: 'Aggregation flow showing WHERE before GROUP BY and HAVING after GROUP BY.',
    pitfalls: [
      'Using COUNT(*) after LEFT JOIN when you meant COUNT(right_table.id), which counts the NULL-padded row as 1.',
      'Forgetting COALESCE(SUM(amount), 0) on LEFT JOIN sums, returning NULL instead of 0.',
    ],
    qa: [
      {
        question: 'Difference between COUNT(*) and COUNT(assignee_id)?',
        answer: 'COUNT(*) counts all rows in the group; COUNT(assignee_id) skips rows where assignee_id IS NULL.',
      },
    ],
    mcqs: [
      {
        prompt: 'After a LEFT JOIN from organizations o to users u, how do you count users per org including 0 for empty orgs?',
        options: ['COUNT(*)', 'COUNT(u.id)', 'SUM(u.id)', 'COUNT(o.id)'],
        correctIndex: 1,
        explanation: 'u.id is NULL on unmatched LEFT JOIN rows, so COUNT(u.id) returns 0.',
      },
      {
        prompt: 'When does HAVING execute relative to GROUP BY?',
        options: ['Before FROM', 'Before WHERE', 'After GROUP BY', 'After LIMIT'],
        correctIndex: 2,
        explanation: 'HAVING filters aggregated groups produced by GROUP BY.',
      },
      {
        prompt: 'What does SUM(amount) return when zero non-null rows match?',
        options: ['0', 'NULL', '-1', 'Throws an error'],
        correctIndex: 1,
        explanation: 'Wrap with COALESCE(SUM(amount), 0) when 0 is desired.',
      },
      {
        prompt: 'Which PostgreSQL syntax cleanly counts conditional subsets inside one GROUP BY?',
        options: [
          'COUNT(t.id) FILTER (WHERE t.status = \'done\')',
          'COUNT(t.id) IF (t.status = \'done\')',
          'COUNT_IF(t.status = \'done\')',
          'WHERE COUNT(t.id) > 0',
        ],
        correctIndex: 0,
        explanation: 'PostgreSQL supports standard SQL FILTER (WHERE ...) on aggregates.',
      },
      {
        prompt: 'Why is filtering non-aggregated conditions in WHERE faster than HAVING?',
        options: [
          'WHERE discards rows before grouping/hashing work happens',
          'HAVING cannot compare strings',
          'WHERE bypasses locks',
          'HAVING disables indexes on SELECT',
        ],
        correctIndex: 0,
        explanation: 'Reducing input rows early minimizes memory and CPU during GROUP BY.',
      },
    ],
  },
  {
    id: 'sql-joins',
    title: 'Joins & Anti-Joins',
    prereqs: ['sql-aggregation'],
    objectives: [
      'Choose INNER JOIN, LEFT JOIN, and self-joins accurately without accidental fan-out',
      'Spot the LEFT JOIN + WHERE right.col = ... trap that silently converts LEFT JOIN into INNER JOIN',
    ],
    markdown: `Joins combine rows across normalized tables via foreign keys. **\`INNER JOIN\`** returns matched pairs; **\`LEFT JOIN\`** preserves all rows from the left table and fills unmatched right columns with \`NULL\`.\n\n**Critical rule**: Place filters on the nullable right table inside the \`ON\` clause (e.g. \`LEFT JOIN tasks t ON t.project_id = p.id AND t.status = 'open'\`), NOT in \`WHERE t.status = 'open'\`, because \`WHERE\` rejects \`NULL\` right rows and silently turns your \`LEFT JOIN\` into an \`INNER JOIN\`.`,
    sqlCode: `SELECT o.id, o.name
FROM organizations o
LEFT JOIN invoices i ON i.org_id = o.id
WHERE i.id IS NULL
ORDER BY o.id;`,
    explanation: 'Anti-join pattern finding organizations with zero invoices.',
    tradeoffs: 'Joining two one-to-many child tables to the same parent simultaneously causes a multiplicative Cartesian fan-out; aggregate first in CTEs before joining.',
    mermaid: `flowchart LR
  L["Left Table"] --> J{"Match on ON condition?"}
  J -- Yes --> M["Combined row"]
  J -- No (LEFT JOIN) --> N["Left row + NULLs"]`,
    diagramDesc: 'LEFT JOIN branching between matched rows and NULL-padded preserved left rows.',
    pitfalls: [
      'Putting a filter on the right table in WHERE instead of ON during a LEFT JOIN.',
      'Joining projects -> tasks AND projects -> invoices in one query before aggregating, multiplying counts.',
    ],
    qa: [
      {
        question: 'How do you prevent multiplicative row explosion when aggregating two child tables of an organization?',
        answer: 'Aggregate each child table separately by org_id inside CTEs or subqueries, then LEFT JOIN those 1:1 summaries to organizations.',
      },
    ],
    mcqs: [
      {
        prompt: 'What happens if you write LEFT JOIN tasks t ON t.project_id = p.id WHERE t.status = \'open\'?',
        options: [
          'Projects with no tasks are kept with NULL status',
          'The WHERE filter rejects NULL rows, converting it effectively to an INNER JOIN',
          'PostgreSQL throws a syntax error',
          'Duplicates are removed',
        ],
        correctIndex: 1,
        explanation: 'Put t.status = \'open\' inside the ON clause to preserve zero-match projects.',
      },
      {
        prompt: 'Which join pattern finds rows in A with NO matching row in B?',
        options: ['CROSS JOIN', 'LEFT JOIN B ... WHERE B.id IS NULL (or NOT EXISTS)', 'INNER JOIN', 'FULL JOIN'],
        correctIndex: 1,
        explanation: 'Anti-joins retain unmatched left rows where the right key is NULL.',
      },
      {
        prompt: 'Which join returns every combination of rows from A and B?',
        options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'],
        correctIndex: 2,
        explanation: 'CROSS JOIN produces the Cartesian product |A| * |B|.',
      },
      {
        prompt: 'When joining tasks to itself via parent_id = id, what is that called?',
        options: ['Cross join', 'Self join', 'Natural join', 'Anti-join'],
        correctIndex: 1,
        explanation: 'A table joined to another alias of itself resolves parent-child references.',
      },
      {
        prompt: 'Why avoid NATURAL JOIN in production SQL?',
        options: [
          'It is slower than CROSS JOIN',
          'Adding a column with the same name later silently changes join conditions',
          'PostgreSQL does not support it',
          'It requires indexes on all columns',
        ],
        correctIndex: 1,
        explanation: 'Explicit ON clauses prevent silent schema-evolution bugs.',
      },
    ],
  },
  {
    id: 'sql-subqueries-and-ctes',
    title: 'Subqueries & CTEs',
    prereqs: ['sql-joins'],
    objectives: [
      'Write readable multi-step queries using WITH CTEs',
      'Prefer NOT EXISTS over NOT IN when nullable columns could appear',
    ],
    markdown: `Common Table Expressions (**\`WITH\`**) break complex queries into named, readable stages. In PostgreSQL 12+, non-recursive CTEs are inlined by default unless marked \`MATERIALIZED\`.\n\n**\`NOT IN\` NULL hazard**: If a subquery returns even a single \`NULL\`, \`x NOT IN (1, 2, NULL)\` evaluates to \`UNKNOWN\` for every row and returns **zero rows**. Always prefer **\`NOT EXISTS\`** for anti-joins.`,
    sqlCode: `WITH task_counts AS (
  SELECT project_id, COUNT(*) AS cnt
  FROM tasks
  GROUP BY project_id
),
avg_count AS (
  SELECT AVG(cnt) AS avg_cnt FROM task_counts
)
SELECT p.id, p.name, tc.cnt
FROM projects p
JOIN task_counts tc ON tc.project_id = p.id
CROSS JOIN avg_count ac
WHERE tc.cnt > ac.avg_cnt;`,
    explanation: 'Two CTEs separate per-project counts from the global average threshold.',
    tradeoffs: 'EXISTS short-circuits on the first match and handles NULLs safely; IN/NOT IN can fail silently on NULLs.',
    mermaid: `flowchart LR
  C1["CTE 1: task_counts"] --> C2["CTE 2: avg_count"] --> Q["Final SELECT"]`,
    diagramDesc: 'Pipeline of named CTE blocks feeding the final SELECT.',
    pitfalls: [
      'Using NOT IN (SELECT nullable_col FROM ...) which returns 0 rows if any NULL exists.',
      'Correlated subqueries in SELECT executed row-by-row when a JOIN or CTE aggregate is cleaner.',
    ],
    qa: [
      {
        question: 'Why is NOT EXISTS safer than NOT IN in SQL?',
        answer: 'NOT IN returns UNKNOWN if the subquery produces any NULL, yielding an empty result set; NOT EXISTS tests row presence booleanly.',
      },
    ],
    mcqs: [
      {
        prompt: 'What does `5 NOT IN (1, 2, NULL)` evaluate to in SQL?',
        options: ['TRUE', 'FALSE', 'UNKNOWN (row filtered out)', 'Throws error'],
        correctIndex: 2,
        explanation: '5 <> 1 AND 5 <> 2 AND 5 <> NULL -> TRUE AND TRUE AND UNKNOWN = UNKNOWN.',
      },
      {
        prompt: 'Which construct stops scanning as soon as one matching row is found?',
        options: ['EXISTS', 'COUNT(*) > 0', 'DISTINCT', 'ORDER BY'],
        correctIndex: 0,
        explanation: 'EXISTS uses a semi-join that short-circuits on the first match.',
      },
      {
        prompt: 'In PostgreSQL 12+, how are non-recursive CTEs optimized by default?',
        options: [
          'Always materialized to disk',
          'Inlined into the main query plan unless MATERIALIZED is specified',
          'Cached globally across users',
          'Converted to triggers',
        ],
        correctIndex: 1,
        explanation: 'PostgreSQL 12+ allows the planner to push predicates into non-materialized CTEs.',
      },
      {
        prompt: 'Which double-negation pattern expresses relational division ("users assigned to EVERY task of project P")?',
        options: ['Double NOT EXISTS', 'CROSS JOIN', 'RIGHT JOIN', 'GROUP BY HAVING MIN'],
        correctIndex: 0,
        explanation: 'There does not exist a task of P that does not have this user assigned.',
      },
      {
        prompt: 'What is a correlated subquery?',
        options: [
          'A subquery referencing columns from the outer query row',
          'A subquery with two tables',
          'A subquery returning JSON',
          'A materialized view',
        ],
        correctIndex: 0,
        explanation: 'Correlated subqueries depend on values from the outer query.',
      },
    ],
  },
  {
    id: 'sql-window-functions',
    title: 'Window Functions',
    prereqs: ['sql-subqueries-and-ctes'],
    objectives: [
      'Rank rows with ROW_NUMBER, RANK, DENSE_RANK and compare LAG/LEAD neighbors',
      'Understand default window framing (RANGE UNBOUNDED PRECEDING) vs ROWS frame',
    ],
    markdown: `Window functions compute across related rows (**\`OVER (PARTITION BY ... ORDER BY ...)\`**) **without collapsing** rows like \`GROUP BY\` does. They execute after \`WHERE\`, \`GROUP BY\`, and \`HAVING\`, so filter on window ranks by wrapping them in a CTE.\n\nKnow the subtle framing default: when \`ORDER BY\` is present without an explicit frame, PostgreSQL defaults to \`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`, which groups peer ties together in running sums—use \`ROWS BETWEEN ...\` when row-by-row sliding windows are intended.`,
    sqlCode: `WITH ranked AS (
  SELECT id, org_id, amount,
         DENSE_RANK() OVER (PARTITION BY org_id ORDER BY amount DESC) AS rnk
  FROM invoices
)
SELECT id, org_id, amount, rnk
FROM ranked
WHERE rnk <= 3
ORDER BY org_id, rnk, id;`,
    explanation: 'Returns the top 3 invoice amounts per organization using DENSE_RANK.',
    tradeoffs: 'ROW_NUMBER assigns unique sequence numbers (1,2,3); RANK leaves gaps on ties (1,1,3); DENSE_RANK preserves consecutive ranks (1,1,2).',
    mermaid: `flowchart LR
  P["PARTITION BY org_id"] --> O["ORDER BY amount DESC"] --> W["RANK / LAG / SUM OVER"] --> F["Outer CTE filter"]`,
    diagramDesc: 'Window partition, ordering, frame evaluation, and outer CTE filtering.',
    pitfalls: [
      'Trying to use `WHERE ROW_NUMBER() OVER (...) <= 3` directly (window functions cannot appear in WHERE).',
      'Forgetting `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` for a 7-row moving average.',
    ],
    qa: [
      {
        question: 'Difference between RANK() and DENSE_RANK() on values [100, 100, 80]?',
        answer: 'RANK produces [1, 1, 3]; DENSE_RANK produces [1, 1, 2].',
      },
    ],
    mcqs: [
      {
        prompt: 'Why cannot you filter `WHERE RANK() OVER (...) = 1` in the same SELECT query?',
        options: [
          'WHERE executes before window functions are evaluated',
          'RANK() returns text',
          'PostgreSQL disables WHERE with OVER',
          'Window functions require HAVING',
        ],
        correctIndex: 0,
        explanation: 'Wrap the window computation in a CTE or subquery, then filter in the outer WHERE.',
      },
      {
        prompt: 'What ranks do [500, 500, 400] get from DENSE_RANK() ORDER BY val DESC?',
        options: ['1, 2, 3', '1, 1, 3', '1, 1, 2', '2, 2, 1'],
        correctIndex: 2,
        explanation: 'DENSE_RANK assigns no gaps after ties.',
      },
      {
        prompt: 'Which window function reads the previous row in the same partition?',
        options: ['LEAD()', 'LAG()', 'FIRST_VALUE()', 'NTILE()'],
        correctIndex: 1,
        explanation: 'LAG(expr, 1) accesses the preceding row; LEAD() accesses the following row.',
      },
      {
        prompt: 'To compute a 7-row moving average including current and 6 prior rows, which frame is accurate?',
        options: [
          'ROWS BETWEEN 6 PRECEDING AND CURRENT ROW',
          'RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW',
          'ROWS BETWEEN 7 PRECEDING AND 7 FOLLOWING',
          'GROUP BY 7',
        ],
        correctIndex: 0,
        explanation: 'ROWS counts physical rows; 6 preceding + current = 7 rows.',
      },
      {
        prompt: 'What happens to row count after adding `SUM(amount) OVER (PARTITION BY org_id)`?',
        options: [
          'Collapses to one row per org',
          'Preserves original row count',
          'Doubles rows',
          'Removes NULLs',
        ],
        correctIndex: 1,
        explanation: 'Window functions keep every detail row intact.',
      },
    ],
  },
  {
    id: 'sql-dates-and-analytics',
    title: 'Dates, Timezones & Analytics',
    prereqs: ['sql-window-functions'],
    objectives: [
      'Generate contiguous date series with generate_series and LEFT JOIN missing-day counts',
      'Compute durations, percentiles (percentile_cont), and period-over-period deltas cleanly',
    ],
    markdown: `In PostgreSQL, store instants as **\`TIMESTAMPTZ\`** and calendar dates as **\`DATE\`**. Use \`DATE_TRUNC('month', ts)\` for monthly cohorts, \`EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600.0\` for resolution hours, and \`generate_series(start_date, end_date, INTERVAL '1 day')\` + \`LEFT JOIN\` so days with zero events appear as \`0\` instead of vanishing from time-series charts.\n\nFor skewed latency or resolution distributions, use ordered-set aggregate \`PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration)\` for true medians.`,
    sqlCode: `WITH days AS (
  SELECT gs::date AS day
  FROM generate_series(DATE '2027-02-12', DATE '2027-02-18', INTERVAL '1 day') AS gs
)
SELECT d.day, COUNT(t.id) AS tickets_created
FROM days d
LEFT JOIN tickets t ON t.created_at::date = d.day
GROUP BY d.day
ORDER BY d.day;`,
    explanation: 'Guarantees every day in the 7-day window appears even when zero tickets were created.',
    tradeoffs: 'Averages are distorted by extreme outliers; medians (`percentile_cont(0.5)`) give resilient SLA signals.',
    mermaid: `flowchart LR
  G["generate_series calendar"] --> L["LEFT JOIN events"] --> C["COALESCE / COUNT"]`,
    diagramDesc: 'Calendar spine generated via generate_series left-joined to sparse event rows.',
    pitfalls: [
      'Using TIMESTAMP WITHOUT TIME ZONE for UTC instants and mixing client offsets.',
      'Assuming sparse GROUP BY dates include zero-activity days.',
    ],
    qa: [
      {
        question: 'Why use generate_series for daily metrics?',
        answer: 'SQL GROUP BY only emits keys present in the table; a generated date spine ensures missing days report 0.',
      },
    ],
    mcqs: [
      {
        prompt: 'How do you include zero-activity calendar days in a PostgreSQL daily report?',
        options: [
          'GROUP BY date alone',
          'LEFT JOIN events onto a generate_series() date spine',
          'Use DISTINCT',
          'Use HAVING COUNT(*) = 0',
        ],
        correctIndex: 1,
        explanation: 'generate_series emits every calendar date so LEFT JOIN preserves 0 counts.',
      },
      {
        prompt: 'Which PostgreSQL type stores an unambiguous UTC instant rendered in session timezone?',
        options: ['DATE', 'TIME', 'TIMESTAMPTZ', 'TEXT'],
        correctIndex: 2,
        explanation: 'TIMESTAMPTZ stores instant values cleanly across time zones.',
      },
      {
        prompt: 'How do you compute the median ticket resolution duration in PostgreSQL?',
        options: [
          'AVG(duration)',
          'MEDIAN(duration)',
          'PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration)',
          'MODE() WITHIN GROUP (ORDER BY duration)',
        ],
        correctIndex: 2,
        explanation: 'PostgreSQL implements median via the ordered-set percentile_cont(0.5) aggregate.',
      },
      {
        prompt: 'What does DATE_TRUNC(\'quarter\', DATE \'2027-02-15\') return?',
        options: ['2027-01-01', '2027-02-01', '2027-03-31', '2027-04-01'],
        correctIndex: 0,
        explanation: 'February belongs to Q1 starting 2027-01-01.',
      },
      {
        prompt: 'How do you compute month-over-month revenue change cleanly?',
        options: [
          'Monthly CTE + LAG(revenue) OVER (ORDER BY month)',
          'SELF JOIN on exact date',
          'CROSS JOIN',
          'COUNT(*)',
        ],
        correctIndex: 0,
        explanation: 'Aggregate by month first, then use LAG() over ordered months.',
      },
    ],
  },
  {
    id: 'sql-data-quality-and-transactions',
    title: 'Data Quality, UPSERT & Transactions',
    prereqs: ['sql-dates-and-analytics'],
    objectives: [
      'Detect anomalies (duplicates, orphans, invalid states) with diagnostic queries',
      'Use BEGIN/COMMIT/ROLLBACK, ON CONFLICT UPSERT, and SELECT ... FOR UPDATE safely',
    ],
    markdown: `Transactional integrity guarantees multi-step mutations succeed together or roll back cleanly (**ACID**). Use \`BEGIN; ... COMMIT;\` when updating a task status and inserting its \`audit_events\` record atomically.\n\nUse **\`INSERT ... ON CONFLICT (org_id, email) DO UPDATE\`** for idempotent upserts, and **\`SELECT ... FOR UPDATE\`** inside a transaction when two concurrent workers could race to pay or mutate the same invoice row.`,
    sqlCode: `BEGIN;
UPDATE tasks
SET status = 'done', completed_at = NOW()
WHERE id = 102 AND status <> 'done';

INSERT INTO audit_events (id, task_id, actor_id, created_at, action)
VALUES (499, 102, 2, NOW(), 'completed');
COMMIT;`,
    explanation: 'Atomically updates task state and appends an audit trail entry inside one transaction.',
    tradeoffs: 'Pessimistic row locks (`FOR UPDATE`) prevent lost updates under contention but hold locks until COMMIT/ROLLBACK; keep transactions short.',
    mermaid: `flowchart LR
  B["BEGIN"] --> U["UPDATE + INSERT"] --> C{"All constraints valid?"}
  C -- Yes --> CM["COMMIT"]
  C -- No --> RB["ROLLBACK"]`,
    diagramDesc: 'Atomic transaction flow committing on success or rolling back on failure.',
    pitfalls: [
      'Running DELETE/UPDATE without first running a SELECT preview with the same WHERE predicate.',
      'Checking balance/status in app code without SELECT ... FOR UPDATE, causing race conditions.',
    ],
    qa: [
      {
        question: 'What happens to changes after a constraint error inside an explicit PostgreSQL transaction?',
        answer: 'The transaction enters an aborted state until ROLLBACK is issued, discarding all uncommitted writes in that transaction.',
      },
    ],
    mcqs: [
      {
        prompt: 'Which PostgreSQL clause implements atomic UPSERT on a unique constraint?',
        options: ['MERGE OR REPLACE', 'ON CONFLICT (...) DO UPDATE', 'IF EXISTS UPDATE', 'TRY INSERT'],
        correctIndex: 1,
        explanation: 'PostgreSQL supports INSERT ... ON CONFLICT ... DO UPDATE / DO NOTHING.',
      },
      {
        prompt: 'Why use SELECT ... FOR UPDATE inside a payment transaction?',
        options: [
          'To skip foreign key checks',
          'To lock the selected row until COMMIT/ROLLBACK and prevent concurrent double-processing',
          'To speed up sequential scans',
          'To automatically commit',
        ],
        correctIndex: 1,
        explanation: 'FOR UPDATE acquires a row-level exclusive lock until transaction end.',
      },
      {
        prompt: 'What happens in PostgreSQL if a statement fails inside BEGIN ... COMMIT?',
        options: [
          'Previous statements remain committed',
          'The transaction enters aborted state and requires ROLLBACK',
          'PostgreSQL retries automatically',
          'Only the last column is nulled',
        ],
        correctIndex: 1,
        explanation: 'Atomicity ensures partial transactional writes are rolled back.',
      },
      {
        prompt: 'Which query finds duplicate (org_id, email) pairs in users?',
        options: [
          'GROUP BY org_id, LOWER(email) HAVING COUNT(*) > 1',
          'SELECT DISTINCT email',
          'ORDER BY email',
          'WHERE email IS NULL',
        ],
        correctIndex: 0,
        explanation: 'Grouping normalized email + org_id with HAVING COUNT(*) > 1 exposes duplicates.',
      },
      {
        prompt: 'Before deleting orphan rows manually, what is best practice?',
        options: [
          'Disable constraints',
          'Preview exact rows with SELECT inside the same transaction or before DELETE',
          'Run TRUNCATE',
          'Drop indexes',
        ],
        correctIndex: 1,
        explanation: 'Always verify the affected row set before executing DELETE.',
      },
    ],
  },
  {
    id: 'sql-indexes-and-performance',
    title: 'Indexes & Query Plans',
    prereqs: ['sql-data-quality-and-transactions'],
    objectives: [
      'Design composite, partial, functional, and covering (INCLUDE) B-tree indexes',
      'Read EXPLAIN ANALYZE outputs and replace OFFSET with keyset pagination',
    ],
    markdown: `A B-tree index on \`(a, b)\` accelerates lookups on \`a\` or \`(a, b)\` (leftmost prefix rule), but **cannot** efficiently jump straight to \`b\` alone. Use **partial indexes** (\`CREATE INDEX ... ON invoices(org_id) WHERE status = 'unpaid'\`) to keep indexes compact and fast for hot subsets.\n\nFor deep pagination, \`OFFSET 10000\` still scans and discards 10,000 rows; **keyset pagination** (\`WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20\`) stays **O(log n)** at any depth.`,
    sqlCode: `CREATE INDEX idx_tasks_project_status
  ON tasks (project_id, status);

CREATE INDEX idx_invoices_unpaid_org
  ON invoices (org_id, issue_date)
  WHERE status IN ('unpaid', 'overdue');

EXPLAIN ANALYZE
SELECT id, title FROM tasks WHERE project_id = 1 AND status = 'open';`,
    explanation: 'Composite and partial indexes tailored to common tenant filters.',
    tradeoffs: 'Every index speeds up reads matching its prefix while adding write amplification on INSERT/UPDATE/DELETE.',
    mermaid: `flowchart LR
  Q["Query Predicate"] --> P{"Matches index leftmost prefix & selective?"}
  P -- Yes --> I["Index / Index-Only Scan"]
  P -- No --> S["Sequential Scan"]`,
    diagramDesc: 'Planner decision between Index Scan and Sequential Scan based on selectivity and prefix.',
    pitfalls: [
      'Putting low-cardinality boolean or leading wildcard LIKE `%foo` and expecting B-tree index use.',
      'Measuring only EXPLAIN without ANALYZE (which hides actual row counts and timing).',
    ],
    qa: [
      {
        question: 'Why does PostgreSQL sometimes choose a Sequential Scan even when an index exists?',
        answer: 'For tiny tables or queries returning a large fraction of rows (>10–20%), reading pages sequentially is faster than random index + heap page hops.',
      },
    ],
    mcqs: [
      {
        prompt: 'Given index (project_id, status), which filter CANNOT use the index leftmost prefix?',
        options: [
          "WHERE project_id = 1 AND status = 'open'",
          'WHERE project_id = 1',
          "WHERE status = 'open'",
          'WHERE project_id IN (1, 2)',
        ],
        correctIndex: 2,
        explanation: 'Filtering only on the trailing column `status` skips the leftmost `project_id` ordering.',
      },
      {
        prompt: 'Why does keyset pagination beat OFFSET on deep pages?',
        options: [
          'It avoids scanning and discarding thousands of skipped rows',
          'It sorts without ORDER BY',
          'It disables ACID',
          'It runs in a browser worker',
        ],
        correctIndex: 0,
        explanation: 'Tuple comparison jumps directly via the index to the cursor position.',
      },
      {
        prompt: 'What does `INCLUDE (title)` add to a PostgreSQL index?',
        options: [
          'Enforces uniqueness on title',
          'Stores non-key payload columns to enable Index-Only Scans',
          'Compresses the table',
          'Creates a foreign key',
        ],
        correctIndex: 1,
        explanation: 'Covering columns allow PostgreSQL to answer queries from the index without heap fetches (when visibility map allows).',
      },
      {
        prompt: 'When is a partial index `WHERE status = \'unpaid\'` ideal?',
        options: [
          'When 99% of rows are unpaid',
          'When queries frequently target a small active subset like unpaid/overdue invoices',
          'When the table has no primary key',
          'For full-text search',
        ],
        correctIndex: 1,
        explanation: 'Smaller index size fits in RAM and reduces write overhead for paid rows.',
      },
      {
        prompt: 'Why does `WHERE email LIKE \'%@example.com\'` normally ignore a standard B-tree index?',
        options: [
          'Leading wildcard prevents prefix range lookup in sorted B-tree order',
          'B-tree cannot index TEXT',
          'LIKE is deprecated',
          'Indexes only work with INT',
        ],
        correctIndex: 0,
        explanation: 'Standard B-trees sort from the start of the string (left-to-right), not the suffix.',
      },
    ],
  },
  {
    id: 'sql-advanced-reporting',
    title: 'Advanced Reporting, Views & Recursive CTEs',
    prereqs: ['sql-indexes-and-performance'],
    objectives: [
      'Build pivoted reports, GROUPING SETS, UNION/INTERSECT, and JSON aggregations',
      'Traverse parent-child hierarchies with WITH RECURSIVE and cycle guards',
    ],
    markdown: `PostgreSQL excels at rich reporting inside SQL: \`GROUPING SETS\` computes multiple subtotal granularities in a single scan, \`json_agg(... ORDER BY ...)\` emits structured nested payloads, and **\`WITH RECURSIVE\`** walks tree structures like \`tasks.parent_id\`.\n\nAlways include a path array + \`NOT (t.id = ANY(path))\` (or PostgreSQL 14+ \`CYCLE\` clause) in recursive CTEs so bad cyclic data never causes infinite recursion.`,
    sqlCode: `WITH RECURSIVE tree AS (
  SELECT id, parent_id, title, 0 AS depth, ARRAY[id] AS path
  FROM tasks WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.parent_id, c.title, p.depth + 1, p.path || c.id
  FROM tasks c
  JOIN tree p ON c.parent_id = p.id
  WHERE NOT (c.id = ANY(p.path))
)
SELECT id, parent_id, title, depth, path FROM tree ORDER BY path;`,
    explanation: 'Walks task subtasks recursively while guarding against cyclic parent pointers.',
    tradeoffs: 'Views compute dynamically on read; Materialized Views cache snapshots for expensive dashboards and update on `REFRESH MATERIALIZED VIEW`.',
    mermaid: `flowchart TD
  A["Anchor (parent_id IS NULL)"] --> R["Recursive step JOIN parent"]
  R --> G{"id already in path?"}
  G -- No --> R
  G -- Yes --> S["Stop branch (cycle guard)"]`,
    diagramDesc: 'Recursive CTE hierarchy traversal with array cycle detection.',
    pitfalls: [
      'Omitting cycle guards in recursive CTEs on self-referencing tables.',
      'Confusing UNION (deduplicates with sort/hash) with UNION ALL (fast append).',
    ],
    qa: [
      {
        question: 'When should you choose a Materialized View over a regular View?',
        answer: 'When the underlying multi-table aggregation is expensive and slightly stale cached snapshots (refreshed periodically) are acceptable.',
      },
    ],
    mcqs: [
      {
        prompt: 'What prevents infinite loops in a WITH RECURSIVE traversal of cyclic parent_id data?',
        options: [
          'ORDER BY id',
          'Tracking visited IDs in a path array and checking NOT (id = ANY(path))',
          'Using DISTINCT in anchor',
          'Adding a LIMIT 1',
        ],
        correctIndex: 1,
        explanation: 'Checking membership in the ancestor path array stops traversal upon revisiting a node.',
      },
      {
        prompt: 'What is the difference between UNION and UNION ALL?',
        options: [
          'UNION deduplicates rows across sets; UNION ALL keeps all rows without deduplication overhead',
          'UNION ALL sorts rows automatically',
          'UNION only works on two columns',
          'No difference',
        ],
        correctIndex: 0,
        explanation: 'Prefer UNION ALL whenever inputs are known disjoint or duplicates should stay.',
      },
      {
        prompt: 'Which clause produces both per-status totals and a grand total in one table scan?',
        options: ['GROUPING SETS ((status), ())', 'PARTITION BY', 'DISTINCT ON', 'INTERSECT'],
        correctIndex: 0,
        explanation: 'GROUPING SETS computes specified groupings cleanly in one pass.',
      },
      {
        prompt: 'Unlike a regular VIEW, what does a MATERIALIZED VIEW store?',
        options: [
          'Only the query string',
          'The persisted query result rows on disk until refreshed',
          'Only column names',
          'Trigger history',
        ],
        correctIndex: 1,
        explanation: 'Materialized views store computed rows and require REFRESH MATERIALIZED VIEW to update.',
      },
      {
        prompt: 'How do you keep stable element order inside json_agg()?',
        options: [
          'json_agg(row ORDER BY col)',
          'ORDER BY after GROUP BY',
          'Cannot order json_agg',
          'Use DISTINCT',
        ],
        correctIndex: 0,
        explanation: 'PostgreSQL allows ORDER BY directly inside aggregate arguments.',
      },
    ],
  },
  {
    id: 'sql-interview-challenges',
    title: 'SQL Interview Patterns & Multi-Tenant Design',
    prereqs: ['sql-advanced-reporting'],
    objectives: [
      'Solve islands-and-gaps consecutive-day streaks using date - ROW_NUMBER() grouping',
      'Design tenant-scoped analytics queries and composite indexes (org_id first)',
    ],
    markdown: `Senior SQL rounds combine multiple primitives:\n- **Consecutive streak (Islands & Gaps)**: Subtract \`ROW_NUMBER() OVER (PARTITION BY user ORDER BY active_date)::int\` from \`active_date\`. Consecutive days yield the **identical anchor date**, letting you \`GROUP BY\` the anchor to count streak lengths!\n- **Multi-tenant indexing**: Put \`org_id\` first in composite indexes (\`(org_id, status, due_date)\`) so tenant queries stay strictly isolated and fast.`,
    sqlCode: `WITH distinct_days AS (
  SELECT DISTINCT org_id, signup_at::date AS d
  FROM users
),
islands AS (
  SELECT org_id, d,
         d - (ROW_NUMBER() OVER (PARTITION BY org_id ORDER BY d))::int AS grp
  FROM distinct_days
)
SELECT org_id, MIN(d) AS start_day, MAX(d) AS end_day, COUNT(*) AS streak_len
FROM islands
GROUP BY org_id, grp
HAVING COUNT(*) >= 3;`,
    explanation: 'Classic Islands-and-Gaps pattern detecting 3+ consecutive calendar signup days per organization.',
    tradeoffs: 'Deduplicate dates BEFORE assigning ROW_NUMBER(), otherwise multiple events on the same day shift the row offset and split a valid streak.',
    mermaid: `flowchart LR
  D["DISTINCT (entity, date)"] --> R["grp = date - ROW_NUMBER()"] --> G["GROUP BY entity, grp"]`,
    diagramDesc: 'Islands and gaps streak detection pipeline.',
    pitfalls: [
      'Forgetting DISTINCT before applying ROW_NUMBER() in consecutive-day problems.',
      'Putting org_id second in composite indexes for multi-tenant SaaS tables.',
    ],
    qa: [
      {
        question: 'Why must org_id usually lead composite indexes in multi-tenant SaaS schemas?',
        answer: 'Virtually every API query scopes by tenant (`WHERE org_id = $1 ...`); leading with org_id narrows the B-tree search directly to that tenant slice.',
      },
    ],
    mcqs: [
      {
        prompt: 'In the Islands & Gaps streak trick (`d - ROW_NUMBER()`), why must duplicate dates per user be removed first?',
        options: [
          'Two rows on the same day increment ROW_NUMBER while d stays constant, breaking the constant difference',
          'ROW_NUMBER crashes on duplicate dates',
          'DISTINCT sorts descending',
          'PostgreSQL requires primary keys',
        ],
        correctIndex: 0,
        explanation: 'Distinct dates ensure consecutive days increment both d and ROW_NUMBER by +1.',
      },
      {
        prompt: 'Which composite index best serves `WHERE org_id = $1 AND status = $2 ORDER BY created_at DESC`?',
        options: [
          '(status, created_at)',
          '(org_id, status, created_at DESC)',
          '(created_at, org_id)',
          '(id, status)',
        ],
        correctIndex: 1,
        explanation: 'Equality columns (org_id, status) lead, followed by the sort column created_at DESC.',
      },
      {
        prompt: 'How do you compare each user ticket count against their organization median?',
        options: [
          'Aggregate counts per user in CTE1, compute org median via percentile_cont in CTE2, then join on org_id',
          'Use a single GROUP BY without CTEs',
          'Use CROSS JOIN only',
          'Sort by id',
        ],
        correctIndex: 0,
        explanation: 'Separating user aggregation and org-level median prevents mixing aggregation levels.',
      },
      {
        prompt: 'What does `NULLIF(total, 0)` prevent in ratio calculations?',
        options: [
          'Integer truncation',
          'Division by zero errors (returning NULL instead)',
          'Slow sorting',
          'Duplicate keys',
        ],
        correctIndex: 1,
        explanation: 'Dividing by NULLIF(denom, 0) yields NULL cleanly instead of crashing.',
      },
      {
        prompt: 'In PostgreSQL, why cast numerator `1.0 * done_count / NULLIF(total, 0)`?',
        options: [
          'Integer / integer performs truncating integer division',
          'PostgreSQL forbids dividing two integers',
          'It creates an index',
          'It converts NULL to 1',
        ],
        correctIndex: 0,
        explanation: 'Multiplying by 1.0 or ::numeric preserves fractional ratios.',
      },
    ],
  },
];

export const SQL_MODULE_LESSONS: LessonDocument[] = SQL_SPECS.map((spec) => ({
  id: spec.id,
  version: '1.0.0',
  kind: 'sql_module',
  title: spec.title,
  prerequisites: spec.prereqs,
  learningObjectives: spec.objectives,
  sections: [{ heading: 'PostgreSQL Concepts & Mechanics', bodyMarkdown: spec.markdown }],
  workedExamples: [
    {
      title: `${spec.title} — Reference PostgreSQL Query`,
      language: 'sql',
      code: spec.sqlCode,
      explanation: spec.explanation,
    },
  ],
  complexityOrTradeoffs: spec.tradeoffs,
  diagram: {
    mermaid: spec.mermaid,
    accessibleDescription: spec.diagramDesc,
  },
  pitfalls: spec.pitfalls,
  interviewQA: spec.qa,
  recallQuestions: spec.mcqs.map((q, idx) => ({
    id: `${spec.id}-q${idx + 1}`,
    ...q,
  })),
  exercises: [
    'Open Practice -> SQL Scratchpad and execute the reference query against the synthetic Ascend PostgreSQL schema.',
  ],
  references: [
    {
      title: 'PostgreSQL SQL Tutorial',
      url: 'https://www.postgresql.org/docs/current/tutorial-sql.html',
    },
  ],
}));
