import { summarizeApplications } from '@/domain/calculations/career';
import { getEffectiveTaskDate } from '@/domain/calculations/planner';
import { isTaskCompleted } from '@/domain/calculations/roadmap';
import type { ApplicationRecord, ProjectEvidenceRecord, StudySessionRecord } from '@/domain/types/app';
import type { PlanDay, PlanTask, TaskProgressRecord } from '@/domain/types/plan';

export function buildJourney(days: PlanDay[], tasks: PlanTask[], workspace: {
  progressMap: Map<string, TaskProgressRecord>;
  evidenceMap: Map<string, ProjectEvidenceRecord>;
  sessions: StudySessionRecord[];
  applications: ApplicationRecord[];
}) {
  const { progressMap, evidenceMap, sessions, applications } = workspace;
  const calendar = new Map(days.map(day => [day.date, day]));
  const scheduled = new Map<string, PlanTask[]>();
  const done = new Set<string>();
  const outside: PlanTask[] = [];

  // Count a multi-day project once on its start date, as in Weekly Review.
  for (const task of tasks) {
    const record = progressMap.get(task.task_id);
    if (record?.archived_orphan || record?.status === 'archived_orphan') continue;
    const date = getEffectiveTaskDate(task, progressMap);
    if (!calendar.has(date)) {
      outside.push(task);
      continue;
    }
    if (isTaskCompleted(task, record, evidenceMap)) done.add(task.task_id);
    const list = scheduled.get(date) ?? [];
    list.push(task);
    scheduled.set(date, list);
  }

  function summarize(group: PlanDay[]) {
    const dates = new Set(group.map(day => day.date));
    const items = group.flatMap(day => scheduled.get(day.date) ?? []);
    const submitted = summarizeApplications(applications.filter(app =>
      app.applied_date && dates.has(app.applied_date),
    )).distinctSubmittedCount;
    return {
      days: group,
      start: group[0]!.date,
      end: group[group.length - 1]!.date,
      items,
      completed: items.filter(task => done.has(task.task_id)).length,
      total: items.length,
      hours: group.reduce((total, day) => total + day.planned_hours, 0),
      logged: sessions.reduce((total, s) => total + (dates.has(s.study_date) ? s.duration_seconds : 0), 0) / 3600,
      submitted,
      target: group.reduce((total, day) => total + day.application_target, 0),
    };
  }
  const weeks = Array.from(new Set(days.map(day => day.week_no)), number => ({
    number, ...summarize(days.filter(day => day.week_no === number)),
  }));
  // Month boundaries can fall in the middle of a calendar week.
  const phases = Array.from(new Set(days.map(day => day.phase)), name => ({
    name, ...summarize(days.filter(day => day.phase === name)),
  }));
  return { phases, weeks, done, scheduled, outside, overall: days.length ? summarize(days) : null };
}
