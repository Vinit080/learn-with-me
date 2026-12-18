import { addDaysToIsoDate, compareIsoDates } from '@/domain/date';
import type { AttemptRecord, StudySessionRecord } from '@/domain/types/app';
import type { PlanDay, PlanTask, TaskProgressRecord, TaskStatus } from '@/domain/types/plan';

const DONE_STATUSES = new Set<TaskStatus>([
  'completed',
  'revised',
  'solved_independently',
  'solved_with_help',
]);

export function isTaskDoneStatus(status: TaskStatus | undefined): boolean {
  return status !== undefined && DONE_STATUSES.has(status);
}

export function getEffectiveTaskDate(
  task: PlanTask,
  progressMap: Map<string, TaskProgressRecord>,
): string {
  return progressMap.get(task.task_id)?.rescheduled_date ?? task.scheduled_date;
}

export interface DerivedDayTargets {
  originalDsaTarget: number;
  derivedDsaTarget: number;
  originalSqlTarget: number;
  derivedSqlTarget: number;
}

export function computeDerivedDayTargets(
  day: PlanDay,
  tasks: PlanTask[],
  progressMap: Map<string, TaskProgressRecord>,
): DerivedDayTargets {
  let derivedDsaTarget = 0;
  let derivedSqlTarget = 0;

  for (const task of tasks) {
    const prog = progressMap.get(task.task_id);
    if (prog?.archived_orphan || prog?.status === 'archived_orphan') continue;
    const effective = prog?.rescheduled_date ?? task.scheduled_date;
    if (effective !== day.date) continue;
    if (task.task_type === 'dsa_problem') derivedDsaTarget += 1;
    else if (task.task_type === 'sql_exercise') derivedSqlTarget += 1;
  }

  return {
    originalDsaTarget: day.dsa_target,
    derivedDsaTarget,
    originalSqlTarget: day.sql_target,
    derivedSqlTarget,
  };
}

/**
 * Returns tasks scheduled for `date`:
 * - Non-milestone tasks whose effective scheduled date equals `date`
 * - Project milestones as active windows (`effectiveStart <= date <= due_date`) without double-counting
 */
export function getTasksForDate(
  date: string,
  tasks: PlanTask[],
  progressMap: Map<string, TaskProgressRecord>,
): {
  dailyTasks: PlanTask[];
  activeMilestones: PlanTask[];
} {
  const dailyTasks: PlanTask[] = [];
  const activeMilestones: PlanTask[] = [];

  for (const task of tasks) {
    const prog = progressMap.get(task.task_id);
    if (prog?.archived_orphan || prog?.status === 'archived_orphan') continue;
    const effectiveDate = prog?.rescheduled_date ?? task.scheduled_date;

    if (task.task_type === 'project_milestone') {
      if (compareIsoDates(effectiveDate, date) <= 0 && compareIsoDates(date, task.due_date) <= 0) {
        activeMilestones.push(task);
      }
    } else if (effectiveDate === date) {
      dailyTasks.push(task);
    }
  }

  return { dailyTasks, activeMilestones };
}

export function getOverdueTasks(
  referenceDate: string,
  tasks: PlanTask[],
  progressMap: Map<string, TaskProgressRecord>,
): PlanTask[] {
  return tasks.filter((task) => {
    const prog = progressMap.get(task.task_id);
    if (prog?.archived_orphan || prog?.status === 'archived_orphan') return false;
    if (prog?.status === 'skipped' || isTaskDoneStatus(prog?.status)) return false;

    const effective = prog?.rescheduled_date ?? task.scheduled_date;
    if (task.task_type === 'project_milestone') {
      return compareIsoDates(task.due_date, referenceDate) < 0;
    }
    return compareIsoDates(effective, referenceDate) < 0;
  });
}

export function getSkippedTasks(
  tasks: PlanTask[],
  progressMap: Map<string, TaskProgressRecord>,
): PlanTask[] {
  return tasks.filter((task) => progressMap.get(task.task_id)?.status === 'skipped');
}

/**
 * Generates catch-up assignments onto `study` days >= `fromDate`, never altering `light_review` rest days.
 */
export function buildCatchUpPlan(
  overdueTasks: PlanTask[],
  days: PlanDay[],
  fromDate: string,
  maxPerDay = 3,
): Array<{ task: PlanTask; targetDate: string }> {
  const studyDays = days
    .filter((d) => d.day_type === 'study' && compareIsoDates(d.date, fromDate) >= 0)
    .map((d) => d.date);

  if (studyDays.length === 0) return [];

  const assignments: Array<{ task: PlanTask; targetDate: string }> = [];
  let dayIdx = 0;
  let assignedOnDay = 0;

  for (const task of overdueTasks) {
    if (dayIdx >= studyDays.length) break;
    assignments.push({ task, targetDate: studyDays[dayIdx]! });
    assignedOnDay += 1;
    if (assignedOnDay >= maxPerDay) {
      dayIdx += 1;
      assignedOnDay = 0;
    }
  }

  return assignments;
}

