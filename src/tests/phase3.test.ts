import { beforeEach, describe, expect, it } from 'vitest';
import { AscendDatabase } from '@/db/dexie/database';
import {
  logStudySessionSafe,
  rescheduleTaskDate,
  updateTaskProgressStatus,
} from '@/db/repositories/progressRepository';
import {
  buildCatchUpPlan,
  computeDerivedDayTargets,
  computeStudyStreak,
  getOverdueTasks,
  getTasksForDate,
  hasSessionOverlap,
} from '@/domain/calculations/planner';
import { deriveAllNodeMetrics, getNodeNeighborhood } from '@/domain/calculations/roadmap';
import type { PlanDay, PlanEdge, PlanNode, PlanTask, TaskProgressRecord } from '@/domain/types/plan';

const sampleNodes: PlanNode[] = [
  {
    plan_id: 'p1',
    node_id: 'track-dsa',
    parent_id: null,
    track: 'dsa',
    kind: 'track',
    title: 'DSA Track',
    lesson_outline: '',
    objective: '',
    resource_ids: [],
    sort_order: 1,
    start_date: '2026-12-18',
    due_date: '2026-12-22',
  },
  {
    plan_id: 'p1',
    node_id: 'mod-1',
    parent_id: 'track-dsa',
    track: 'dsa',
    kind: 'module',
    title: 'Arrays',
    lesson_outline: '',
    objective: '',
    resource_ids: [],
    sort_order: 2,
    start_date: '2026-12-18',
    due_date: '2026-12-19',
  },
  {
    plan_id: 'p1',
    node_id: 'mod-2',
    parent_id: 'track-dsa',
    track: 'dsa',
    kind: 'module',
    title: 'Sliding Window',
    lesson_outline: '',
    objective: '',
    resource_ids: [],
    sort_order: 3,
    start_date: '2026-12-20',
    due_date: '2026-12-22',
  },
  {
    plan_id: 'p1',
    node_id: 'mod-empty',
    parent_id: 'track-dsa',
    track: 'dsa',
    kind: 'module',
    title: 'Empty Module',
    lesson_outline: '',
    objective: '',
    resource_ids: [],
    sort_order: 4,
    start_date: '2026-12-21',
    due_date: '2026-12-22',
  },
];

const sampleEdges: PlanEdge[] = [
  {
    plan_id: 'p1',
    edge_id: 'e1',
    from_node_id: 'mod-1',
    to_node_id: 'mod-2',
    relationship: 'requires',
  },
];

const sampleTasks: PlanTask[] = [
  {
    plan_id: 'p1',
    task_id: 'D001',
    node_id: 'mod-1',
    task_type: 'dsa_problem',
    scheduled_date: '2026-12-18',
    due_date: '2026-12-18',
    title: 'Two Sum',
    instructions: '',
    difficulty: 'easy',
    estimated_minutes: 20,
    practice_url: null,
    resource_ids: [],
    completion_criteria: '',
    workspace_type: 'code',
    notes: '',
  },
  {
    plan_id: 'p1',
    task_id: 'D002',
    node_id: 'mod-2',
    task_type: 'dsa_problem',
    scheduled_date: '2026-12-19',
    due_date: '2026-12-19',
    title: 'Longest Substring',
    instructions: '',
    difficulty: 'medium',
    estimated_minutes: 30,
    practice_url: null,
    resource_ids: [],
    completion_criteria: '',
    workspace_type: 'code',
    notes: '',
  },
  {
    plan_id: 'p1',
    task_id: 'P01',
    node_id: 'track-dsa',
    task_type: 'project_milestone',
    scheduled_date: '2026-12-18',
    due_date: '2026-12-21',
    title: 'Milestone Window',
    instructions: '',
    difficulty: 'medium',
    estimated_minutes: 120,
    practice_url: null,
    resource_ids: [],
    completion_criteria: '',
    workspace_type: 'project',
    notes: '',
  },
];

const sampleDays: PlanDay[] = [
  {
    plan_id: 'p1',
    date: '2026-12-18',
    weekday: 'Fri',
    week_no: 1,
    phase: 'Foundation',
    planned_hours: 6,
    dsa_target: 1,
    sql_target: 0,
    application_target: 0,
    dsa_block: '',
    dsa_assignment: '',
    cs_sql_block: '',
    project_block: '',
    college_gym_rest: '',
    evening_action: '',
    day_type: 'study',
  },
  {
    plan_id: 'p1',
    date: '2026-12-19',
    weekday: 'Sat',
    week_no: 1,
    phase: 'Foundation',
    planned_hours: 6,
    dsa_target: 1,
    sql_target: 0,
    application_target: 0,
    dsa_block: '',
    dsa_assignment: '',
    cs_sql_block: '',
    project_block: '',
    college_gym_rest: '',
    evening_action: '',
    day_type: 'study',
  },
  {
    plan_id: 'p1',
    date: '2026-12-20',
    weekday: 'Sun',
    week_no: 1,
    phase: 'Foundation',
    planned_hours: 2,
    dsa_target: 0,
    sql_target: 0,
    application_target: 0,
    dsa_block: '',
    dsa_assignment: '',
    cs_sql_block: '',
    project_block: '',
    college_gym_rest: '',
    evening_action: '',
    day_type: 'light_review',
  },
  {
    plan_id: 'p1',
    date: '2026-12-21',
    weekday: 'Mon',
    week_no: 2,
    phase: 'Foundation',
    planned_hours: 6,
    dsa_target: 0,
    sql_target: 0,
    application_target: 0,
    dsa_block: '',
    dsa_assignment: '',
    cs_sql_block: '',
    project_block: '',
    college_gym_rest: '',
    evening_action: '',
    day_type: 'study',
  },
];

