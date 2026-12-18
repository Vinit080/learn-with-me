import {
  CheckCircle2,
  Clock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  deleteMockFeedback,
  saveMockFeedback,
} from '@/db/repositories/careerRepository';
import { computeMockAverageScore } from '@/domain/calculations/career';
import { getTodayKolkataIsoDate } from '@/domain/date';
import type { MockFeedbackRecord } from '@/domain/types/app';
import type { PlanTask, TaskProgressRecord } from '@/domain/types/plan';
import { useUiStore } from '@/stores/uiStore';

const QUESTION_CARDS = [
  {
    category: 'Backend & System Design',
    prompt:
      'Walk through multi-tenant data isolation and transactional audit logging in EOP. How do you prevent cross-tenant leaks and orphan audit rows?',
    checklist: ['Tenant context middleware / SQL scoping', 'Single DB transaction boundary', 'Composite indexing'],
  },
  {
    category: 'Real-Time & Resilience',
    prompt:
      'In Heimdall, how does bounded stream buffering plus fingerprint cooldown deduplication protect downstream alert workers during bursts?',
    checklist: ['Bounded Redis Stream / backpressure', 'Deterministic fingerprint key', 'Retry vs DLQ'],
  },
  {
    category: 'DSA & Complexity',
    prompt:
      'Explain when you choose monotonic stack/deque, sliding window, or binary search on answer. Walk through complexity bounds out loud.',
    checklist: ['State invariant upfront', 'Edge cases (empty, single element, duplicates)', 'Time & space O(...)'],
  },
  {
    category: 'Behavioral (STAR)',
    prompt:
      'Tell me about a gnarly bug or failed test during EOP or RepoTracker. What did you measure, what trade-off did you make, and how did you verify the fix?',
    checklist: ['Situation & Constraint', 'Concrete Action', 'Measured Result only'],
  },
];

interface MockInterviewPanelProps {
  planId: string;
  initialTaskId?: string | null;
  mockTasks: PlanTask[];
  progressMap: Map<string, TaskProgressRecord>;
  mockFeedback: MockFeedbackRecord[];
  revisionOffsets: number[];
}

