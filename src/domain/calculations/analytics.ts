import {
  computeMockAverageScore,
  computeOfferSummary,
  summarizeApplications,
} from '@/domain/calculations/career';
import { TRACK_LABELS, TRACK_ORDER } from '@/domain/calculations/roadmap';
import type {
  ApplicationRecord,
  AttemptRecord,
  MockFeedbackRecord,
  ReviewRecord,
  StudySessionRecord,
} from '@/domain/types/app';
import type {
  PlanDay,
  PlanNode,
  PlanRecord,
  PlanTask,
  TaskProgressRecord,
  TaskStatus,
  TrackType,
} from '@/domain/types/plan';

const DONE_STATUSES = new Set<TaskStatus>([
  'completed',
  'revised',
  'solved_independently',
  'solved_with_help',
]);

export interface RatioMetric {
  numerator: number;
  denominator: number;
  /** null when denominator <= 0 (zero-safe) */
  percent: number | null;
}

export function makeRatio(numerator: number, denominator: number): RatioMetric {
  if (denominator <= 0) {
    return { numerator, denominator: 0, percent: null };
  }
  const clampedNum = Math.max(0, numerator);
  return {
    numerator: clampedNum,
    denominator,
    percent: Number(((clampedNum / denominator) * 100).toFixed(1)),
  };
}

export interface AnalyticsFilter {
  startDate: string;
  endDate: string;
  track: TrackType | 'all';
}

export interface WeeklyTrendPoint {
  weekLabel: string;
  weekNo: number;
  plannedHours: number;
  studiedHours: number;
  completedCount: number;
  scheduledCount: number;
}

export interface TrackBreakdownRow {
  track: TrackType;
  label: string;
  completed: number;
  total: number;
  percent: number | null;
}

export interface DsaPatternRow {
  nodeId: string;
  title: string;
  solved: number;
  independentlySolved: number;
  total: number;
  percent: number | null;
}

