import { Save } from 'lucide-react';
import { useState } from 'react';
import { upsertScopedNote } from '@/db/repositories/progressRepository';
import { computeWeeklySummaries } from '@/domain/calculations/planner';
import type { AttemptRecord, NoteRecord, StudySessionRecord } from '@/domain/types/app';
import type { PlanDay, PlanTask, TaskProgressRecord } from '@/domain/types/plan';
import { useUiStore } from '@/stores/uiStore';

interface WeeklyReviewPanelProps {
  planId: string;
  days: PlanDay[];
  tasks: PlanTask[];
  progressMap: Map<string, TaskProgressRecord>;
  sessions: StudySessionRecord[];
  attempts: AttemptRecord[];
  notes: NoteRecord[];
  currentWeekNo: number;
  onJumpToWeekPlanner: () => void;
}

export function WeeklyReviewPanel({
  planId,
  days,
  tasks,
  progressMap,
  sessions,
  attempts,
  notes,
  currentWeekNo,
  onJumpToWeekPlanner,
}: WeeklyReviewPanelProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const summaries = computeWeeklySummaries({
    days,
    tasks,
    progressMap,
    sessions,
    attempts,
  });

  const [selectedWeek, setSelectedWeek] = useState(currentWeekNo);
  const summary =
    summaries.find((s) => s.weekNo === selectedWeek) ?? summaries[0] ?? null;

  const existingNote = notes.find(
    (n) => n.scope_type === 'day' && n.scope_id === `week-${selectedWeek}`,
  );
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const noteText = draftNote ?? existingNote?.markdown ?? '';

  const handleSaveNote = async () => {
    await upsertScopedNote({
      planId,
      scopeType: 'day',
      scopeId: `week-${selectedWeek}`,
      title: `Week ${selectedWeek} Review`,
      markdown: noteText,
    });
    setDraftNote(null);
    pushToast({
      title: 'Weekly review saved',
      description: `Saved reflection notes for Week ${selectedWeek}.`,
      tone: 'success',
    });
  };

  if (!summary) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <label htmlFor="weekly-review-select" className="mr-2 text-xs font-medium text-[var(--text-muted)]">
            Review week:
          </label>
          <select
            id="weekly-review-select"
            value={selectedWeek}
            onChange={(e) => {
              setSelectedWeek(Number(e.target.value));
              setDraftNote(null);
            }}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
          >
            {summaries.map((s) => (
              <option key={s.weekNo} value={s.weekNo}>
                Week {s.weekNo} ({s.startDate} → {s.endDate}) — {s.phase}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onJumpToWeekPlanner}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade)] hover:bg-[var(--bg-hover)]"
        >
          Adjust Next-Week Schedule
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Tasks Completed vs Planned</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            {summary.completedTasks} / {summary.plannedTasks}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Actual vs Planned Hours</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            {summary.actualHours}h / {summary.plannedHours}h
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Difficult Topics Flagged</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--accent-amber-text)]">
            {summary.difficultTasks.length}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          Difficult Topics (Low confidence &le; 2 or Assisted/Failed Attempts)
        </h3>
        {summary.difficultTasks.length === 0 ? (
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            None flagged in Week {summary.weekNo} yet.
          </p>
        ) : (
          <ul className="mt-2 space-y-1 text-xs">
            {summary.difficultTasks.map((t) => (
              <li key={t.task_id} className="font-mono text-[var(--text-primary)]">
                {t.task_id} · {t.title}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <label htmlFor="weekly-review-notes" className="block text-sm font-semibold text-[var(--text-primary)]">
          Week {summary.weekNo} Reflection &amp; Next-Week Adjustments
        </label>
        <textarea
          id="weekly-review-notes"
          rows={4}
          value={noteText}
          onChange={(e) => setDraftNote(e.target.value)}
          placeholder="Record bottlenecks, revision priorities, and changes for next week..."
          className="mt-2 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => void handleSaveNote()}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
          >
            <Save aria-hidden="true" className="h-3.5 w-3.5" />
            Save Weekly Notes
          </button>
        </div>
      </div>
    </div>
  );
}