export function hasSessionOverlap(
  candidateStartIso: string,
  candidateEndIso: string,
  existingSessions: StudySessionRecord[],
): StudySessionRecord | null {
  const startMs = Date.parse(candidateStartIso);
  const endMs = Date.parse(candidateEndIso);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return null;
  }

  for (const session of existingSessions) {
    if (!session.ended_at) continue;
    const sStart = Date.parse(session.started_at);
    const sEnd = Date.parse(session.ended_at);
    if (!Number.isFinite(sStart) || !Number.isFinite(sEnd)) continue;
    // Overlap if intervals intersect strictly
    if (startMs < sEnd && endMs > sStart) {
      return session;
    }
  }
  return null;
}

/**
 * Study streak calculation rule:
 * - Active day = at least 1 logged study session OR at least 1 task completed on that civil date.
 * - `light_review` (designated rest) days do not break the streak if no study was logged.
 */
export function computeStudyStreak(params: {
  days: PlanDay[];
  sessions: StudySessionRecord[];
  progressList: TaskProgressRecord[];
  upToDate: string;
}): { currentStreak: number; activeDatesCount: number } {
  const { days, sessions, progressList, upToDate } = params;
  const activeDates = new Set<string>();
  for (const s of sessions) {
    if (s.duration_seconds > 0) activeDates.add(s.study_date);
  }
  for (const p of progressList) {
    if (p.completed_date && isTaskDoneStatus(p.status)) {
      activeDates.add(p.completed_date);
    }
  }

  const dayTypeByDate = new Map<string, PlanDay['day_type']>();
  for (const d of days) {
    dayTypeByDate.set(d.date, d.day_type);
  }

  let currentStreak = 0;
  let cursor = upToDate;
  const earliestPlanDate = days[0]?.date ?? upToDate;

  // Allow today to still be in progress without breaking yesterday's streak
  if (!activeDates.has(cursor)) {
    cursor = addDaysToIsoDate(cursor, -1);
  }

  while (compareIsoDates(cursor, earliestPlanDate) >= 0) {
    const hasActivity = activeDates.has(cursor);
    const isLightReview = dayTypeByDate.get(cursor) === 'light_review';
    if (hasActivity) {
      currentStreak += 1;
      cursor = addDaysToIsoDate(cursor, -1);
    } else if (isLightReview) {
      // Designated rest / light review day preserves streak without inflating count
      cursor = addDaysToIsoDate(cursor, -1);
    } else {
      break;
    }
  }

  return { currentStreak, activeDatesCount: activeDates.size };
}

export interface WeeklyReviewSummary {
  weekNo: number;
  phase: string;
  startDate: string;
  endDate: string;
  plannedHours: number;
  actualHours: number;
  plannedTasks: number;
  completedTasks: number;
  difficultTasks: PlanTask[];
}

export function computeWeeklySummaries(params: {
  days: PlanDay[];
  tasks: PlanTask[];
  progressMap: Map<string, TaskProgressRecord>;
  sessions: StudySessionRecord[];
  attempts: AttemptRecord[];
}): WeeklyReviewSummary[] {
  const { days, tasks, progressMap, sessions, attempts } = params;
  const weeksMap = new Map<number, PlanDay[]>();
  for (const day of days) {
    const list = weeksMap.get(day.week_no) ?? [];
    list.push(day);
    weeksMap.set(day.week_no, list);
  }

  const difficultIds = new Set<string>();
  for (const p of progressMap.values()) {
    if (p.confidence !== null && p.confidence <= 2) {
      difficultIds.add(p.task_id);
    }
  }
  for (const a of attempts) {
    if (a.outcome === 'failed' || a.outcome === 'solved_with_help') {
      difficultIds.add(a.task_id);
    }
  }

  const summaries: WeeklyReviewSummary[] = [];

  for (const [weekNo, weekDays] of Array.from(weeksMap.entries()).sort((a, b) => a[0] - b[0])) {
    const dateSet = new Set(weekDays.map((d) => d.date));
    const plannedHours = Number(
      weekDays.reduce((sum, d) => sum + d.planned_hours, 0).toFixed(2),
    );
    const actualSeconds = sessions
      .filter((s) => dateSet.has(s.study_date))
      .reduce((sum, s) => sum + s.duration_seconds, 0);

    const weekTasks = tasks.filter((t) => {
      const prog = progressMap.get(t.task_id);
      if (prog?.archived_orphan) return false;
      const eff = prog?.rescheduled_date ?? t.scheduled_date;
      return dateSet.has(eff);
    });

    const completedTasks = weekTasks.filter((t) =>
      isTaskDoneStatus(progressMap.get(t.task_id)?.status),
    ).length;

    const difficultTasks = weekTasks.filter((t) => difficultIds.has(t.task_id));

    summaries.push({
      weekNo,
      phase: weekDays[0]?.phase ?? '',
      startDate: weekDays[0]?.date ?? '',
      endDate: weekDays[weekDays.length - 1]?.date ?? '',
      plannedHours,
      actualHours: Number((actualSeconds / 3600).toFixed(2)),
      plannedTasks: weekTasks.length,
      completedTasks,
      difficultTasks,
    });
  }

  return summaries;
}
