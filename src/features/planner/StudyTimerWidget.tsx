import { learnerStorageKey } from '@/db/learners';
import { Clock, Pause, Play, Plus, RotateCcw, Square } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { logStudySessionSafe } from '@/db/repositories/progressRepository';
import { getTodayKolkataIsoDate } from '@/domain/date';
import type { StudySessionRecord } from '@/domain/types/app';
import type { PlanTask } from '@/domain/types/plan';
import { useUiStore } from '@/stores/uiStore';

const timerStorageKey = () => learnerStorageKey('ascend:active-study-timer');

interface PersistedTimerState {
  planId: string;
  taskId: string | null;
  status: 'running' | 'paused';
  startedAtIso: string; // original start of session
  segmentStartMs: number | null; // epoch ms when current running segment began
  accumulatedMs: number;
  studyDate: string;
}

function readTimerFromStorage(planId: string): PersistedTimerState | null {
  try {
    const raw = localStorage.getItem(timerStorageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedTimerState;
    if (parsed.planId !== planId) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveTimerToStorage(state: PersistedTimerState | null): void {
  try {
    if (!state) localStorage.removeItem(timerStorageKey());
    else localStorage.setItem(timerStorageKey(), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

interface StudyTimerWidgetProps {
  planId: string;
  selectedDate: string;
  tasks: PlanTask[];
  sessionsForDay: StudySessionRecord[];
}

export function StudyTimerWidget({
  planId,
  selectedDate,
  tasks,
  sessionsForDay,
}: StudyTimerWidgetProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const [timer, setTimer] = useState<PersistedTimerState | null>(() =>
    readTimerFromStorage(planId),
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualStart, setManualStart] = useState('07:30');
  const [manualEnd, setManualEnd] = useState('08:30');
  const [manualNotes, setManualNotes] = useState('');

  const taskSelectId = useId();

  const activeTimer = timer?.planId === planId ? timer : null;

  useEffect(() => {
    if (!activeTimer || activeTimer.status !== 'running') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const elapsedMs = activeTimer
    ? activeTimer.accumulatedMs +
      (activeTimer.status === 'running' && activeTimer.segmentStartMs
        ? Math.max(0, nowMs - activeTimer.segmentStartMs)
        : 0)
    : 0;
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  const actualSecondsToday = sessionsForDay.reduce((sum, s) => sum + s.duration_seconds, 0);
  const actualHoursToday = (actualSecondsToday / 3600).toFixed(2);

  const handleStart = () => {
    const now = Date.now();
    const next: PersistedTimerState = {
      planId,
      taskId: selectedTaskId || null,
      status: 'running',
      startedAtIso: new Date(now).toISOString(),
      segmentStartMs: now,
      accumulatedMs: 0,
      studyDate: getTodayKolkataIsoDate(),
    };
    saveTimerToStorage(next);
    setNowMs(now);
    setTimer(next);
  };

  const handlePause = () => {
    if (!activeTimer || activeTimer.status !== 'running') return;
    const now = Date.now();
    const next: PersistedTimerState = {
      ...activeTimer,
      status: 'paused',
      accumulatedMs:
        activeTimer.accumulatedMs +
        (activeTimer.segmentStartMs ? Math.max(0, now - activeTimer.segmentStartMs) : 0),
      segmentStartMs: null,
    };
    saveTimerToStorage(next);
    setTimer(next);
  };

  const handleResume = () => {
    if (!activeTimer || activeTimer.status !== 'paused') return;
    const now = Date.now();
    const next: PersistedTimerState = {
      ...activeTimer,
      status: 'running',
      segmentStartMs: now,
    };
    saveTimerToStorage(next);
    setNowMs(now);
    setTimer(next);
  };

  const handleFinishAndLog = async () => {
    if (!activeTimer) return;
    const now = Date.now();
    const finalMs =
      activeTimer.accumulatedMs +
      (activeTimer.status === 'running' && activeTimer.segmentStartMs
        ? Math.max(0, now - activeTimer.segmentStartMs)
        : 0);
    const durationSeconds = Math.max(1, Math.round(finalMs / 1000));
    const endedAtIso = new Date(now).toISOString();

    try {
      await logStudySessionSafe({
        plan_id: planId,
        task_id: activeTimer.taskId,
        node_id: null,
        started_at: activeTimer.startedAtIso,
        ended_at: endedAtIso,
        duration_seconds: durationSeconds,
        study_date: activeTimer.studyDate,
        source: 'timer',
        notes: 'Logged from persistent study timer',
      });
      saveTimerToStorage(null);
      setTimer(null);
      pushToast({
        title: 'Study session logged',
        description: `Recorded ${Math.round(durationSeconds / 60)}m on ${activeTimer.studyDate}.`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not log session',
        description: err instanceof Error ? err.message : 'Overlap or invalid duration.',
        tone: 'error',
      });
    }
  };

  const handleDiscard = () => {
    saveTimerToStorage(null);
    setTimer(null);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const startIso = `${selectedDate}T${manualStart}:00+05:30`;
    const endIso = `${selectedDate}T${manualEnd}:00+05:30`;
    const startMs = Date.parse(startIso);
    const endMs = Date.parse(endIso);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      pushToast({
        title: 'Invalid time range',
        description: 'End time must be after start time.',
        tone: 'error',
      });
      return;
    }

    try {
      await logStudySessionSafe({
        plan_id: planId,
        task_id: selectedTaskId || null,
        node_id: null,
        started_at: new Date(startMs).toISOString(),
        ended_at: new Date(endMs).toISOString(),
        duration_seconds: Math.round((endMs - startMs) / 1000),
        study_date: selectedDate,
        source: 'manual',
        notes: manualNotes.trim(),
      });
      setManualNotes('');
      setManualOpen(false);
      pushToast({
        title: 'Manual session logged',
        description: `${manualStart}–${manualEnd} IST recorded on ${selectedDate}.`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Session overlap blocked',
        description: err instanceof Error ? err.message : 'Time overlaps an existing session.',
        tone: 'error',
      });
    }
  };

  return (
    <section
      aria-labelledby="study-timer-heading"
      className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="study-timer-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <Clock aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
            Study Timer &amp; Actual Hours
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Actual logged on {selectedDate}:{' '}
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {actualHoursToday}h
            </span>{' '}
            ({sessionsForDay.length} session{sessionsForDay.length === 1 ? '' : 's'}). Timer state
            persists across reload (no background alarm on static hosting).
          </p>
        </div>

        <div className="font-mono text-2xl font-bold tabular-nums text-[var(--accent-jade)]">
          {formatDuration(elapsedSeconds)}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">
          <label htmlFor={taskSelectId} className="block text-[11px] font-medium text-[var(--text-muted)]">
            Optional task association
          </label>
          <select
            id={taskSelectId}
            value={activeTimer?.taskId ?? selectedTaskId}
            disabled={Boolean(activeTimer)}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="">General study session</option>
            {tasks.map((t) => (
              <option key={t.task_id} value={t.task_id}>
                {t.task_id} — {t.title}
              </option>
            ))}
          </select>
        </div>

        {!activeTimer ? (
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
          >
            <Play aria-hidden="true" className="h-3.5 w-3.5" />
            Start Timer
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {activeTimer.status === 'running' ? (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResume}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
              >
                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                Resume
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleFinishAndLog()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-jade)]"
            >
              <Square aria-hidden="true" className="h-3.5 w-3.5" />
              Finish &amp; Log
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Discard
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setManualOpen((v) => !v)}
          aria-expanded={manualOpen}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          Manual Log
        </button>
      </div>

      {manualOpen ? (
        <form
          onSubmit={(e) => void handleManualSubmit(e)}
          className="mt-4 grid gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-4"
        >
          <div>
            <label htmlFor="manual-start" className="block text-[11px] text-[var(--text-muted)]">
              Start (IST)
            </label>
            <input
              id="manual-start"
              type="time"
              required
              value={manualStart}
              onChange={(e) => setManualStart(e.target.value)}
              className="mt-1 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
            />
          </div>
          <div>
            <label htmlFor="manual-end" className="block text-[11px] text-[var(--text-muted)]">
              End (IST)
            </label>
            <input
              id="manual-end"
              type="time"
              required
              value={manualEnd}
              onChange={(e) => setManualEnd(e.target.value)}
              className="mt-1 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
            />
          </div>
          <div>
            <label htmlFor="manual-notes" className="block text-[11px] text-[var(--text-muted)]">
              Notes
            </label>
            <input
              id="manual-notes"
              type="text"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="What you studied..."
              className="mt-1 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-[var(--accent-jade)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)]"
            >
              Save Session
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
