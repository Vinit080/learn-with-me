import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/dexie/database';
import { createApplication, saveMockFeedback } from '@/db/repositories/careerRepository';
import { recordPracticeAttempt } from '@/db/repositories/practiceRepository';
import { logStudySessionSafe, updateTaskProgressStatus } from '@/db/repositories/progressRepository';
import {
  buildProgressReportMarkdown,
  computeAnalyticsSnapshot,
} from '@/domain/calculations/analytics';
import type { PlanDay, PlanNode, PlanRecord, PlanTask } from '@/domain/types/plan';

function makeFixture(): {
  plan: PlanRecord;
  days: PlanDay[];
  nodes: PlanNode[];
  tasks: PlanTask[];
} {
  const plan: PlanRecord = {
    schema_version: '1.0.0',
    plan_id: 'p-analytics',
    plan_title: 'Analytics Fixture',
    start_date: '2026-12-18',
    end_date: '2026-12-22',
    target_ctc_lpa: 12,
    target_roles: 'SDE I',
    dsa_language: 'Java',
    time_zone: 'Asia/Kolkata',
    days_count: 5,
    dsa_target: 2,
    sql_target: 1,
    system_design_target: 1,
    application_target: 10,
    mock_target: 1,
    project_milestone_target: 1,
    import_mode: 'canonical',
    revision_offsets_days: [1, 7, 21],
    fingerprint: 'fp-a',
    imported_at: new Date().toISOString(),
  };

  const days: PlanDay[] = ['2026-12-18', '2026-12-19', '2026-12-20'].map((date, idx) => ({
    plan_id: plan.plan_id,
    date,
    weekday: 'Fri',
    week_no: 1,
    phase: 'P1',
    planned_hours: 6,
    dsa_target: 1,
    sql_target: 0,
    application_target: 0,
    dsa_block: 'Arrays',
    dsa_assignment: 'D001',
    cs_sql_block: 'CS01-1',
    project_block: 'P01',
    college_gym_rest: 'Normal',
    evening_action: 'Revise',
    day_type: idx === 2 ? 'light_review' : 'study',
  }));

  const nodes: PlanNode[] = [
    {
      plan_id: plan.plan_id,
      node_id: 'DSA-01',
      parent_id: null,
      track: 'dsa',
      kind: 'module',
      title: 'Arrays & Hashing',
      lesson_outline: 'Arrays',
      objective: 'Hashing',
      resource_ids: [],
      sort_order: 1,
      start_date: '2026-12-18',
      due_date: '2026-12-20',
    },
    {
      plan_id: plan.plan_id,
      node_id: 'CS-01',
      parent_id: null,
      track: 'cs',
      kind: 'module',
      title: 'OS & Processes',
      lesson_outline: 'OS',
      objective: 'OS',
      resource_ids: [],
      sort_order: 2,
      start_date: '2026-12-18',
      due_date: '2026-12-20',
    },
  ];

  const tasks: PlanTask[] = [
    {
      plan_id: plan.plan_id,
      task_id: 'D001',
      node_id: 'DSA-01',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Two Sum',
      instructions: 'Solve in O(n)',
      difficulty: 'easy',
      estimated_minutes: 30,
      source_ref: '',
      status_default: 'planned',
    },
    {
      plan_id: plan.plan_id,
      task_id: 'D002',
      node_id: 'DSA-01',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-20',
      due_date: '2026-12-20',
      title: 'Group Anagrams',
      instructions: 'Frequency signature',
      difficulty: 'medium',
      estimated_minutes: 45,
      source_ref: '',
      status_default: 'planned',
    },
    {
      plan_id: plan.plan_id,
      task_id: 'CS01-1',
      node_id: 'CS-01',
      task_type: 'cs_lesson',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Process vs Thread',
      instructions: 'Study isolation',
      difficulty: 'easy',
      estimated_minutes: 25,
      source_ref: '',
      status_default: 'planned',
    },
    {
      plan_id: plan.plan_id,
      task_id: 'S001',
      node_id: 'DSA-01',
      task_type: 'sql_exercise',
      scheduled_date: '2026-12-19',
      due_date: '2026-12-19',
      title: 'Filter tasks',
      instructions: 'SELECT',
      difficulty: 'easy',
      estimated_minutes: 20,
      source_ref: '',
      status_default: 'planned',
    },
  ];

  return { plan, days, nodes, tasks };
}

