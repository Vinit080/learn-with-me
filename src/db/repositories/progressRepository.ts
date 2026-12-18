import { db, type AscendDatabase } from '@/db/dexie/database';
import { hasSessionOverlap } from '@/domain/calculations/planner';
import { addDaysToIsoDate, getTodayKolkataIsoDate } from '@/domain/date';
import type { StudySessionRecord } from '@/domain/types/app';
import type { TaskProgressRecord, TaskStatus } from '@/domain/types/plan';

const COMPLETION_STATUSES = new Set<TaskStatus>([
  'completed',
  'revised',
  'solved_independently',
  'solved_with_help',
]);

export async function updateTaskProgressStatus(
  params: {
    planId: string;
    taskId: string;
    status: TaskStatus;
    confidence?: number | null;
    evidenceUrl?: string | null;
    completedDate?: string;
    revisionOffsets?: number[];
  },
  database: AscendDatabase = db,
): Promise<TaskProgressRecord> {
  const {
    planId,
    taskId,
    status,
    confidence,
    evidenceUrl,
    completedDate = getTodayKolkataIsoDate(),
    revisionOffsets = [1, 7, 21],
  } = params;

  const key = `${planId}::${taskId}`;
  const nowIso = new Date().toISOString();
  const isDone = COMPLETION_STATUSES.has(status);

  let updatedRecord!: TaskProgressRecord;

  await database.transaction(
    'rw',
    [database.taskProgress, database.reviews],
    async () => {
      const existing = await database.taskProgress.get(key);
      updatedRecord = {
        key,
        plan_id: planId,
        task_id: taskId,
        status,
        confidence: confidence !== undefined ? confidence : (existing?.confidence ?? null),
        rescheduled_date: existing?.rescheduled_date ?? null,
        override_reason: existing?.override_reason ?? null,
        evidence_url: evidenceUrl !== undefined ? evidenceUrl : (existing?.evidence_url ?? null),
        completed_at: isDone ? (existing?.completed_at ?? nowIso) : null,
        completed_date: isDone ? (existing?.completed_date ?? completedDate) : null,
        updated_at: nowIso,
        archived_orphan: false,
      };
      await database.taskProgress.put(updatedRecord);

      if (isDone && status !== 'revised' && revisionOffsets.length > 0) {
        const existingReviews = await database.reviews
          .where('plan_id')
          .equals(planId)
          .filter((r) => r.task_id === taskId && r.status === 'pending')
          .toArray();
        const existingOffsets = new Set(existingReviews.map((r) => r.offset_days));
        const baseDate = updatedRecord.completed_date ?? completedDate;

        for (const offset of revisionOffsets) {
          if (offset > 0 && !existingOffsets.has(offset)) {
            await database.reviews.add({
              plan_id: planId,
              task_id: taskId,
              offset_days: offset,
              due_date: addDaysToIsoDate(baseDate, offset),
              status: 'pending',
              snoozed_to_date: null,
              completed_at: null,
              created_at: nowIso,
            });
          }
        }
      }
    },
  );

  return updatedRecord;
}

export async function rescheduleTaskDate(
  params: {
    planId: string;
    taskId: string;
    targetDate: string | null;
    reason?: string;
  },
  database: AscendDatabase = db,
): Promise<void> {
  const { planId, taskId, targetDate, reason = 'User schedule adjustment' } = params;
  const key = `${planId}::${taskId}`;
  const nowIso = new Date().toISOString();
  const existing = await database.taskProgress.get(key);

  await database.taskProgress.put({
    key,
    plan_id: planId,
    task_id: taskId,
    status: existing?.status ?? 'not_started',
    confidence: existing?.confidence ?? null,
    rescheduled_date: targetDate,
    override_reason: targetDate ? reason : null,
    evidence_url: existing?.evidence_url ?? null,
    completed_at: existing?.completed_at ?? null,
    completed_date: existing?.completed_date ?? null,
    updated_at: nowIso,
    archived_orphan: existing?.archived_orphan ?? false,
  });
}

export async function batchRescheduleTasks(
  planId: string,
  assignments: Array<{ taskId: string; targetDate: string; reason: string }>,
  database: AscendDatabase = db,
): Promise<void> {
  await database.transaction('rw', database.taskProgress, async () => {
    for (const item of assignments) {
      await rescheduleTaskDate(
        {
          planId,
          taskId: item.taskId,
          targetDate: item.targetDate,
          reason: item.reason,
        },
        database,
      );
    }
  });
}

export async function savePrerequisiteOverride(
  params: {
    planId: string;
    fromNodeId: string;
    toNodeId: string;
    reason: string;
  },
  database: AscendDatabase = db,
): Promise<void> {
  const { planId, fromNodeId, toNodeId, reason } = params;
  const key = `${planId}::${fromNodeId}::${toNodeId}`;
  await database.prerequisiteOverrides.put({
    key,
    plan_id: planId,
    from_node_id: fromNodeId,
    to_node_id: toNodeId,
    reason: reason.trim(),
    created_at: new Date().toISOString(),
  });
}

export async function removePrerequisiteOverride(
  planId: string,
  fromNodeId: string,
  toNodeId: string,
  database: AscendDatabase = db,
): Promise<void> {
  await database.prerequisiteOverrides.delete(`${planId}::${fromNodeId}::${toNodeId}`);
}

export async function logStudySessionSafe(
  session: Omit<StudySessionRecord, 'id'>,
  database: AscendDatabase = db,
): Promise<number> {
  if (!session.ended_at) {
    throw new Error('Study session must include an end timestamp.');
  }
  const startMs = Date.parse(session.started_at);
  const endMs = Date.parse(session.ended_at);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    throw new Error('End time must be strictly after start time.');
  }

  const existing = await database.studySessions
    .where('plan_id')
    .equals(session.plan_id)
    .toArray();

  const conflict = hasSessionOverlap(session.started_at, session.ended_at, existing);
  if (conflict) {
    throw new Error(
      `Session overlaps an existing logged session (${conflict.started_at} – ${conflict.ended_at}).`,
    );
  }

  const id = await database.studySessions.add(session);
  return id;
}

export async function upsertScopedNote(
  params: {
    planId: string;
    scopeType: 'node' | 'task' | 'day' | 'general';
    scopeId: string;
    title: string;
    markdown: string;
    bookmarked?: boolean;
  },
  database: AscendDatabase = db,
): Promise<void> {
  const existing = await database.notes
    .where('plan_id')
    .equals(params.planId)
    .filter((n) => n.scope_type === params.scopeType && n.scope_id === params.scopeId)
    .first();

  await database.notes.put({
    id: existing?.id,
    plan_id: params.planId,
    scope_type: params.scopeType,
    scope_id: params.scopeId,
    title: params.title,
    markdown: params.markdown,
    bookmarked: params.bookmarked ?? existing?.bookmarked ?? false,
    updated_at: new Date().toISOString(),
  });
}
