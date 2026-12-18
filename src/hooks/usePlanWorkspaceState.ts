import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useSharedWorkspaceContext } from '@/contexts/PlanWorkspaceContext';
import { db } from '@/db/dexie/database';
import type {
  ApplicationRecord,
  AttemptRecord,
  MockFeedbackRecord,
  NoteRecord,
  PrerequisiteOverrideRecord,
  ProjectEvidenceRecord,
  ReviewRecord,
  StudySessionRecord,
} from '@/domain/types/app';
import type { TaskProgressRecord } from '@/domain/types/plan';

export interface PlanWorkspaceState {
  loading: boolean;
  progressList: TaskProgressRecord[];
  progressMap: Map<string, TaskProgressRecord>;
  sessions: StudySessionRecord[];
  reviews: ReviewRecord[];
  attempts: AttemptRecord[];
  overrides: PrerequisiteOverrideRecord[];
  overriddenPairs: Set<string>;
  evidenceList: ProjectEvidenceRecord[];
  evidenceMap: Map<string, ProjectEvidenceRecord>;
  notes: NoteRecord[];
  applications: ApplicationRecord[];
  mockFeedback: MockFeedbackRecord[];
}

export function usePlanWorkspaceStateLive(
  planId: string | null,
  enabled = true,
): PlanWorkspaceState {
  const raw = useLiveQuery(async () => {
    if (!enabled || !planId) {
      return {
        progressList: [],
        sessions: [],
        reviews: [],
        attempts: [],
        overrides: [],
        evidenceList: [],
        notes: [],
        applications: [],
        mockFeedback: [],
      };
    }
    const [
      progressList,
      sessions,
      reviews,
      attempts,
      overrides,
      evidenceList,
      notes,
      applications,
      mockFeedback,
    ] = await Promise.all([
      db.taskProgress.where('plan_id').equals(planId).toArray(),
      db.studySessions.where('plan_id').equals(planId).toArray(),
      db.reviews.where('plan_id').equals(planId).toArray(),
      db.attempts.where('plan_id').equals(planId).toArray(),
      db.prerequisiteOverrides.where('plan_id').equals(planId).toArray(),
      db.projectEvidence.where('plan_id').equals(planId).toArray(),
      db.notes.where('plan_id').equals(planId).toArray(),
      db.applications.where('plan_id').equals(planId).toArray(),
      db.mockFeedback.where('plan_id').equals(planId).toArray(),
    ]);

    return {
      progressList,
      sessions,
      reviews,
      attempts,
      overrides,
      evidenceList,
      notes,
      applications,
      mockFeedback,
    };
  }, [planId, enabled]);

  return useMemo(() => {
    if (!raw) {
      return {
        loading: enabled,
        progressList: [],
        progressMap: new Map(),
        sessions: [],
        reviews: [],
        attempts: [],
        overrides: [],
        overriddenPairs: new Set(),
        evidenceList: [],
        evidenceMap: new Map(),
        notes: [],
        applications: [],
        mockFeedback: [],
      };
    }

    const progressMap = new Map<string, TaskProgressRecord>();
    for (const p of raw.progressList) {
      progressMap.set(p.task_id, p);
    }

    const evidenceMap = new Map<string, ProjectEvidenceRecord>();
    for (const ev of raw.evidenceList) {
      evidenceMap.set(ev.task_id, ev);
    }

    const overriddenPairs = new Set<string>();
    for (const ov of raw.overrides) {
      overriddenPairs.add(`${ov.from_node_id}::${ov.to_node_id}`);
    }

    return {
      loading: false,
      ...raw,
      progressMap,
      evidenceMap,
      overriddenPairs,
    };
  }, [raw, enabled]);
}

export function usePlanWorkspaceState(planId: string | null): PlanWorkspaceState {
  const shared = useSharedWorkspaceContext(planId);
  const local = usePlanWorkspaceStateLive(planId, shared === null);
  return shared ?? local;
}
