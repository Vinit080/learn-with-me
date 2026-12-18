import type { SqlExerciseVerification } from '@/domain/types/lesson';

/**
 * Reviewed PostgreSQL DDL and deterministic synthetic seed data
 * derived from the canonical `sql_schema` sheet (7 tables, 39 columns).
 * Never stores personal or live database credentials.
 */
export const POSTGRES_SEED_DDL_AND_DATA = `
DROP TABLE IF EXISTS audit_events CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS tickets CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

CREATE TABLE organizations (
  id BIGINT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE users (
  id BIGINT PRIMARY KEY,
  org_id BIGINT NOT NULL REFERENCES organizations(id),
  email TEXT NOT NULL,
  signup_at TIMESTAMPTZ NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE projects (
  id BIGINT PRIMARY KEY,
  org_id BIGINT NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  budget NUMERIC(12,2) NOT NULL,
  start_date DATE NOT NULL
);

CREATE TABLE tasks (
  id BIGINT PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id),
  assignee_id BIGINT REFERENCES users(id),
  parent_id BIGINT REFERENCES tasks(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  due_date DATE,
  completed_at TIMESTAMPTZ
);

CREATE TABLE tickets (
  id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL,
  resolved_at TIMESTAMPTZ,
  status TEXT NOT NULL,
  priority TEXT NOT NULL
);

CREATE TABLE invoices (
  id BIGINT PRIMARY KEY,
  org_id BIGINT NOT NULL REFERENCES organizations(id),
  amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL,
  issue_date DATE NOT NULL,
  paid_at TIMESTAMPTZ
);

CREATE TABLE audit_events (
  id BIGINT PRIMARY KEY,
  task_id BIGINT REFERENCES tasks(id),
  actor_id BIGINT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL,
  action TEXT NOT NULL
);

INSERT INTO organizations (id, name) VALUES
  (1, 'Acme Cloud'),
  (2, 'Northstar Labs'),
  (3, 'Vanguard Systems'),
  (4, 'ZeroTask Org');

INSERT INTO users (id, org_id, email, signup_at, active) VALUES
  (1, 1, 'ananya@example.com', '2027-01-05T09:15:00+05:30', TRUE),
  (2, 1, 'rohan@example.com', '2027-01-06T11:30:00+05:30', TRUE),
  (3, 1, 'meera@acme.io', '2027-01-07T14:00:00+05:30', FALSE),
  (4, 2, 'kabir@example.com', '2027-01-12T10:00:00+05:30', TRUE),
  (5, 2, 'diya@northstar.dev', '2027-02-02T16:20:00+05:30', TRUE),
  (6, 2, 'arjun@example.com', '2027-02-03T12:10:00+05:30', TRUE),
  (7, 3, 'tara@vanguard.in', '2027-02-14T08:45:00+05:30', TRUE),
  (8, 3, 'neel@example.com', '2026-12-22T18:00:00+05:30', FALSE),
  (9, 1, 'sana@example.com', '2027-01-08T09:00:00+05:30', TRUE),
  (10, 4, 'idle@zerotask.org', '2027-01-20T10:00:00+05:30', TRUE);

INSERT INTO projects (id, org_id, name, status, budget, start_date) VALUES
  (1, 1, 'Core API Gateway', 'active', 85000.00, '2026-12-18'),
  (2, 1, 'Billing Pipeline', 'active', 62000.00, '2027-01-04'),
  (3, 2, 'SOC Alert Engine', 'planned', 42000.00, '2027-01-15'),
  (4, 2, 'Legacy Migration', 'completed', 28000.00, '2026-11-01'),
  (5, 3, 'Repo Sync Service', 'active', 95000.00, '2027-02-01'),
  (6, 3, 'Empty Sandbox Project', 'on_hold', 15000.00, '2027-02-10');

INSERT INTO tasks (id, project_id, assignee_id, parent_id, title, status, priority, due_date, completed_at) VALUES
  (101, 1, 1, NULL, 'Design auth middleware', 'done', 'high', '2026-12-20', '2026-12-19T17:00:00+05:30'),
  (102, 1, 2, 101, 'Implement JWT verifier', 'open', 'high', '2026-12-22', NULL),
  (103, 1, 9, 101, 'Add rate limit headers', 'blocked', 'high', '2026-12-24', NULL),
  (104, 1, NULL, NULL, 'Write OpenAPI schema', 'open', 'medium', '2026-12-28', NULL),
  (105, 1, 1, NULL, 'Add integration suite', 'done', 'medium', '2026-12-25', '2026-12-24T12:00:00+05:30'),
  (106, 2, 2, NULL, 'Idempotent webhook handler', 'open', 'high', '2027-01-10', NULL),
  (107, 2, 4, NULL, 'Cross-org audit check', 'blocked', 'high', '2027-01-12', NULL),
  (108, 3, 4, NULL, 'Ingest syslog stream', 'open', 'medium', '2027-01-20', NULL),
  (109, 3, 5, 108, 'Deduplicate alert keys', 'open', 'high', '2027-01-22', NULL),
  (110, 4, 6, NULL, 'Export legacy CSV', 'done', 'low', '2026-11-20', '2026-11-18T11:00:00+05:30'),
  (111, 5, 7, NULL, 'Configure GitHub OAuth', 'done', 'high', '2027-02-10', '2027-02-09T15:00:00+05:30'),
  (112, 5, NULL, 111, 'Schedule cron delta sync', 'open', 'medium', NULL, NULL);

INSERT INTO tickets (id, user_id, created_at, resolved_at, status, priority) VALUES
  (201, 1, '2027-01-05T10:00:00+05:30', '2027-01-05T14:30:00+05:30', 'resolved', 'high'),
  (202, 1, '2027-01-06T09:00:00+05:30', '2027-01-07T09:00:00+05:30', 'resolved', 'medium'),
  (203, 2, '2027-01-08T11:15:00+05:30', NULL, 'open', 'high'),
  (204, 4, '2027-01-13T16:00:00+05:30', NULL, 'blocked', 'high'),
  (205, 5, '2027-02-03T10:30:00+05:30', '2027-02-03T13:30:00+05:30', 'resolved', 'low'),
  (206, 6, '2027-02-04T09:00:00+05:30', NULL, 'open', 'medium'),
  (207, 7, '2027-02-15T12:00:00+05:30', '2027-02-15T18:00:00+05:30', 'resolved', 'high'),
  (208, 1, '2027-02-16T08:00:00+05:30', NULL, 'open', 'low'),
  (209, 2, '2027-02-17T10:00:00+05:30', '2027-02-17T12:00:00+05:30', 'open', 'medium'),
  (210, 9, '2027-01-09T15:00:00+05:30', NULL, 'blocked', 'medium');

INSERT INTO invoices (id, org_id, amount, status, issue_date, paid_at) VALUES
  (301, 1, 12500.00, 'paid', '2027-01-01', '2027-01-03T10:00:00+05:30'),
  (302, 1, 8400.00, 'paid', '2027-02-01', '2027-02-04T14:00:00+05:30'),
  (303, 1, 4500.00, 'unpaid', '2027-02-15', NULL),
  (304, 2, 19000.00, 'overdue', '2027-01-10', NULL),
  (305, 2, 7200.00, 'paid', '2027-02-05', '2027-02-06T09:30:00+05:30'),
  (306, 3, 25000.00, 'paid', '2027-02-10', '2027-02-11T16:00:00+05:30'),
  (307, 3, 9800.00, 'unpaid', '2027-02-18', NULL),
  (308, 1, 3200.00, 'paid', '2027-01-15', '2027-01-16T11:00:00+05:30');

INSERT INTO audit_events (id, task_id, actor_id, created_at, action) VALUES
  (401, 101, 1, '2026-12-19T17:00:00+05:30', 'completed'),
  (402, 102, 2, '2026-12-19T18:00:00+05:30', 'assigned'),
  (403, 105, 1, '2026-12-24T12:00:00+05:30', 'completed'),
  (404, 110, 6, '2026-11-18T11:00:00+05:30', 'completed'),
  (405, 111, 7, '2027-02-09T15:00:00+05:30', 'completed');
`;

