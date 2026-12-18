import { describe, expect, it } from 'vitest';
import { weeklyGuide } from '@/content/roadmaps/weeklyGuide';
import { AscendDatabase } from '@/db/dexie/database';
import { learnerDatabaseName, learnerStorageKey, listLearners, saveLearner } from '@/db/learners';
import { updateTaskProgressStatus } from '@/db/repositories/progressRepository';
import { buildJourney } from '@/domain/calculations/journey';
import type { ApplicationRecord } from '@/domain/types/app';
import { loadPlacementPlan, startPlacementPlan } from '@/services/placementPlan';
import { resolveLessonForTaskOrNode } from '@/services/lessons/lessonRegistry';

describe('Placement journey', () => {
  it('covers all scheduled tasks once, including split weeks and partial weeks', async () => {
    const plan = await loadPlacementPlan();
    const { overall, weeks, phases } = buildJourney(plan.days, plan.tasks, {
      progressMap: new Map(), evidenceMap: new Map(), sessions: [], applications: [],
    });
    expect(overall).toMatchObject({ completed: 0, total: 572, hours: 795, target: 300 });
    expect(weeks).toHaveLength(20);
    expect(weeklyGuide).toHaveLength(weeks.length);
    expect(weeks[0]?.days).toHaveLength(3);
    expect(weeks.at(-1)?.days).toHaveLength(5);
    expect(weeks.flatMap(w => w.items)).toHaveLength(572);
    expect(phases).toHaveLength(5);
    expect(phases.flatMap(p => p.items)).toHaveLength(572);
    expect(phases[1]?.start).toBe('2027-01-01');
    expect(weeks[2]?.days.map(d => d.phase)).toContain(phases[1]?.name);
    for (const task of plan.tasks) {
      if (task.task_type !== 'mock_interview') expect(resolveLessonForTaskOrNode({ task }), task.task_id).toBeTruthy();
    }
  });

  it('keeps existing progress, respects rescheduling and counts only distinct submissions', async () => {
    const db = new AscendDatabase('journey-test');
    try {
      await startPlacementPlan(db);
      const record = await updateTaskProgressStatus({ planId: 'placement-2027', taskId: 'D001', status: 'solved_independently' }, db);
      await startPlacementPlan(db);
      expect(await db.taskProgress.count()).toBe(1);
      expect(await db.importHistory.count()).toBe(1);
      const applied = { company: 'Example', role: 'SDE', stage: 'applied', applied_date: '2027-01-02' } as ApplicationRecord;
      const journey = buildJourney(await db.days.toArray(), await db.tasks.toArray(), {
        progressMap: new Map([
          ['D001', { ...record, rescheduled_date: '2027-01-02' }],
          ['D002', { ...record, archived_orphan: true }],
          ['D003', { ...record, status: 'skipped' }],
        ]),
        evidenceMap: new Map(), sessions: [],
        applications: [applied, applied, { ...applied, company: 'Draft', stage: 'draft' }],
      });
      expect(journey.overall).toMatchObject({ total: 571, completed: 1, submitted: 1 });
      expect(journey.phases[0]?.completed).toBe(0);
      expect(journey.phases[1]?.completed).toBe(1);
      expect(journey.weeks[2]).toMatchObject({ completed: 1, submitted: 1 });
    } finally {
      await db.delete();
    }
  });

  it('preserves original database and storage keys and rejects duplicate learner names', () => {
    expect(learnerDatabaseName('default')).toBe('ascend_db');
    expect(learnerDatabaseName('second')).not.toBe('ascend_db');
    expect(learnerStorageKey('timer', 'default')).toBe('timer');
    expect(learnerStorageKey('timer', 'second')).not.toBe('timer');
    saveLearner('second', ' Ada ');
    expect(() => saveLearner('third', 'ADA')).toThrow(/already/);
    expect(() => saveLearner('third', '   ')).toThrow(/name/);
    expect(listLearners()).toContainEqual({ id: 'second', name: 'Ada' });
  });
});