describe('Phase 3 Roadmap calculations & Planner scheduler', () => {
  let testDb: AscendDatabase;

  beforeEach(async () => {
    testDb = new AscendDatabase(`ascend_p3_${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  it('computes parent mastery without double-counting, N/A for empty nodes, and prerequisite blocking/override', () => {
    const initialMetrics = deriveAllNodeMetrics({
      nodes: sampleNodes,
      edges: sampleEdges,
      tasks: sampleTasks,
      progressList: [],
    });

    expect(initialMetrics.get('mod-empty')?.masteryPercent).toBeNull();
    expect(initialMetrics.get('mod-2')?.status).toBe('blocked');
    expect(initialMetrics.get('track-dsa')?.totalTasks).toBe(3);
    expect(initialMetrics.get('track-dsa')?.completedTasks).toBe(0);

    // Overriding prerequisite unblocks mod-2
    const overridden = deriveAllNodeMetrics({
      nodes: sampleNodes,
      edges: sampleEdges,
      tasks: sampleTasks,
      progressList: [],
      overriddenPairs: new Set(['mod-1::mod-2']),
    });
    expect(overridden.get('mod-2')?.status).toBe('not_started');

    // Neighborhood highlights upstream and parent
    const hood = getNodeNeighborhood('mod-2', sampleNodes, sampleEdges);
    expect(hood.highlightedNodeIds.has('mod-1')).toBe(true);
    expect(hood.highlightedNodeIds.has('track-dsa')).toBe(true);
    expect(hood.highlightedEdgeIds.has('dep-e1')).toBe(true);
  });

  it('preserves original target when rescheduling and renders milestones as windows', async () => {
    await rescheduleTaskDate(
      {
        planId: 'p1',
        taskId: 'D002',
        targetDate: '2026-12-18',
        reason: 'Pulled forward',
      },
      testDb,
    );

    const progressRows = await testDb.taskProgress.toArray();
    const progressMap = new Map(progressRows.map((p) => [p.task_id, p]));

    const day1Targets = computeDerivedDayTargets(sampleDays[0]!, sampleTasks, progressMap);
    expect(day1Targets.originalDsaTarget).toBe(1);
    expect(day1Targets.derivedDsaTarget).toBe(2);

    const day2Tasks = getTasksForDate('2026-12-19', sampleTasks, progressMap);
    expect(day2Tasks.dailyTasks).toHaveLength(0);
    expect(day2Tasks.activeMilestones.map((m) => m.task_id)).toEqual(['P01']);
  });

  it('schedules +1/+7/+21 civil revisions on completion and removes completion on status revert', async () => {
    await updateTaskProgressStatus(
      {
        planId: 'p1',
        taskId: 'D001',
        status: 'solved_independently',
        completedDate: '2026-12-18',
        revisionOffsets: [1, 7, 21],
      },
      testDb,
    );

    const revs = await testDb.reviews.toArray();
    expect(revs.map((r) => r.due_date).sort()).toEqual([
      '2026-12-19',
      '2026-12-25',
      '2027-01-08',
    ]);

    await updateTaskProgressStatus(
      {
        planId: 'p1',
        taskId: 'D001',
        status: 'not_started',
      },
      testDb,
    );
    const reverted = await testDb.taskProgress.get('p1::D001');
    expect(reverted?.completed_date).toBeNull();
    expect(reverted?.status).toBe('not_started');
  });

  it('prevents overlapping study sessions and preserves streak across light_review days', async () => {
    await logStudySessionSafe(
      {
        plan_id: 'p1',
        task_id: 'D001',
        node_id: 'mod-1',
        started_at: '2026-12-18T07:30:00+05:30',
        ended_at: '2026-12-18T09:00:00+05:30',
        duration_seconds: 5400,
        study_date: '2026-12-18',
        source: 'manual',
        notes: 'DSA block',
      },
      testDb,
    );

    await expect(
      logStudySessionSafe(
        {
          plan_id: 'p1',
          task_id: 'D001',
          node_id: 'mod-1',
          started_at: '2026-12-18T08:30:00+05:30',
          ended_at: '2026-12-18T09:30:00+05:30',
          duration_seconds: 3600,
          study_date: '2026-12-18',
          source: 'manual',
          notes: 'Overlap',
        },
        testDb,
      ),
    ).rejects.toThrow(/overlaps/i);

    const sessions = await testDb.studySessions.toArray();
    expect(hasSessionOverlap('2026-12-18T09:00:00+05:30', '2026-12-18T10:00:00+05:30', sessions)).toBeNull();

    // Active on Dec 18, active on Dec 19, light_review on Dec 20, active on Dec 21 => 3 active streak preserved across Dec 20!
    const progressList: TaskProgressRecord[] = [
      {
        key: 'p1::D002',
        plan_id: 'p1',
        task_id: 'D002',
        status: 'solved_independently',
        confidence: 4,
        rescheduled_date: null,
        override_reason: null,
        evidence_url: null,
        completed_at: '2026-12-19T10:00:00Z',
        completed_date: '2026-12-19',
        updated_at: '2026-12-19T10:00:00Z',
      },
    ];
    const streak = computeStudyStreak({
      days: sampleDays,
      sessions,
      progressList,
      upToDate: '2026-12-20',
    });
    expect(streak.currentStreak).toBe(2);

    // Catch-up mode skips light_review rest day (Dec 20) and assigns to Dec 21
    const overdue = getOverdueTasks('2026-12-20', sampleTasks, new Map());
    const catchUp = buildCatchUpPlan(overdue, sampleDays, '2026-12-20', 2);
    expect(catchUp.every((c) => c.targetDate === '2026-12-21')).toBe(true);
  });
});