export interface HeatmapDayCell {
  date: string;
  weekNo: number;
  dayType: PlanDay['day_type'];
  plannedHours: number;
  studiedHours: number;
  completions: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface AnalyticsSnapshot {
  studiedHours: number;
  plannedHours: number;
  hoursRatio: RatioMetric;
  dsaUniqueSolved: RatioMetric;
  dsaSolvedIndependently: number;
  dsaSolvedWithHelp: number;
  sqlDone: RatioMetric;
  csLessonsDone: RatioMetric;
  designCasesDone: RatioMetric;
  milestonesDone: RatioMetric;
  mocksDone: RatioMetric;
  applicationsSubmitted: RatioMetric;
  applicationsDraftExcluded: number;
  applicationsDuplicateIgnored: number;
  /** Activity by actual completion date within filter bounds */
  completionsInRangeCount: number;
  /** Scheduled tasks due on/before todayIso that are completed */
  adherenceDueTotal: number;
  adherenceDueCompleted: number;
  adherencePercent: number | null;
  mockAverageScore: number | null;
  offerTargetMet: boolean;
  highestOfferCtc: number | null;
  weeklyTrends: WeeklyTrendPoint[];
  trackBreakdown: TrackBreakdownRow[];
  dsaPatterns: DsaPatternRow[];
  stageSnapshot: Array<{ stage: string; count: number }>;
  heatmapDays: HeatmapDayCell[];
  completedReviewsCount: number;
  pendingReviewsCount: number;
}

export function computeAnalyticsSnapshot(params: {
  plan: PlanRecord;
  days: PlanDay[];
  nodes: PlanNode[];
  tasks: PlanTask[];
  progressList: TaskProgressRecord[];
  sessions: StudySessionRecord[];
  reviews: ReviewRecord[];
  attempts: AttemptRecord[];
  applications: ApplicationRecord[];
  mockFeedback: MockFeedbackRecord[];
  filter: AnalyticsFilter;
  referenceTodayIso: string;
}): AnalyticsSnapshot {
  const {
    plan,
    days,
    nodes,
    tasks,
    progressList,
    sessions,
    reviews,
    applications,
    mockFeedback,
    filter,
    referenceTodayIso,
  } = params;

  const progressByTaskId = new Map<string, TaskProgressRecord>();
  for (const p of progressList) {
    if (!p.archived_orphan) {
      progressByTaskId.set(p.task_id, p);
    }
  }

  const nodeTrackMap = new Map<string, TrackType>();
  for (const n of nodes) {
    nodeTrackMap.set(n.node_id, n.track);
  }

  const inDateRange = (isoDate: string | null | undefined): boolean => {
    if (!isoDate) return false;
    return isoDate >= filter.startDate && isoDate <= filter.endDate;
  };

  // Filter days by date bounds
  const filteredDays = days.filter((d) => inDateRange(d.date));
  const plannedHours = Number(
    filteredDays.reduce((acc, d) => acc + (d.planned_hours || 0), 0).toFixed(1),
  );

  // Filter tasks by track & scheduled_date bounds for scoped denominators
  const matchesTrack = (task: PlanTask): boolean => {
    if (filter.track === 'all') return true;
    return nodeTrackMap.get(task.node_id) === filter.track;
  };

  const scopedTasks = tasks.filter(
    (t) => matchesTrack(t) && inDateRange(t.scheduled_date),
  );

  const taskMap = new Map<string, PlanTask>(tasks.map((t) => [t.task_id, t]));

  // Study sessions scoped by study_date (and optionally task's track if track filter active)
  const scopedSessions = sessions.filter((s) => {
    if (!inDateRange(s.study_date)) return false;
    if (filter.track === 'all') return true;
    const nodeTrack = s.node_id ? nodeTrackMap.get(s.node_id) : undefined;
    const taskTrack = s.task_id ? nodeTrackMap.get(taskMap.get(s.task_id)?.node_id ?? '') : undefined;
    return (nodeTrack ?? taskTrack) === filter.track;
  });

  const studiedHours = Number(
    (scopedSessions.reduce((acc, s) => acc + Math.max(0, s.duration_seconds), 0) / 3600).toFixed(1),
  );

  // Deduplicated task completions by task_id (revisions or multiple attempts NEVER inflate unique solved!)
  const isTaskDone = (taskId: string): boolean => {
    const status = progressByTaskId.get(taskId)?.status;
    return status !== undefined && DONE_STATUSES.has(status);
  };

  const dsaTasks = scopedTasks.filter((t) => t.task_type === 'dsa_problem');
  const dsaDoneTasks = dsaTasks.filter((t) => isTaskDone(t.task_id));
  const dsaSolvedIndependently = dsaDoneTasks.filter(
    (t) => progressByTaskId.get(t.task_id)?.status === 'solved_independently',
  ).length;
  const dsaSolvedWithHelp = dsaDoneTasks.filter(
    (t) => progressByTaskId.get(t.task_id)?.status === 'solved_with_help',
  ).length;

  const sqlTasks = scopedTasks.filter((t) => t.task_type === 'sql_exercise');
  const csTasks = scopedTasks.filter((t) => t.task_type === 'cs_lesson');
  const designTasks = scopedTasks.filter((t) => t.task_type === 'system_design');
  const milestoneTasks = scopedTasks.filter((t) => t.task_type === 'project_milestone');
  const mockTasks = scopedTasks.filter((t) => t.task_type === 'mock_interview');

  // If full plan date window & all tracks selected, validate against canonical plan targets cleanly,
  // while using exact scoped counts so filtered ranges never divide by stale targets.
  const isFullUnfiltered =
    filter.track === 'all' &&
    filter.startDate <= plan.start_date &&
    filter.endDate >= plan.end_date;

  const dsaDenom = isFullUnfiltered && plan.dsa_target > 0 ? plan.dsa_target : dsaTasks.length;
  const sqlDenom = isFullUnfiltered && plan.sql_target > 0 ? plan.sql_target : sqlTasks.length;
  const designDenom =
    isFullUnfiltered && plan.system_design_target > 0
      ? plan.system_design_target
      : designTasks.length;
  const milestoneDenom =
    isFullUnfiltered && plan.project_milestone_target > 0
      ? plan.project_milestone_target
      : milestoneTasks.length;
  const mockDenom = isFullUnfiltered && plan.mock_target > 0 ? plan.mock_target : mockTasks.length;

  // Applications scoped by applied_date when submitted (drafts stay excluded from submitted count)
  const scopedApps = applications.filter((a) =>
    a.stage === 'draft' ? true : !a.applied_date || inDateRange(a.applied_date),
  );
  const appSummary = summarizeApplications(scopedApps);

  // Activity completions by completed_date (distinct from scheduled_date!)
  let completionsInRangeCount = 0;
  const completionsByDate = new Map<string, number>();
  for (const p of progressByTaskId.values()) {
    if (!DONE_STATUSES.has(p.status) || !p.completed_date) continue;
    const t = taskMap.get(p.task_id);
    if (!t || !matchesTrack(t)) continue;
    if (inDateRange(p.completed_date)) {
      completionsInRangeCount += 1;
      completionsByDate.set(
        p.completed_date,
        (completionsByDate.get(p.completed_date) ?? 0) + 1,
      );
    }
  }

  // Schedule adherence up to referenceTodayIso within filtered window
  const effectiveDueCutoff =
    referenceTodayIso < filter.endDate ? referenceTodayIso : filter.endDate;
  const dueTasks = scopedTasks.filter((t) => t.scheduled_date <= effectiveDueCutoff);
  const adherenceDueCompleted = dueTasks.filter((t) => isTaskDone(t.task_id)).length;
  const adherencePercent =
    dueTasks.length > 0
      ? Number(((adherenceDueCompleted / dueTasks.length) * 100).toFixed(1))
      : null;

  // Weekly trends
  const weekBuckets = new Map<
    number,
    { plannedHours: number; studiedHours: number; completedCount: number; scheduledCount: number }
  >();
  const dayToWeek = new Map<string, number>();
  for (const d of filteredDays) {
    dayToWeek.set(d.date, d.week_no);
    const cur = weekBuckets.get(d.week_no) ?? {
      plannedHours: 0,
      studiedHours: 0,
      completedCount: 0,
      scheduledCount: 0,
    };
    cur.plannedHours += d.planned_hours || 0;
    weekBuckets.set(d.week_no, cur);
  }
  for (const s of scopedSessions) {
    const wk = dayToWeek.get(s.study_date);
    if (wk === undefined) continue;
    const cur = weekBuckets.get(wk);
    if (cur) cur.studiedHours += s.duration_seconds / 3600;
  }
  for (const t of scopedTasks) {
    const wk = dayToWeek.get(t.scheduled_date);
    if (wk !== undefined) {
      const cur = weekBuckets.get(wk);
      if (cur) cur.scheduledCount += 1;
    }
  }
  for (const [date, count] of completionsByDate.entries()) {
    const wk = dayToWeek.get(date);
    if (wk !== undefined) {
      const cur = weekBuckets.get(wk);
      if (cur) cur.completedCount += count;
    }
  }

  const weeklyTrends: WeeklyTrendPoint[] = Array.from(weekBuckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([weekNo, stats]) => ({
      weekNo,
      weekLabel: `W${weekNo}`,
      plannedHours: Number(stats.plannedHours.toFixed(1)),
      studiedHours: Number(stats.studiedHours.toFixed(1)),
      completedCount: stats.completedCount,
      scheduledCount: stats.scheduledCount,
    }));

  // Track breakdown across all 6 tracks (ignoring track filter for comparison, but respecting date bounds)
  const trackBreakdown: TrackBreakdownRow[] = TRACK_ORDER.map((track) => {
    const trackTasks = tasks.filter(
      (t) => nodeTrackMap.get(t.node_id) === track && inDateRange(t.scheduled_date),
    );
    const done = trackTasks.filter((t) => isTaskDone(t.task_id)).length;
    const ratio = makeRatio(done, trackTasks.length);
    return {
      track,
      label: TRACK_LABELS[track],
      completed: ratio.numerator,
      total: ratio.denominator,
      percent: ratio.percent,
    };
  });

  // DSA pattern breakdown (DSA module nodes)
  const dsaModuleNodes = nodes
    .filter((n) => n.track === 'dsa' && n.kind === 'module')
    .sort((a, b) => a.sort_order - b.sort_order);

  const dsaPatterns: DsaPatternRow[] = dsaModuleNodes.map((mod) => {
    const modTasks = tasks.filter(
      (t) => t.node_id === mod.node_id && t.task_type === 'dsa_problem' && inDateRange(t.scheduled_date),
    );
    const solved = modTasks.filter((t) => isTaskDone(t.task_id)).length;
    const independentlySolved = modTasks.filter(
      (t) => progressByTaskId.get(t.task_id)?.status === 'solved_independently',
    ).length;
    const r = makeRatio(solved, modTasks.length);
    return {
      nodeId: mod.node_id,
      title: mod.title,
      solved: r.numerator,
      independentlySolved,
      total: r.denominator,
      percent: r.percent,
    };
  });

  // Current status snapshot funnel
  const stageSnapshot = [
    { stage: 'Applied', count: appSummary.byStage.applied },
    { stage: 'OA', count: appSummary.byStage.oa },
    { stage: 'Interview', count: appSummary.byStage.interview },
    { stage: 'Offer', count: appSummary.byStage.offer },
    { stage: 'Rejected', count: appSummary.byStage.rejected },
    { stage: 'Withdrawn', count: appSummary.byStage.withdrawn },
  ];

  // Heatmap across filtered days
  const studyHoursByDate = new Map<string, number>();
  for (const s of scopedSessions) {
    studyHoursByDate.set(
      s.study_date,
      (studyHoursByDate.get(s.study_date) ?? 0) + s.duration_seconds / 3600,
    );
  }
  const heatmapDays: HeatmapDayCell[] = filteredDays.map((d) => {
    const hrs = Number((studyHoursByDate.get(d.date) ?? 0).toFixed(2));
    const comps = completionsByDate.get(d.date) ?? 0;
    const score = hrs + comps * 0.5;
    const intensity: HeatmapDayCell['intensity'] =
      score === 0 ? 0 : score < 1.5 ? 1 : score < 3.5 ? 2 : score < 6 ? 3 : 4;
    return {
      date: d.date,
      weekNo: d.week_no,
      dayType: d.day_type,
      plannedHours: d.planned_hours,
      studiedHours: hrs,
      completions: comps,
      intensity,
    };
  });

  // Mock average
  const scoredMocks = mockFeedback
    .map((m) => computeMockAverageScore(m).average)
    .filter((v): v is number => v !== null);
  const mockAverageScore =
    scoredMocks.length > 0
      ? Number((scoredMocks.reduce((a, b) => a + b, 0) / scoredMocks.length).toFixed(2))
      : null;

  const offerSummary = computeOfferSummary(applications, plan.target_ctc_lpa);

  return {
    studiedHours,
    plannedHours,
    hoursRatio: makeRatio(studiedHours, plannedHours),
    dsaUniqueSolved: makeRatio(dsaDoneTasks.length, dsaDenom),
    dsaSolvedIndependently,
    dsaSolvedWithHelp,
    sqlDone: makeRatio(sqlTasks.filter((t) => isTaskDone(t.task_id)).length, sqlDenom),
    csLessonsDone: makeRatio(
      csTasks.filter((t) => isTaskDone(t.task_id)).length,
      csTasks.length,
    ),
    designCasesDone: makeRatio(
      designTasks.filter((t) => isTaskDone(t.task_id)).length,
      designDenom,
    ),
    milestonesDone: makeRatio(
      milestoneTasks.filter((t) => isTaskDone(t.task_id)).length,
      milestoneDenom,
    ),
    mocksDone: makeRatio(mockTasks.filter((t) => isTaskDone(t.task_id)).length, mockDenom),
    applicationsSubmitted: makeRatio(
      appSummary.distinctSubmittedCount,
      plan.application_target,
    ),
    applicationsDraftExcluded: appSummary.draftCount,
    applicationsDuplicateIgnored: appSummary.duplicateSubmittedCount,
    completionsInRangeCount,
    adherenceDueTotal: dueTasks.length,
    adherenceDueCompleted,
    adherencePercent,
    mockAverageScore,
    offerTargetMet: offerSummary.targetMet,
    highestOfferCtc: offerSummary.highestCtcLpa,
    weeklyTrends,
    trackBreakdown,
    dsaPatterns,
    stageSnapshot,
    heatmapDays,
    completedReviewsCount: reviews.filter((r) => r.status === 'completed').length,
    pendingReviewsCount: reviews.filter((r) => r.status === 'pending' || r.status === 'snoozed')
      .length,
  };
}

export function buildProgressReportMarkdown(
  plan: PlanRecord,
  snap: AnalyticsSnapshot,
  filter: AnalyticsFilter,
): string {
  const pct = (r: RatioMetric) => (r.percent !== null ? `${r.percent}%` : 'N/A');
  const lines = [
    `# Ascend Progress Report — ${plan.plan_title}`,
    '',
    `- **Plan ID**: \`${plan.plan_id}\``,
    `- **Window Filter**: ${filter.startDate} to ${filter.endDate} (Track: ${filter.track})`,
    `- **Target CTC / Roles**: ₹${plan.target_ctc_lpa} LPA · ${plan.target_roles}`,
    '',
    '## Headline Metrics (Strict Numerator / Denominator)',
    `- **Study Hours**: ${snap.studiedHours}h / ${snap.plannedHours}h (${pct(snap.hoursRatio)})`,
    `- **Unique DSA Solved**: ${snap.dsaUniqueSolved.numerator} / ${snap.dsaUniqueSolved.denominator} (${pct(snap.dsaUniqueSolved)}) — ${snap.dsaSolvedIndependently} independent, ${snap.dsaSolvedWithHelp} with help`,
    `- **SQL Exercises**: ${snap.sqlDone.numerator} / ${snap.sqlDone.denominator} (${pct(snap.sqlDone)})`,
    `- **CS Lessons (separate from module guides)**: ${snap.csLessonsDone.numerator} / ${snap.csLessonsDone.denominator} (${pct(snap.csLessonsDone)})`,
    `- **System Design Cases**: ${snap.designCasesDone.numerator} / ${snap.designCasesDone.denominator} (${pct(snap.designCasesDone)})`,
    `- **Project Milestones Affirmed**: ${snap.milestonesDone.numerator} / ${snap.milestonesDone.denominator} (${pct(snap.milestonesDone)})`,
    `- **Mock Interviews Completed**: ${snap.mocksDone.numerator} / ${snap.mocksDone.denominator} (${pct(snap.mocksDone)})${snap.mockAverageScore !== null ? ` · Avg rubric ${snap.mockAverageScore}/10` : ''}`,
    `- **Submitted Applications (Distinct)**: ${snap.applicationsSubmitted.numerator} / ${snap.applicationsSubmitted.denominator} (${pct(snap.applicationsSubmitted)}) · ${snap.applicationsDraftExcluded} drafts excluded`,
    `- **Schedule Adherence (due up to today)**: ${snap.adherenceDueCompleted} / ${snap.adherenceDueTotal} (${snap.adherencePercent !== null ? `${snap.adherencePercent}%` : 'N/A'})`,
    '',
    '## Track Breakdown',
    ...snap.trackBreakdown.map(
      (t) => `- **${t.label}**: ${t.completed} / ${t.total} (${t.percent !== null ? `${t.percent}%` : 'N/A'})`,
    ),
    '',
    '## Current Application Snapshot',
    ...snap.stageSnapshot.map((s) => `- **${s.stage}**: ${s.count}`),
    '',
  ];
  return lines.join('\n');
}
