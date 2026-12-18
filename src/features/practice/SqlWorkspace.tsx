import {
  CheckCircle2,
  Database,
  Download,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  getStarterSqlForTask,
  POSTGRES_SEED_DDL_AND_DATA,
  SQL_EXERCISE_VERIFICATIONS,
} from '@/content/lessons/sqlSeedSchema';
import { updateTaskProgressStatus } from '@/db/repositories/progressRepository';
import type { PlanTask, SqlSchemaColumn, TaskProgressRecord } from '@/domain/types/plan';
import { useUiStore } from '@/stores/uiStore';

interface PGliteLike {
  exec: (sql: string) => Promise<Array<{ rows: Record<string, unknown>[]; fields: Array<{ name: string }> }>>;
  query: (sql: string) => Promise<{ rows: Record<string, unknown>[]; fields: Array<{ name: string }> }>;
  close?: () => Promise<void>;
}

interface SqlWorkspaceProps {
  planId: string;
  task: PlanTask;
  sqlSchema: SqlSchemaColumn[];
  progress: TaskProgressRecord | undefined;
  revisionOffsets: number[];
}

export function SqlWorkspace({
  planId,
  task,
  sqlSchema,
  progress,
  revisionOffsets,
}: SqlWorkspaceProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const pgRef = useRef<PGliteLike | null>(null);

  const [engineState, setEngineState] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');
  const [engineNote, setEngineNote] = useState('');
  const [sqlText, setSqlText] = useState(() =>
    getStarterSqlForTask(task.task_id, task.title),
  );
  const [resultCols, setResultCols] = useState<string[]>([]);
  const [resultRows, setResultRows] = useState<Record<string, unknown>[]>([]);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [verificationMsg, setVerificationMsg] = useState<{
    passed: boolean;
    text: string;
  } | null>(null);

  const groupedSchema = useMemo(() => {
    const map = new Map<string, SqlSchemaColumn[]>();
    for (const col of sqlSchema) {
      const list = map.get(col.table_name) ?? [];
      list.push(col);
      map.set(col.table_name, list);
    }
    return Array.from(map.entries());
  }, [sqlSchema]);

  const initOrResetScratchDb = async () => {
    setEngineState('loading');
    setSqlError(null);
    try {
      const mod = await import('@electric-sql/pglite');
      const instance = new mod.PGlite() as unknown as PGliteLike;
      await instance.exec(POSTGRES_SEED_DDL_AND_DATA);
      pgRef.current = instance;
      setEngineState('ready');
      setEngineNote('In-memory PGlite PostgreSQL scratchpad seeded with 7 synthetic tables.');
      return instance;
    } catch (err) {
      setEngineState('unavailable');
      setEngineNote(
        err instanceof Error
          ? `PGlite WASM unavailable here (${err.message}). Export DDL/seed SQL below for local PostgreSQL or DBeaver.`
          : 'PGlite unavailable; export DDL/seed SQL for local PostgreSQL.',
      );
      return null;
    }
  };

  const handleRunSql = async () => {
    setSqlError(null);
    setVerificationMsg(null);
    const dbInstance = pgRef.current ?? (await initOrResetScratchDb());
    if (!dbInstance) return;

    try {
      const execRes = await dbInstance.exec(sqlText);
      const last = execRes[execRes.length - 1];
      const cols = last?.fields.map((f) => f.name) ?? [];
      const rows = last?.rows ?? [];
      setResultCols(cols);
      setResultRows(rows);

      const spec = SQL_EXERCISE_VERIFICATIONS[task.task_id];
      if (spec?.verificationSql) {
        const expected = await dbInstance.query(spec.verificationSql);
        const normActual = JSON.stringify(rows);
        const normExpected = JSON.stringify(expected.rows);
        if (normActual === normExpected) {
          setVerificationMsg({
            passed: true,
            text: `Verified against deterministic expected rows (${rows.length} rows).`,
          });
        } else {
          setVerificationMsg({
            passed: false,
            text: `Executed (${rows.length} rows), differs from expected (${expected.rows.length} rows). Check columns/ordering.`,
          });
        }
      }
    } catch (err) {
      setSqlError(err instanceof Error ? err.message : 'SQL execution failed.');
    }
  };

  const handleExportSeedSql = () => {
    const content = `${POSTGRES_SEED_DDL_AND_DATA}\n\n-- Active Exercise (${task.task_id}): ${task.title}\n${sqlText}\n`;
    const blob = new Blob([content], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ascend-${task.task_id}-postgres.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleMarkDone = async () => {
    const isDone = progress?.status === 'completed' || progress?.status === 'revised';
    await updateTaskProgressStatus({
      planId,
      taskId: task.task_id,
      status: isDone ? 'not_started' : 'completed',
      revisionOffsets,
    });
    pushToast({
      title: isDone ? 'SQL task reverted' : 'SQL exercise completed',
      description: `${task.task_id} updated and revisions scheduled.`,
      tone: 'success',
    });
  };

  const isDone = progress?.status === 'completed' || progress?.status === 'revised';
  const hasAutoCheck = Boolean(SQL_EXERCISE_VERIFICATIONS[task.task_id]?.verificationSql);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Schema & Exercise Brief */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-jade)]">
            {task.task_id} · PostgreSQL Scratchpad
          </span>
          <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">{task.title}</h2>
          <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">{task.instructions}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleMarkDone()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                isDone
                  ? 'border border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                  : 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
              }`}
            >
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              {isDone
                ? 'Completed (Click to Revert)'
                : hasAutoCheck
                  ? 'Mark SQL Verified Done'
                  : 'Confirm SQL Done Manually'}
            </button>
          </div>
        </div>

        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <Database aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            Synthetic Schema ({groupedSchema.length} tables)
          </h3>
          <div className="mt-3 max-h-80 space-y-3 overflow-y-auto pr-1">
            {groupedSchema.map(([table, cols]) => (
              <div key={table} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
                <p className="font-mono text-xs font-bold text-[var(--accent-jade)]">{table}</p>
                <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {cols.map((c) => (
                    <li key={c.column_name}>
                      {c.column_name}: <span className="text-[var(--text-primary)]">{c.type}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Query Runner & Results */}
      <section aria-label="PostgreSQL query runner" className="space-y-4 lg:col-span-8">
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--text-muted)]">
              {engineNote ||
                'PostgreSQL-compatible browser sandbox (PGlite) with synthetic seed data — never connects to personal/live DBs.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void initOrResetScratchDb()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Reset Scratch DB
              </button>
              <button
                type="button"
                onClick={handleExportSeedSql}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                Export .sql (DBeaver)
              </button>
              <button
                type="button"
                disabled={engineState === 'loading'}
                onClick={() => void handleRunSql()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)] disabled:opacity-60"
              >
                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                {engineState === 'loading' ? 'Booting PGlite…' : 'Run Query'}
              </button>
            </div>
          </div>

          <label htmlFor="sql-query-editor" className="visually-hidden">
            PostgreSQL query editor
          </label>
          <textarea
            id="sql-query-editor"
            rows={8}
            value={sqlText}
            onChange={(e) => setSqlText(e.target.value)}
            className="mt-3 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 font-mono text-xs leading-5 text-[var(--text-primary)]"
          />

          {sqlError ? (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-[var(--accent-danger)] bg-[var(--accent-danger-soft)] p-3 font-mono text-xs text-[var(--accent-danger)]"
            >
              {sqlError}
            </div>
          ) : null}

          {verificationMsg ? (
            <div
              role="status"
              className={`mt-3 rounded-lg border p-3 text-xs font-semibold ${
                verificationMsg.passed
                  ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                  : 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)]'
              }`}
            >
              {verificationMsg.text}
            </div>
          ) : null}
        </div>

        {/* Accessible Results Table */}
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Query Output ({resultRows.length} row{resultRows.length === 1 ? '' : 's'})
          </h3>
          {resultCols.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Run a query to inspect PostgreSQL output rows here.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="SQL query results"
              className="mt-3 max-h-80 overflow-auto rounded-lg border border-[var(--border-subtle)]"
            >
              <table className="w-full border-collapse text-left font-mono text-xs">
                <caption className="visually-hidden">SQL query output table</caption>
                <thead className="sticky top-0 bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    {resultCols.map((col) => (
                      <th key={col} scope="col" className="border-b border-[var(--border-subtle)] px-3 py-2 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  {resultRows.map((row, idx) => (
                    <tr key={idx}>
                      {resultCols.map((col) => (
                        <td key={col} className="whitespace-nowrap px-3 py-2 text-[var(--text-primary)]">
                          {row[col] === null || row[col] === undefined ? 'NULL' : String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
