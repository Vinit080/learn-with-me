import { Code2, Database } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { DsaWorkspace } from '@/features/practice/DsaWorkspace';
import { SqlWorkspace } from '@/features/practice/SqlWorkspace';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { db } from '@/db/dexie/database';
import { useLiveQuery } from 'dexie-react-hooks';
import type { SqlSchemaColumn } from '@/domain/types/plan';

export function PracticePage() {
  const { loading, activePlan, tasks } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const [searchParams, setSearchParams] = useSearchParams();

  const sqlSchema = useLiveQuery(
    () =>
      activePlan
        ? db.sqlSchema.where('plan_id').equals(activePlan.plan_id).toArray()
        : Promise.resolve([] as SqlSchemaColumn[]),
    [activePlan?.plan_id],
  );

  const dsaTasks = useMemo(
    () => tasks.filter((t) => t.task_type === 'dsa_problem'),
    [tasks],
  );
  const sqlTasks = useMemo(
    () => tasks.filter((t) => t.task_type === 'sql_exercise'),
    [tasks],
  );

  const paramTaskId = searchParams.get('task');
  const paramTask = useMemo(
    () => tasks.find((t) => t.task_id === paramTaskId) ?? null,
    [tasks, paramTaskId],
  );

  const [modeOverride, setModeOverride] = useState<'dsa' | 'sql' | null>(null);
  const activeMode: 'dsa' | 'sql' =
    modeOverride ??
    (paramTask?.task_type === 'sql_exercise' ? 'sql' : 'dsa');

  const activeTask = useMemo(() => {
    if (activeMode === 'sql') {
      return paramTask?.task_type === 'sql_exercise' ? paramTask : (sqlTasks[0] ?? null);
    }
    return paramTask?.task_type === 'dsa_problem' ? paramTask : (dsaTasks[0] ?? null);
  }, [activeMode, paramTask, sqlTasks, dsaTasks]);

  if (loading || workspace.loading) {
    return <div aria-busy="true" className="h-64 rounded-xl bg-[var(--bg-surface)]" />;
  }

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Practice</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            DSA Java workspace and local PostgreSQL-compatible SQL scratchpad.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Practice"
          areaDescription="Import your workbook to load all 300 DSA problems, 100 SQL exercises, and synthetic sql_schema metadata."
        />
      </div>
    );
  }

  const currentList = activeMode === 'sql' ? sqlTasks : dsaTasks;
  const taskAttempts = activeTask
    ? workspace.attempts.filter((a) => a.task_id === activeTask.task_id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Practice</h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {dsaTasks.length} DSA Java problems · {sqlTasks.length} PostgreSQL exercises
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Practice workspace mode"
          className="inline-flex rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'dsa'}
            onClick={() => {
              setModeOverride('dsa');
              if (dsaTasks[0]) setSearchParams({ task: dsaTasks[0].task_id });
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              activeMode === 'dsa'
                ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Code2 aria-hidden="true" className="h-3.5 w-3.5" />
            DSA (Java)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'sql'}
            onClick={() => {
              setModeOverride('sql');
              if (sqlTasks[0]) setSearchParams({ task: sqlTasks[0].task_id });
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              activeMode === 'sql'
                ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Database aria-hidden="true" className="h-3.5 w-3.5" />
            SQL (PostgreSQL)
          </button>
        </div>
      </div>

      {/* Exercise Selector */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <label htmlFor="practice-task-picker" className="text-xs font-medium text-[var(--text-muted)]">
          Select {activeMode === 'sql' ? 'SQL exercise' : 'DSA problem'}:
        </label>
        <select
          id="practice-task-picker"
          value={activeTask?.task_id ?? ''}
          onChange={(e) => setSearchParams({ task: e.target.value })}
          className="min-w-[260px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
        >
          {currentList.map((t) => {
            const p = workspace.progressMap.get(t.task_id);
            const mark =
              p?.status === 'solved_independently' || p?.status === 'completed' || p?.status === 'revised'
                ? '✓ '
                : p?.status === 'attempted' || p?.status === 'solved_with_help'
                  ? '~ '
                  : '';
            return (
              <option key={t.task_id} value={t.task_id}>
                {mark}[{t.task_id}] {t.title} ({t.scheduled_date})
              </option>
            );
          })}
        </select>
      </div>

      {activeTask ? (
        activeMode === 'sql' ? (
          <SqlWorkspace
            key={activeTask.task_id}
            planId={activePlan.plan_id}
            task={activeTask}
            sqlSchema={sqlSchema ?? []}
            progress={workspace.progressMap.get(activeTask.task_id)}
            revisionOffsets={activePlan.revision_offsets_days}
          />
        ) : (
          <DsaWorkspace
            key={activeTask.task_id}
            planId={activePlan.plan_id}
            task={activeTask}
            progress={workspace.progressMap.get(activeTask.task_id)}
            attempts={taskAttempts}
            revisionOffsets={activePlan.revision_offsets_days}
          />
        )
      ) : null}
    </div>
  );
}