export const SQL_EXERCISE_VERIFICATIONS: Record<string, SqlExerciseVerification> = {
  S001: {
    taskId: 'S001',
    sampleStarterSql:
      'SELECT id, org_id, email, signup_at, active\nFROM users\nWHERE active = TRUE\nORDER BY signup_at DESC;',
    verificationSql:
      'SELECT id, email, signup_at FROM users WHERE active = TRUE ORDER BY signup_at DESC;',
    explanation: 'Filter with active = TRUE and sort by signup_at DESC.',
  },
  S002: {
    taskId: 'S002',
    sampleStarterSql:
      "SELECT id, title, status, due_date\nFROM tasks\nWHERE status <> 'done'\n  AND due_date BETWEEN DATE '2026-12-18' AND DATE '2026-12-25'\nORDER BY due_date ASC;",
    verificationSql:
      "SELECT id, title, status, due_date FROM tasks WHERE status <> 'done' AND due_date BETWEEN DATE '2026-12-18' AND DATE '2026-12-25' ORDER BY due_date ASC, id ASC;",
    explanation:
      'Exclude done tasks and bound due_date within the next 7 calendar days (using plan day 2026-12-18 or CURRENT_DATE).',
  },
  S003: {
    taskId: 'S003',
    sampleStarterSql: 'SELECT DISTINCT status\nFROM projects\nORDER BY status;',
    verificationSql: 'SELECT DISTINCT status FROM projects ORDER BY status;',
    explanation: 'Use SELECT DISTINCT on projects.status.',
  },
  S004: {
    taskId: 'S004',
    sampleStarterSql:
      "SELECT id, email, signup_at\nFROM users\nWHERE signup_at >= TIMESTAMPTZ '2027-01-01T00:00:00+05:30'\n  AND signup_at < TIMESTAMPTZ '2027-02-01T00:00:00+05:30'\nORDER BY signup_at ASC;",
    verificationSql:
      "SELECT id, email FROM users WHERE signup_at >= TIMESTAMPTZ '2027-01-01T00:00:00+05:30' AND signup_at < TIMESTAMPTZ '2027-02-01T00:00:00+05:30' ORDER BY id ASC;",
    explanation: 'Prefer sargable half-open range [2027-01-01, 2027-02-01) so indexes stay usable.',
  },
  S005: {
    taskId: 'S005',
    sampleStarterSql:
      'SELECT id, name, budget\nFROM projects\nWHERE budget > 50000\nORDER BY budget DESC;',
    verificationSql:
      'SELECT id, name, budget FROM projects WHERE budget > 50000 ORDER BY budget DESC;',
    explanation: 'Compare numeric budget > 50000.',
  },
  S006: {
    taskId: 'S006',
    sampleStarterSql:
      'SELECT id, user_id, created_at, status, priority\nFROM tickets\nORDER BY created_at DESC, id DESC\nLIMIT 10;',
    verificationSql:
      'SELECT id, user_id, created_at, status, priority FROM tickets ORDER BY created_at DESC, id DESC LIMIT 10;',
    explanation: 'Tie-break created_at DESC with id DESC and limit to 10 rows.',
  },
  S007: {
    taskId: 'S007',
    sampleStarterSql:
      'SELECT id, title, status\nFROM tasks\nWHERE assignee_id IS NULL\nORDER BY id;',
    verificationSql: 'SELECT id, title FROM tasks WHERE assignee_id IS NULL ORDER BY id;',
    explanation: 'Always check NULL using IS NULL, never = NULL.',
  },
  S008: {
    taskId: 'S008',
    sampleStarterSql:
      'SELECT id, org_id, amount, status\nFROM invoices\nWHERE amount BETWEEN 1000 AND 10000\nORDER BY amount ASC;',
    verificationSql:
      'SELECT id, org_id, amount, status FROM invoices WHERE amount BETWEEN 1000 AND 10000 ORDER BY id ASC;',
    explanation: 'BETWEEN is inclusive on both endpoints in SQL.',
  },
  S009: {
    taskId: 'S009',
    sampleStarterSql:
      "SELECT id, email\nFROM users\nWHERE email ILIKE '%@example.com'\nORDER BY id;",
    verificationSql:
      "SELECT id, email FROM users WHERE email ILIKE '%@example.com' ORDER BY id;",
    explanation: 'PostgreSQL ILIKE performs case-insensitive pattern matching.',
  },
  S010: {
    taskId: 'S010',
    sampleStarterSql:
      "SELECT id, title, status, priority\nFROM tasks\nWHERE status IN ('open', 'blocked')\n  AND priority = 'high'\nORDER BY id;",
    verificationSql:
      "SELECT id, title, status, priority FROM tasks WHERE status IN ('open', 'blocked') AND priority = 'high' ORDER BY id;",
    explanation: 'Combine IN (...) with AND priority = \'high\'.',
  },
  S011: {
    taskId: 'S011',
    sampleStarterSql:
      'SELECT o.id AS org_id, o.name, COUNT(u.id) AS user_count\nFROM organizations o\nLEFT JOIN users u ON u.org_id = o.id\nGROUP BY o.id, o.name\nORDER BY o.id;',
    verificationSql:
      'SELECT o.id AS org_id, o.name, COUNT(u.id)::int AS user_count FROM organizations o LEFT JOIN users u ON u.org_id = o.id GROUP BY o.id, o.name ORDER BY o.id;',
    explanation: 'LEFT JOIN + COUNT(u.id) preserves zero-user organizations.',
  },
  S012: {
    taskId: 'S012',
    sampleStarterSql:
      "SELECT p.id, p.name, COUNT(t.id) FILTER (WHERE t.status = 'open') AS open_tasks\nFROM projects p\nLEFT JOIN tasks t ON t.project_id = p.id\nGROUP BY p.id, p.name\nORDER BY p.id;",
    verificationSql:
      "SELECT p.id, p.name, (COUNT(t.id) FILTER (WHERE t.status = 'open'))::int AS open_tasks FROM projects p LEFT JOIN tasks t ON t.project_id = p.id GROUP BY p.id, p.name ORDER BY p.id;",
    explanation: 'COUNT(...) FILTER (WHERE ...) keeps projects with zero open tasks in the result.',
  },
  S013: {
    taskId: 'S013',
    sampleStarterSql:
      'SELECT o.id, o.name, COALESCE(SUM(i.amount), 0) AS total_amount\nFROM organizations o\nLEFT JOIN invoices i ON i.org_id = o.id\nGROUP BY o.id, o.name\nORDER BY o.id;',
    verificationSql:
      'SELECT o.id, o.name, COALESCE(SUM(i.amount), 0)::numeric(12,2) AS total_amount FROM organizations o LEFT JOIN invoices i ON i.org_id = o.id GROUP BY o.id, o.name ORDER BY o.id;',
    explanation: 'Use COALESCE(SUM(...), 0) so organizations without invoices return 0 instead of NULL.',
  },
  S021: {
    taskId: 'S021',
    sampleStarterSql:
      'SELECT t.id, t.title, p.name AS project_name\nFROM tasks t\nJOIN projects p ON p.id = t.project_id\nORDER BY t.id;',
    verificationSql:
      'SELECT t.id, t.title, p.name AS project_name FROM tasks t JOIN projects p ON p.id = t.project_id ORDER BY t.id;',
    explanation: 'Inner join tasks to projects via tasks.project_id = projects.id.',
  },
  S022: {
    taskId: 'S022',
    sampleStarterSql:
      'SELECT t.id, t.title, u.email AS assignee_email\nFROM tasks t\nLEFT JOIN users u ON u.id = t.assignee_id\nORDER BY t.id;',
    verificationSql:
      'SELECT t.id, t.title, u.email AS assignee_email FROM tasks t LEFT JOIN users u ON u.id = t.assignee_id ORDER BY t.id;',
    explanation: 'LEFT JOIN preserves unassigned tasks with NULL assignee_email.',
  },
  S031: {
    taskId: 'S031',
    sampleStarterSql:
      'SELECT id, org_id, amount\nFROM invoices\nWHERE amount > (SELECT AVG(amount) FROM invoices)\nORDER BY amount DESC;',
    verificationSql:
      'SELECT id, org_id, amount FROM invoices WHERE amount > (SELECT AVG(amount) FROM invoices) ORDER BY id ASC;',
    explanation: 'Scalar subquery computes the global average invoice amount.',
  },
  S041: {
    taskId: 'S041',
    sampleStarterSql:
      'SELECT id, org_id, amount,\n       RANK() OVER (PARTITION BY org_id ORDER BY amount DESC) AS org_rank\nFROM invoices\nORDER BY org_id, org_rank, id;',
    verificationSql:
      'SELECT id, org_id, amount, RANK() OVER (PARTITION BY org_id ORDER BY amount DESC)::int AS org_rank FROM invoices ORDER BY org_id, org_rank, id;',
    explanation: 'Partition by org_id and order by amount DESC inside the window specification.',
  },
};

export function getStarterSqlForTask(taskId: string, title: string): string {
  const spec = SQL_EXERCISE_VERIFICATIONS[taskId];
  if (spec) return spec.sampleStarterSql;
  return `-- ${taskId}: ${title}\n-- Available tables: organizations, users, projects, tasks, tickets, invoices, audit_events\nSELECT *\nFROM tasks\nLIMIT 10;`;
}
