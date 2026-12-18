import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  RotateCcw,
  Save,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  updateTaskProgressStatus,
  upsertScopedNote,
} from '@/db/repositories/progressRepository';
import type { NoteRecord } from '@/domain/types/app';
import type { LessonDocument } from '@/domain/types/lesson';
import type { PlanResource, PlanTask, TaskProgressRecord } from '@/domain/types/plan';
import { renderSafeMarkdownHtml } from '@/services/lessons/markdownSanitizer';
import { useUiStore } from '@/stores/uiStore';

interface LessonReaderProps {
  planId: string;
  lesson: LessonDocument | null;
  linkedTask: PlanTask | null;
  fallbackTitle: string;
  fallbackResources: PlanResource[];
  progress: TaskProgressRecord | undefined;
  existingNote: NoteRecord | undefined;
  revisionOffsets: number[];
}

export function LessonReader({
  planId,
  lesson,
  linkedTask,
  fallbackTitle,
  fallbackResources,
  progress,
  existingNote,
  revisionOffsets,
}: LessonReaderProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scopeId = linkedTask?.task_id ?? lesson?.id ?? 'general';
  const scrollStorageKey = `ascend:lesson-scroll:${scopeId}`;

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [confidenceOverride, setConfidence] = useState<number | null>(null);
  const confidence = confidenceOverride ?? progress?.confidence ?? 3;
  const [checklistChecked, setChecklistChecked] = useState<Record<string, boolean>>({
    read: false,
    example: false,
    recall: false,
  });
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [bookmarkedOverride, setBookmarked] = useState<boolean | null>(null);
  const bookmarked = bookmarkedOverride ?? existingNote?.bookmarked ?? false;

  const noteMarkdown = noteDraft ?? existingNote?.markdown ?? '';

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    try {
      const saved = Number(localStorage.getItem(scrollStorageKey) ?? '0');
      if (Number.isFinite(saved) && saved > 0) {
        el.scrollTop = saved;
      } else {
        el.scrollTop = 0;
      }
    } catch {
      // ignore
    }
  }, [scrollStorageKey]);

  const renderedSections = useMemo(() => {
    if (!lesson) return [];
    return lesson.sections.map((sec) => ({
      heading: sec.heading,
      html: renderSafeMarkdownHtml(sec.bodyMarkdown),
    }));
  }, [lesson]);

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeIdx(idx);
      window.setTimeout(() => setCopiedCodeIdx(null), 1800);
    } catch {
      pushToast({
        title: 'Copy unavailable',
        description: 'Clipboard access blocked in this browser context.',
        tone: 'warning',
      });
    }
  };

  const handleSaveNote = async (nextBookmarked = bookmarked) => {
    await upsertScopedNote({
      planId,
      scopeType: linkedTask ? 'task' : 'node',
      scopeId,
      title: lesson?.title ?? fallbackTitle,
      markdown: noteMarkdown,
      bookmarked: nextBookmarked,
    });
    setNoteDraft(null);
    pushToast({
      title: 'Lesson note saved',
      description: `Saved notes for ${scopeId}.`,
      tone: 'success',
    });
  };

  const handleToggleComplete = async () => {
    if (!linkedTask) return;
    const isDone =
      progress?.status === 'completed' ||
      progress?.status === 'revised' ||
      progress?.status === 'solved_independently';

    if (!isDone && !(checklistChecked.read && checklistChecked.example && checklistChecked.recall)) {
      pushToast({
        title: 'Complete checklist first',
        description: 'Verify reading, worked example, and recall check before marking complete.',
        tone: 'warning',
      });
      return;
    }

    await updateTaskProgressStatus({
      planId,
      taskId: linkedTask.task_id,
      status: isDone ? 'not_started' : 'completed',
      confidence,
      revisionOffsets,
    });
    pushToast({
      title: isDone ? 'Marked not started' : 'Lesson completed',
      description: isDone
        ? 'Removed from completion counts.'
        : 'Confidence saved and spaced revisions (+1/+7/+21) scheduled.',
      tone: 'success',
    });
  };

  if (!lesson) {
    return (
      <div className="card-surface rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">{fallbackTitle}</h2>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          No authored local lesson content is linked to this custom ID yet. Use the verified
          external references below or record your own study notes.
        </p>
        {fallbackResources.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {fallbackResources.map((r) => (
              <a
                key={r.resource_id}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--accent-jade)] no-underline"
              >
                {r.title}
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  const quizScore = lesson.recallQuestions.reduce(
    (sum, q) => sum + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
    0,
  );
  const allChecklistDone =
    checklistChecked.read && checklistChecked.example && checklistChecked.recall;
  const isCompleted =
    progress?.status === 'completed' ||
    progress?.status === 'revised' ||
    progress?.status === 'solved_independently';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Outline Sidebar */}
      <aside className="lg:col-span-3">
        <div className="sticky top-20 space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase text-[var(--accent-jade)]">
              {lesson.kind} · v{lesson.version}
            </span>
            <button
              type="button"
              aria-pressed={bookmarked}
              onClick={() => {
                const next = !bookmarked;
                setBookmarked(next);
                void handleSaveNote(next);
              }}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
                bookmarked
                  ? 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Bookmark aria-hidden="true" className="h-3.5 w-3.5" />
              {bookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>

          <nav aria-label="Lesson outline">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Outline
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-muted)]">
              <li>Objectives &amp; Prerequisites</li>
              {lesson.sections.map((s) => (
                <li key={s.heading}>{s.heading}</li>
              ))}
              <li>Worked Examples</li>
              {lesson.diagram ? <li>Architecture / Flow Diagram</li> : null}
              <li>Pitfalls &amp; Interview Q&amp;A</li>
              <li>Recall Quiz ({lesson.recallQuestions.length} Qs)</li>
              <li>Notes &amp; Completion Checklist</li>
            </ul>
          </nav>

          {lesson.references.length > 0 ? (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                References
              </p>
              <ul className="mt-2 space-y-1.5">
                {lesson.references.map((ref) => (
                  <li key={ref.url}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[var(--accent-jade)] no-underline hover:underline"
                    >
                      {ref.title}
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Main Reader Pane */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          try {
            localStorage.setItem(scrollStorageKey, String(Math.round(e.currentTarget.scrollTop)));
          } catch {
            // ignore
          }
        }}
        className="space-y-6 lg:col-span-9"
      >
        <article className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-xs text-[var(--accent-jade)]">
              {lesson.id}
            </span>
            {isCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-jade-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-jade)]">
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                Completed
              </span>
            ) : null}
          </div>

          <h2 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{lesson.title}</h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Prerequisites
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--text-primary)]">
                {lesson.prerequisites.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Learning Objectives
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--text-primary)]">
                {lesson.learningObjectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Markdown Sections (raw HTML stripped & sanitized) */}
          <div className="mt-6 space-y-5">
            {renderedSections.map((sec) => (
              <section key={sec.heading}>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{sec.heading}</h3>
                <div
                  className="prose-ascend mt-2 space-y-2 text-sm leading-6 text-[var(--text-primary)] [&_code]:rounded [&_code]:bg-[var(--bg-canvas)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-semibold"
                  dangerouslySetInnerHTML={{ __html: sec.html }}
                />
              </section>
            ))}
          </div>

          {/* Worked Examples */}
          <div className="mt-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Worked Examples</h3>
            {lesson.workedExamples.map((ex, idx) => (
              <div
                key={ex.title}
                className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2">
                  <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {ex.title} ({ex.language})
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(ex.code, idx)}
                    className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    {copiedCodeIdx === idx ? (
                      <>
                        <Check aria-hidden="true" className="h-3 w-3 text-[var(--accent-jade)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-5 text-[var(--text-primary)]">
                  <code>{ex.code}</code>
                </pre>
                <p className="border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                  {ex.explanation}
                </p>
              </div>
            ))}
          </div>

          {/* Complexity / Trade-offs */}
          <div className="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-jade)]">
              Complexity &amp; Engineering Trade-offs
            </h3>
            <p className="mt-1 text-sm text-[var(--text-primary)]">
              {lesson.complexityOrTradeoffs}
            </p>
          </div>

          {/* Accessible Diagram */}
          {lesson.diagram ? (
            <figure className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <figcaption className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Visual Flow (Accessible Description + Mermaid Spec)
              </figcaption>
              <p className="mt-2 text-sm text-[var(--text-primary)]">
                {lesson.diagram.accessibleDescription}
              </p>
              <pre className="mt-2 overflow-x-auto rounded bg-[var(--bg-surface)] p-3 font-mono text-[11px] text-[var(--text-muted)]">
                {lesson.diagram.mermaid}
              </pre>
            </figure>
          ) : null}

          {/* Pitfalls & Interview Q&A */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--accent-amber)]/40 bg-[var(--accent-amber-soft)] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-amber-text)]">
                Common Pitfalls
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[var(--text-primary)]">
                {lesson.pitfalls.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-jade)]">
                Interview Q&amp;A
              </h3>
              <div className="mt-2 space-y-2 text-xs">
                {lesson.interviewQA.map((qa) => (
                  <div key={qa.question}>
                    <p className="font-semibold text-[var(--text-primary)]">{qa.question}</p>
                    <p className="mt-0.5 text-[var(--text-muted)]">{qa.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>

        {/* Knowledge Check Recall Quiz */}
        <section
          aria-labelledby="recall-quiz-heading"
          className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              id="recall-quiz-heading"
              className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
            >
              <HelpCircle aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
              Active Recall Knowledge Check ({lesson.recallQuestions.length} Questions)
            </h3>
            {quizSubmitted ? (
              <span className="font-mono text-xs font-bold text-[var(--accent-jade)]">
                Score: {quizScore} / {lesson.recallQuestions.length}
              </span>
            ) : null}
          </div>

          <div className="mt-4 space-y-5">
            {lesson.recallQuestions.map((q, qIdx) => {
              const chosen = selectedAnswers[q.id];
              return (
                <fieldset
                  key={q.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <legend className="px-1 text-sm font-semibold text-[var(--text-primary)]">
                    {qIdx + 1}. {q.prompt}
                  </legend>
                  <div className="mt-2 space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isChecked = chosen === optIdx;
                      const isCorrect = optIdx === q.correctIndex;
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                            quizSubmitted && isCorrect
                              ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--text-primary)]'
                              : quizSubmitted && isChecked && !isCorrect
                                ? 'border-[var(--accent-danger)] bg-[var(--accent-danger-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={isChecked}
                            disabled={quizSubmitted}
                            onChange={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className="mt-0.5"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                  {quizSubmitted ? (
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      <strong className="text-[var(--accent-jade)]">Explanation:</strong>{' '}
                      {q.explanation}
                    </p>
                  ) : null}
                </fieldset>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            {!quizSubmitted ? (
              <button
                type="button"
                onClick={() => setQuizSubmitted(true)}
                className="rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
              >
                Check Answers
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedAnswers({});
                  setQuizSubmitted(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Retry Quiz
              </button>
            )}
          </div>
        </section>

        {/* Personal Notes & Explicit Completion Checklist */}
        <section
          aria-labelledby="lesson-completion-heading"
          className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
        >
          <h3
            id="lesson-completion-heading"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            Notes, Confidence &amp; Completion Checklist
          </h3>

          <div className="mt-3">
            <label htmlFor="lesson-note-editor" className="block text-xs font-medium text-[var(--text-muted)]">
              Topic Notes (Markdown)
            </label>
            <textarea
              id="lesson-note-editor"
              rows={4}
              value={noteMarkdown}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Summarize key invariants, edge cases, or interview cues in your own words..."
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => void handleSaveNote()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Save aria-hidden="true" className="h-3.5 w-3.5" />
                Save Notes
              </button>
            </div>
          </div>

          {linkedTask ? (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <span className="block text-xs font-medium text-[var(--text-muted)]">
                    Self-Confidence (1–5)
                  </span>
                  <div className="mt-1.5 flex gap-1.5" role="radiogroup" aria-label="Self confidence">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        role="radio"
                        aria-checked={confidence === score}
                        onClick={() => setConfidence(score)}
                        className={`h-8 w-8 rounded-lg border font-mono text-xs font-bold ${
                          confidence === score
                            ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-[var(--text-primary)]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checklistChecked.read}
                    onChange={(e) =>
                      setChecklistChecked((c) => ({ ...c, read: e.target.checked }))
                    }
                  />
                  Read core explanation &amp; pitfalls thoroughly
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checklistChecked.example}
                    onChange={(e) =>
                      setChecklistChecked((c) => ({ ...c, example: e.target.checked }))
                    }
                  />
                  Traced worked example &amp; trade-offs
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checklistChecked.recall}
                    onChange={(e) =>
                      setChecklistChecked((c) => ({ ...c, recall: e.target.checked }))
                    }
                  />
                  Completed recall check questions
                </label>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => void handleToggleComplete()}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
                    isCompleted
                      ? 'border border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                      : allChecklistDone
                        ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                        : 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                  {isCompleted ? 'Completed (Click to Revert)' : 'Mark Lesson Complete'}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
