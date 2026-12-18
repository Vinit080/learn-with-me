import {
  BookMarked,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { db } from '@/db/dexie/database';
import {
  computeNextFlashcardSchedule,
  rateFlashcard,
  updateReviewDecision,
} from '@/db/repositories/practiceRepository';
import { upsertScopedNote } from '@/db/repositories/progressRepository';
import { addDaysToIsoDate, compareIsoDates, getTodayKolkataIsoDate } from '@/domain/date';
import type { FlashcardRecord } from '@/domain/types/app';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { getAllLessons } from '@/services/lessons/lessonRegistry';
import { useUiStore } from '@/stores/uiStore';

type RevisionTab = 'queue' | 'flashcards' | 'notebook';

export function RevisionPage() {
  const { loading, activePlan, tasks } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const [searchParams, setSearchParams] = useSearchParams();
  const pushToast = useUiStore((s) => s.pushToast);

  const initialTab = (searchParams.get('tab') as RevisionTab) || 'queue';
  const [activeTab, setActiveTab] = useState<RevisionTab>(initialTab);
  const [queueFilter, setQueueFilter] = useState<'due' | 'upcoming' | 'completed'>('due');
  const [revealedCardId, setRevealedCardId] = useState<number | null>(null);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const flashcards = useLiveQuery(
    () =>
      activePlan
        ? db.flashcards.where('plan_id').equals(activePlan.plan_id).toArray()
        : Promise.resolve([] as FlashcardRecord[]),
    [activePlan?.plan_id],
  );

  const todayIst = useMemo(() => getTodayKolkataIsoDate(), []);
  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.task_id, t])), [tasks]);

  const filteredReviews = useMemo(() => {
    return workspace.reviews
      .filter((r) => {
        const effDue = r.snoozed_to_date ?? r.due_date;
        if (queueFilter === 'completed') {
          return r.status === 'completed' || r.status === 'skipped';
        }
        if (r.status !== 'pending' && r.status !== 'snoozed') return false;
        if (queueFilter === 'due') return compareIsoDates(effDue, todayIst) <= 0;
        return compareIsoDates(effDue, todayIst) > 0; // includes future beyond Apr 30!
      })
      .sort((a, b) =>
        compareIsoDates(a.snoozed_to_date ?? a.due_date, b.snoozed_to_date ?? b.due_date),
      );
  }, [workspace.reviews, queueFilter, todayIst]);

  const dueFlashcards = useMemo(
    () =>
      (flashcards ?? [])
        .filter((c) => compareIsoDates(c.due_date, todayIst) <= 0)
        .sort((a, b) => compareIsoDates(a.due_date, b.due_date)),
    [flashcards, todayIst],
  );

  const currentCard = dueFlashcards[0] ?? null;

  const handleSeedSyllabusFlashcards = async () => {
    if (!activePlan) return;
    const lessons = getAllLessons();
    const existingFronts = new Set((flashcards ?? []).map((c) => c.front));
    const toAdd = lessons
      .flatMap((l) =>
        l.interviewQA.map((qa) => ({
          plan_id: activePlan.plan_id,
          node_id: l.id,
          task_id: null,
          front: `[${l.id}] ${qa.question}`,
          back: qa.answer,
          ease_factor: 2.5,
          interval_days: 1,
          repetitions: 0,
          due_date: todayIst,
          last_reviewed_at: null,
        })),
      )
      .filter((c) => !existingFronts.has(c.front))
      .slice(0, 40);

    if (toAdd.length === 0) {
      pushToast({ title: 'Starter flashcards already seeded', tone: 'info' });
      return;
    }
    await db.flashcards.bulkAdd(toAdd);
    pushToast({
      title: `Added ${toAdd.length} syllabus flashcards`,
      description: 'Generated from authored CS/DSA/SQL interview Q&A.',
      tone: 'success',
    });
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan || !newFront.trim() || !newBack.trim()) return;
    await db.flashcards.add({
      plan_id: activePlan.plan_id,
      node_id: null,
      task_id: null,
      front: newFront.trim(),
      back: newBack.trim(),
      ease_factor: 2.5,
      interval_days: 1,
      repetitions: 0,
      due_date: todayIst,
      last_reviewed_at: null,
    });
    setNewFront('');
    setNewBack('');
    pushToast({ title: 'Flashcard created', tone: 'success' });
  };

  const handleSaveGeneralNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan || !noteTitle.trim() || !noteBody.trim()) return;
    await upsertScopedNote({
      planId: activePlan.plan_id,
      scopeType: 'general',
      scopeId: `note-${Date.now()}`,
      title: noteTitle.trim(),
      markdown: noteBody.trim(),
    });
    setNoteTitle('');
    setNoteBody('');
    pushToast({ title: 'Notebook entry saved', tone: 'success' });
  };

  const handleExportNotebook = () => {
    const md = workspace.notes
      .map(
        (n) =>
          `# ${n.title || n.scope_id}\n- Scope: ${n.scope_type} (${n.scope_id})\n- Updated: ${n.updated_at}\n\n${n.markdown}\n\n---\n`,
      )
      .join('\n');
    const blob = new Blob([md || '# Ascend Notebook\n\nNo notes recorded yet.\n'], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ascend-notebook-${todayIst}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || workspace.loading) {
    return <div aria-busy="true" className="h-64 rounded-xl bg-[var(--bg-surface)]" />;
  }

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Revision</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            +1 / +7 / +21 spaced reviews, flashcards, and topic notebook.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Revision"
          areaDescription="Spaced review schedules derive from imported revision_offsets_days and real completion dates."
        />
      </div>
    );
  }

  const visibleNotes = workspace.notes.filter((n) => !onlyBookmarked || n.bookmarked);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Revision</h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            Offsets: +{activePlan.revision_offsets_days.join(' / +')} civil days · Flashcards due:{' '}
            {dueFlashcards.length} / {(flashcards ?? []).length}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Revision tools"
          className="inline-flex rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0.5"
        >
          {(
            [
              { id: 'queue', label: 'Review Queue', icon: RotateCcw },
              { id: 'flashcards', label: 'Flashcards', icon: Layers },
              { id: 'notebook', label: 'Notebook', icon: BookMarked },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => {
                  setActiveTab(t.id);
                  setSearchParams({ tab: t.id });
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                  activeTab === t.id
                    ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'queue' ? (
        <section aria-label="Spaced revision queue" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'due', label: 'Due Now' },
                { id: 'upcoming', label: 'Upcoming (incl. Post-Apr 30)' },
                { id: 'completed', label: 'Completed / Skipped' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={queueFilter === f.id}
                onClick={() => setQueueFilter(f.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  queueFilter === f.id
                    ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            {filteredReviews.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No revision entries in this view. Completing tasks in Today, Learn, or Practice
                automatically schedules +{activePlan.revision_offsets_days.join('/+')} day reviews
                separately from your original task status.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {filteredReviews.map((rev) => {
                  const task = taskMap.get(rev.task_id);
                  const effDue = rev.snoozed_to_date ?? rev.due_date;
                  return (
                    <li
                      key={rev.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {task?.title ?? rev.task_id}
                        </p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {rev.task_id} · +{rev.offset_days}d · Due {effDue} · Status: {rev.status}
                        </p>
                      </div>

                      {rev.id && (rev.status === 'pending' || rev.status === 'snoozed') ? (
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={
                              task?.workspace_type === 'code' || task?.workspace_type === 'sql'
                                ? `/practice?task=${encodeURIComponent(rev.task_id)}`
                                : `/learn?task=${encodeURIComponent(rev.task_id)}`
                            }
                            className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] no-underline"
                          >
                            Retry
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              void updateReviewDecision({
                                reviewId: rev.id!,
                                decision: 'completed',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-jade)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)]"
                          >
                            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                            Reviewed
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateReviewDecision({
                                reviewId: rev.id!,
                                decision: 'snoozed',
                                snoozeToDate: addDaysToIsoDate(effDue, 2),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)]"
                          >
                            <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                            Snooze +2d
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateReviewDecision({
                                reviewId: rev.id!,
                                decision: 'skipped',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)]"
                          >
                            <SkipForward aria-hidden="true" className="h-3.5 w-3.5" />
                            Skip
                          </button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      ) : activeTab === 'flashcards' ? (
        <section aria-label="Spaced repetition flashcards" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Transparent SM-2 civil-date scheduling: Again (1d), Hard (~1.2x), Good (1d/6d/ease),
              Easy (4d / 1.3x ease).
            </p>
            <button
              type="button"
              onClick={() => void handleSeedSyllabusFlashcards()}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade)]"
            >
              Seed Starter Flashcards from Syllabus
            </button>
          </div>

          {currentCard ? (
            <div className="card-surface rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6">
              <div className="flex items-center justify-between font-mono text-xs text-[var(--text-muted)]">
                <span>
                  Due {currentCard.due_date} · Interval {currentCard.interval_days}d · Ease{' '}
                  {currentCard.ease_factor}
                </span>
                <span>{dueFlashcards.length} remaining due</span>
              </div>

              <p className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                {currentCard.front}
              </p>

              {revealedCardId === currentCard.id ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-lg border border-[var(--accent-jade)]/40 bg-[var(--bg-canvas)] p-4 text-sm leading-6 text-[var(--text-primary)]">
                    {currentCard.back}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['again', 'hard', 'good', 'easy'] as const).map((rating) => {
                      const preview = computeNextFlashcardSchedule({
                        card: currentCard,
                        rating,
                        todayDate: todayIst,
                      });
                      return (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => {
                            if (currentCard.id) {
                              void rateFlashcard(currentCard.id, rating, todayIst);
                            }
                            setRevealedCardId(null);
                          }}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold capitalize text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        >
                          {rating} ({preview.interval_days}d)
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealedCardId(currentCard.id ?? null)}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
                >
                  <Eye aria-hidden="true" className="h-4 w-4" />
                  Reveal Answer
                </button>
              )}
            </div>
          ) : (
            <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
              Zero flashcards due today ({todayIst}). Seed starter cards from the syllabus or add a
              custom card below.
            </div>
          )}

          <form
            onSubmit={(e) => void handleCreateCard(e)}
            className="card-surface grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2"
          >
            <div>
              <label htmlFor="fc-front" className="block text-xs font-medium text-[var(--text-muted)]">
                New Flashcard Prompt
              </label>
              <input
                id="fc-front"
                type="text"
                required
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="e.g. Why does PostgreSQL Repeatable Read still allow Write Skew?"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="fc-back" className="block text-xs font-medium text-[var(--text-muted)]">
                Answer
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="fc-back"
                  type="text"
                  required
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Because Snapshot Isolation checks row write-write conflicts only..."
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-jade)] px-3 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </form>
        </section>
      ) : (
        <section aria-label="Topic notebook" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={onlyBookmarked}
                onChange={(e) => setOnlyBookmarked(e.target.checked)}
              />
              Show bookmarked only
            </label>
            <button
              type="button"
              onClick={handleExportNotebook}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
              Export Notebook (.md)
            </button>
          </div>

          <form
            onSubmit={(e) => void handleSaveGeneralNote(e)}
            className="card-surface space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Add Topic Note</h2>
            <input
              type="text"
              required
              aria-label="Note title"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Topic title (e.g. Redis Singleflight Pattern)"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              required
              aria-label="Note Markdown body"
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Markdown summary..."
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              Save Note
            </button>
          </form>

          <div className="space-y-3">
            {visibleNotes.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No notes saved yet.</p>
            ) : (
              visibleNotes.map((n) => (
                <article
                  key={n.id ?? `${n.scope_type}-${n.scope_id}`}
                  className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {n.title || n.scope_id}
                    </h3>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {n.scope_type} · {n.scope_id}
                      {n.bookmarked ? ' · ★ Bookmarked' : ''}
                    </span>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-5 text-[var(--text-muted)]">
                    {n.markdown}
                  </pre>
                </article>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
