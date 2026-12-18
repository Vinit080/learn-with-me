import { db, type AscendDatabase } from '@/db/dexie/database';
import { updateTaskProgressStatus } from '@/db/repositories/progressRepository';
import { addDaysToIsoDate, getTodayKolkataIsoDate } from '@/domain/date';
import type { AttemptRecord, FlashcardRecord, ReviewRecord } from '@/domain/types/app';

export async function recordPracticeAttempt(
  params: {
    planId: string;
    taskId: string;
    outcome: AttemptRecord['outcome'];
    durationSeconds: number;
    codeLanguage: string;
    codeSnapshot: string;
    notes: string;
    evidenceUrl?: string | null;
    attemptDate?: string;
    revisionOffsets?: number[];
  },
  database: AscendDatabase = db,
): Promise<void> {
  const attemptDate = params.attemptDate ?? getTodayKolkataIsoDate();
  const nowIso = new Date().toISOString();

  const existingAttempts = await database.attempts
    .where('plan_id')
    .equals(params.planId)
    .filter((a) => a.task_id === params.taskId)
    .count();

  await database.attempts.add({
    plan_id: params.planId,
    task_id: params.taskId,
    attempt_no: existingAttempts + 1,
    outcome: params.outcome,
    duration_seconds: params.durationSeconds,
    code_language: params.codeLanguage,
    code_snapshot: params.codeSnapshot,
    notes: params.notes,
    evidence_url: params.evidenceUrl ?? null,
    created_at: nowIso,
    attempt_date: attemptDate,
  });

  const nextStatus =
    params.outcome === 'solved_independently'
      ? 'solved_independently'
      : params.outcome === 'solved_with_help'
        ? 'solved_with_help'
        : 'attempted';

  await updateTaskProgressStatus(
    {
      planId: params.planId,
      taskId: params.taskId,
      status: nextStatus,
      evidenceUrl: params.evidenceUrl ?? null,
      completedDate: attemptDate,
      revisionOffsets: params.revisionOffsets,
    },
    database,
  );
}

export async function updateReviewDecision(
  params: {
    reviewId: number;
    decision: 'completed' | 'skipped' | 'snoozed';
    snoozeToDate?: string;
  },
  database: AscendDatabase = db,
): Promise<void> {
  const existing = await database.reviews.get(params.reviewId);
  if (!existing) return;

  const updated: ReviewRecord = {
    ...existing,
    status: params.decision,
    snoozed_to_date: params.decision === 'snoozed' ? (params.snoozeToDate ?? existing.due_date) : null,
    completed_at: params.decision === 'completed' ? new Date().toISOString() : null,
  };
  await database.reviews.put(updated);
}

/**
 * Transparent SM-2 inspired civil-date spaced repetition rating for flashcards:
 * - Again (0): reset repetitions = 0, interval = 1 day
 * - Hard (1): interval = max(1, round(prevInterval * 1.2))
 * - Good (2): reps=0 -> 1d, reps=1 -> 6d, else round(prevInterval * ease)
 * - Easy (3): reps=0 -> 4d, else round(prevInterval * ease * 1.3)
 */
export function computeNextFlashcardSchedule(params: {
  card: FlashcardRecord;
  rating: 'again' | 'hard' | 'good' | 'easy';
  todayDate: string;
}): Pick<FlashcardRecord, 'ease_factor' | 'interval_days' | 'repetitions' | 'due_date' | 'last_reviewed_at'> {
  const { card, rating, todayDate } = params;
  let ease = card.ease_factor || 2.5;
  let reps = card.repetitions || 0;
  let interval = card.interval_days || 1;

  if (rating === 'again') {
    reps = 0;
    interval = 1;
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
  } else if (rating === 'hard') {
    interval = Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
    reps += 1;
  } else if (rating === 'good') {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ease));
    reps += 1;
  } else {
    if (reps === 0) interval = 4;
    else interval = Math.max(2, Math.round(interval * ease * 1.3));
    ease = Number((ease + 0.15).toFixed(2));
    reps += 1;
  }

  return {
    ease_factor: ease,
    interval_days: interval,
    repetitions: reps,
    due_date: addDaysToIsoDate(todayDate, interval),
    last_reviewed_at: new Date().toISOString(),
  };
}

export async function rateFlashcard(
  cardId: number,
  rating: 'again' | 'hard' | 'good' | 'easy',
  todayDate = getTodayKolkataIsoDate(),
  database: AscendDatabase = db,
): Promise<void> {
  const card = await database.flashcards.get(cardId);
  if (!card) return;
  const next = computeNextFlashcardSchedule({ card, rating, todayDate });
  await database.flashcards.put({ ...card, ...next });
}