describe('Phase 6 Strict Analytics & Numerator/Denominator Engine', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it('produces strict zero ratios on empty activity and zero-safe null percentages on empty filter', () => {
    const { plan, days, nodes, tasks } = makeFixture();

    const empty = computeAnalyticsSnapshot({
      plan,
      days,
      nodes,
      tasks,
      progressList: [],
      sessions: [],
      reviews: [],
      attempts: [],
      applications: [],
      mockFeedback: [],
      filter: { startDate: '2026-12-18', endDate: '2026-12-22', track: 'all' },
      referenceTodayIso: '2026-12-18',
    });

    expect(empty.studiedHours).toBe(0);
    expect(empty.plannedHours).toBe(18);
    expect(empty.dsaUniqueSolved).toEqual({ numerator: 0, denominator: 2, percent: 0 });
    expect(empty.csLessonsDone).toEqual({ numerator: 0, denominator: 1, percent: 0 });
    expect(empty.applicationsSubmitted).toEqual({ numerator: 0, denominator: 10, percent: 0 });
    expect(empty.adherenceDueTotal).toBe(2); // D001 & CS01-1 scheduled on 2026-12-18
    expect(empty.adherenceDueCompleted).toBe(0);

    // Filter window with 0 matching days/tasks -> percent is null (never NaN)
    const outOfRange = computeAnalyticsSnapshot({
      plan,
      days,
      nodes,
      tasks,
      progressList: [],
      sessions: [],
      reviews: [],
      attempts: [],
      applications: [],
      mockFeedback: [],
      filter: { startDate: '2027-06-01', endDate: '2027-06-10', track: 'all' },
      referenceTodayIso: '2026-12-18',
    });
    expect(outOfRange.hoursRatio.percent).toBeNull();
    expect(outOfRange.adherencePercent).toBeNull();
  });

  it('never double-counts DSA solves across multiple attempts/revisions and separates completion vs schedule dates', async () => {
    const { plan, days, nodes, tasks } = makeFixture();

    // Two attempts on D001 -> still 1 unique solved problem!
    await recordPracticeAttempt({
      planId: plan.plan_id,
      taskId: 'D001',
      outcome: 'failed',
      durationSeconds: 900,
      codeLanguage: 'Java',
      codeSnapshot: '// fail',
      notes: '',
      attemptDate: '2026-12-18',
    });
    await recordPracticeAttempt({
      planId: plan.plan_id,
      taskId: 'D001',
      outcome: 'solved_independently',
      durationSeconds: 1200,
      codeLanguage: 'Java',
      codeSnapshot: '// pass',
      notes: '',
      attemptDate: '2026-12-18',
    });
    // Later marked revised -> still 1 unique DSA solved!
    await updateTaskProgressStatus({
      planId: plan.plan_id,
      taskId: 'D001',
      status: 'revised',
      completedDate: '2026-12-18',
    });

    // Complete future task D002 on 2026-12-18 (activity date 2026-12-18 vs scheduled_date 2026-12-20)
    await updateTaskProgressStatus({
      planId: plan.plan_id,
      taskId: 'D002',
      status: 'solved_with_help',
      completedDate: '2026-12-18',
    });

    await logStudySessionSafe({
      plan_id: plan.plan_id,
      task_id: 'D001',
      node_id: 'DSA-01',
      started_at: '2026-12-18T08:00:00+05:30',
      ended_at: '2026-12-18T10:00:00+05:30',
      duration_seconds: 7200,
      study_date: '2026-12-18',
      source: 'manual',
      notes: 'Morning block',
    });

    // Applications: 1 draft + 2 duplicate submitted + 1 distinct submitted = 2 distinct submitted
    await createApplication({
      planId: plan.plan_id,
      company: 'DraftCo',
      role: 'SDE',
      stage: 'draft',
    });
    await createApplication({
      planId: plan.plan_id,
      company: 'Flipkart',
      role: 'SDE 1',
      stage: 'applied',
      appliedDate: '2026-12-18',
    });
    await createApplication({
      planId: plan.plan_id,
      company: 'flipkart ',
      role: 'SDE  1',
      stage: 'oa',
      appliedDate: '2026-12-18',
    });

    await saveMockFeedback({
      planId: plan.plan_id,
      taskId: null,
      mockDate: '2026-12-18',
      title: 'Mock 1',
      dsaScore: 8,
      csScore: null,
      projectScore: 7,
      communicationScore: null,
      feedback: 'Good',
      nextAction: 'More graphs',
    });

    const [progressList, sessions, reviews, attempts, applications, mockFeedback] = await Promise.all([
      db.taskProgress.where('plan_id').equals(plan.plan_id).toArray(),
      db.studySessions.where('plan_id').equals(plan.plan_id).toArray(),
      db.reviews.where('plan_id').equals(plan.plan_id).toArray(),
      db.attempts.where('plan_id').equals(plan.plan_id).toArray(),
      db.applications.where('plan_id').equals(plan.plan_id).toArray(),
      db.mockFeedback.where('plan_id').equals(plan.plan_id).toArray(),
    ]);

    const snap = computeAnalyticsSnapshot({
      plan,
      days,
      nodes,
      tasks,
      progressList,
      sessions,
      reviews,
      attempts,
      applications,
      mockFeedback,
      filter: { startDate: '2026-12-18', endDate: '2026-12-22', track: 'all' },
      referenceTodayIso: '2026-12-18',
    });

    expect(snap.studiedHours).toBe(2);
    expect(snap.dsaUniqueSolved.numerator).toBe(2);
    expect(snap.dsaUniqueSolved.denominator).toBe(2);
    expect(snap.csLessonsDone.numerator).toBe(0); // module/DSA completion never inflates CS lessons
    expect(snap.applicationsSubmitted.numerator).toBe(1);
    expect(snap.applicationsDraftExcluded).toBe(1);
    expect(snap.applicationsDuplicateIgnored).toBe(1);
    expect(snap.mockAverageScore).toBe(7.5);
    expect(snap.completionsInRangeCount).toBe(2);

    const md = buildProgressReportMarkdown(plan, snap, {
      startDate: '2026-12-18',
      endDate: '2026-12-22',
      track: 'all',
    });
    expect(md).toContain('Unique DSA Solved');
    expect(md).toContain('2 / 2 (100%)');
  });
});