export function MockInterviewPanel({
  planId,
  mockTasks,
  initialTaskId,
  progressMap,
  mockFeedback,
  revisionOffsets,
}: MockInterviewPanelProps) {
  const pushToast = useUiStore((s) => s.pushToast);

  // Mock timer
  const [presetSec, setPresetSec] = useState(45 * 60);
  const [remainingSec, setRemainingSec] = useState(45 * 60);
  const [running, setRunning] = useState(false);

  // Question prompt card
  const [cardIdx, setCardIdx] = useState(0);

  // Rubric form
  const initialTask = mockTasks.find(t => t.task_id === initialTaskId) ?? mockTasks[0];
  const [linkedTaskId, setLinkedTaskId] = useState<string>(initialTask?.task_id ?? '');
  const [title, setTitle] = useState(initialTask?.title ?? 'Technical Mock Session');
  const [mockDate, setMockDate] = useState(getTodayKolkataIsoDate());
  const [dsaScore, setDsaScore] = useState('');
  const [csScore, setCsScore] = useState('');
  const [projectScore, setProjectScore] = useState('');
  const [commScore, setCommScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [markCompleted, setMarkCompleted] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const parseDim = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : Number.NaN;
  };

  const livePreview = computeMockAverageScore({
    dsa_score: parseDim(dsaScore),
    cs_score: parseDim(csScore),
    project_score: parseDim(projectScore),
    communication_score: parseDim(commScore),
  });

  const handleSaveMock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await saveMockFeedback({
        planId,
        taskId: linkedTaskId || null,
        mockDate,
        title,
        dsaScore: parseDim(dsaScore),
        csScore: parseDim(csScore),
        projectScore: parseDim(projectScore),
        communicationScore: parseDim(commScore),
        feedback,
        nextAction,
        markTaskCompleted: markCompleted,
        revisionOffsets,
      });
      pushToast({ title: 'Mock interview feedback saved', tone: 'success' });
      setFeedback('');
      setNextAction('');
      setDsaScore('');
      setCsScore('');
      setProjectScore('');
      setCommScore('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save mock feedback.');
    } finally {
      setSaving(false);
    }
  };

  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');
  const card = QUESTION_CARDS[cardIdx % QUESTION_CARDS.length]!;

  return (
    <div className="space-y-6">
      {/* Live Mock Timer & Prompt Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-label="Mock interview countdown timer"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Clock aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
              Live Mock Timer
            </h2>
            <div className="flex gap-1.5 font-mono text-xs">
              {[
                ['30m', 30 * 60],
                ['45m', 45 * 60],
                ['60m', 60 * 60],
              ].map(([label, secs]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setPresetSec(secs as number);
                    setRemainingSec(secs as number);
                  }}
                  className={`rounded px-2 py-1 ${
                    presetSec === secs
                      ? 'bg-[var(--accent-jade)] text-slate-950 font-semibold'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="my-4 flex items-center justify-between">
            <span className="font-mono text-3xl font-bold tracking-wider text-[var(--text-primary)]">
              {mm}:{ss}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3 py-1.5 text-xs font-semibold text-slate-950"
              >
                {running ? (
                  <>
                    <Pause aria-hidden="true" className="h-3.5 w-3.5" /> Pause
                  </>
                ) : (
                  <>
                    <Play aria-hidden="true" className="h-3.5 w-3.5" /> Start
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setRemainingSec(presetSec);
                }}
                aria-label="Reset mock timer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {mockTasks.length} scheduled mock sessions imported from workbook ({mockTasks.filter((m) => progressMap.get(m.task_id)?.status === 'completed').length} completed).
          </p>
        </section>

        <section
          aria-label="Mock question prompt card"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <div className="flex items-center justify-between">
            <span className="rounded bg-[var(--accent-amber)]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-amber)]">
              {card.category}
            </span>
            <button
              type="button"
              onClick={() => setCardIdx((i) => (i + 1) % QUESTION_CARDS.length)}
              className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Next Prompt
            </button>
          </div>
          <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">{card.prompt}</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--text-muted)]">
            {card.checklist.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Structured Rubric Form */}
      <form
        onSubmit={handleSaveMock}
        aria-labelledby="mock-rubric-heading"
        className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 id="mock-rubric-heading" className="text-sm font-bold text-[var(--text-primary)]">
              Self / Peer Mock Rubric Log
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Score 0–10 only for dimensions actually tested; blank dimensions are excluded from
              averages (never fabricated).
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs">
            <span className="text-[var(--text-muted)]">Computed avg: </span>
            <strong className="text-[var(--accent-jade)]">
              {livePreview.average !== null
                ? `${livePreview.average}/10 (${livePreview.scoredDimensions}/4 scored)`
                : 'Unscored'}
            </strong>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="mock-task-select" className="block text-xs font-semibold text-[var(--text-primary)]">
              Linked Scheduled Mock
            </label>
            <select
              id="mock-task-select"
              value={linkedTaskId}
              onChange={(e) => {
                const val = e.target.value;
                setLinkedTaskId(val);
                const found = mockTasks.find((t) => t.task_id === val);
                if (found) setTitle(found.title);
              }}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="">Unscheduled / Ad-hoc Mock</option>
              {mockTasks.map((m) => (
                <option key={m.task_id} value={m.task_id}>
                  [{m.task_id}] {m.title} ({m.scheduled_date})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mock-title" className="block text-xs font-semibold text-[var(--text-primary)]">
              Mock Title <span aria-hidden="true">*</span>
            </label>
            <input
              id="mock-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="mock-date" className="block text-xs font-semibold text-[var(--text-primary)]">
              Mock Date
            </label>
            <input
              id="mock-date"
              type="date"
              value={mockDate}
              onChange={(e) => setMockDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        <fieldset className="grid gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-2 lg:grid-cols-4">
          <legend className="px-1 text-xs font-semibold text-[var(--text-muted)]">
            Rubric Scores (0–10, optional)
          </legend>
          {[
            ['mock-dsa', 'DSA Solving', dsaScore, setDsaScore],
            ['mock-cs', 'CS Fundamentals', csScore, setCsScore],
            ['mock-proj', 'Project Deep-Dive', projectScore, setProjectScore],
            ['mock-comm', 'Communication', commScore, setCommScore],
          ].map(([id, label, val, setter]) => (
            <div key={id as string}>
              <label htmlFor={id as string} className="block text-xs text-[var(--text-secondary)]">
                {label as string}
              </label>
              <input
                id={id as string}
                type="text"
                inputMode="decimal"
                placeholder="blank = unscored"
                value={val as string}
                onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                className="mt-1 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>
          ))}
        </fieldset>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="mock-feedback" className="block text-xs font-semibold text-[var(--text-primary)]">
              Detailed Feedback / Gaps Found
            </label>
            <textarea
              id="mock-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="What went well and what broke under interview pressure?"
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="mock-next" className="block text-xs font-semibold text-[var(--text-primary)]">
              Concrete Next Action
            </label>
            <textarea
              id="mock-next"
              rows={3}
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="e.g. Redo monotonic stack edge cases + rehearse EOP RBAC diagram"
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        {linkedTaskId ? (
          <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={markCompleted}
              onChange={(e) => setMarkCompleted(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent-jade)]"
            />
            <span>Mark scheduled mock {linkedTaskId} completed & queue spaced review</span>
          </label>
        ) : null}

        {errorMsg ? (
          <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Mock Feedback'}
          </button>
        </div>
      </form>

      {/* Recorded Mocks History */}
      <section aria-label="Mock feedback history" className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Recorded Mock Sessions ({mockFeedback.length})
        </h2>
        {mockFeedback.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            No mock evaluations recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {[...mockFeedback]
              .sort((a, b) => b.mock_date.localeCompare(a.mock_date))
              .map((m) => {
                const { average, scoredDimensions } = computeMockAverageScore(m);
                return (
                  <article
                    key={m.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-[var(--accent-jade)]">
                          {m.mock_date} {m.task_id ? `· ${m.task_id}` : ''}
                        </span>
                        <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                          <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                          {m.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="rounded bg-[var(--bg-canvas)] px-2 py-1 text-[var(--text-primary)]">
                          {average !== null
                            ? `${average}/10 (${scoredDimensions}/4 scored)`
                            : 'Unscored'}
                        </span>
                        {m.id !== undefined ? (
                          <button
                            type="button"
                            aria-label={`Delete mock ${m.title}`}
                            onClick={() => void deleteMockFeedback(m.id!)}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {m.feedback ? (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">{m.feedback}</p>
                    ) : null}
                    {m.next_action ? (
                      <p className="mt-1 flex items-center gap-1 text-xs text-emerald-300">
                        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Next: {m.next_action}
                      </p>
                    ) : null}
                  </article>
                );
              })}
          </div>
        )}
      </section>
    </div>
  );
}
