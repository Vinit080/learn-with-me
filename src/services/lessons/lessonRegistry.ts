import { CS_LESSONS_BATCH_1 } from '@/content/lessons/csLessonsBatch1';
import { CS_LESSONS_BATCH_2 } from '@/content/lessons/csLessonsBatch2';
import { CS_LESSONS_BATCH_3 } from '@/content/lessons/csLessonsBatch3';
import {
  DESIGN_CASE_LESSONS,
  PROJECT_MILESTONE_LESSONS,
} from '@/content/lessons/designAndProjectCases';
import { DSA_MODULE_LESSONS } from '@/content/lessons/dsaModules';
import { SQL_MODULE_LESSONS } from '@/content/lessons/sqlModules';
import { ALL_ROLE_ADVANCED_LESSONS } from '@/content/roadmaps/roleAdvancedLessons';
import type { LessonDocument } from '@/domain/types/lesson';
import type { NoteRecord } from '@/domain/types/app';
import type { PlanNode, PlanResource, PlanTask } from '@/domain/types/plan';

const ALL_LESSONS: LessonDocument[] = [
  ...DSA_MODULE_LESSONS,
  ...SQL_MODULE_LESSONS,
  ...CS_LESSONS_BATCH_1,
  ...CS_LESSONS_BATCH_2,
  ...CS_LESSONS_BATCH_3,
  ...DESIGN_CASE_LESSONS,
  ...PROJECT_MILESTONE_LESSONS,
  ...ALL_ROLE_ADVANCED_LESSONS,
];

const LESSON_MAP = new Map<string, LessonDocument>(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson]),
);

export function getAllLessons(): LessonDocument[] {
  return ALL_LESSONS;
}

export function getLessonById(id: string | null | undefined): LessonDocument | null {
  if (!id) return null;
  return LESSON_MAP.get(id) ?? null;
}

export function resolveLessonForTaskOrNode(params: {
  task?: PlanTask | null;
  node?: PlanNode | null;
}): LessonDocument | null {
  const { task, node } = params;
  if (task) {
    const directTaskLesson = LESSON_MAP.get(task.task_id);
    if (directTaskLesson) return directTaskLesson;
    const nodeLesson = LESSON_MAP.get(task.node_id);
    if (nodeLesson) return nodeLesson;
  }
  if (node) {
    return LESSON_MAP.get(node.node_id) ?? null;
  }
  return null;
}

export interface LessonCoverageSummary {
  totalLessonsAuthored: number;
  csCovered: number;
  csTotal: number;
  dsaModulesCovered: number;
  dsaModulesTotal: number;
  sqlModulesCovered: number;
  sqlModulesTotal: number;
  designCovered: number;
  designTotal: number;
  milestonesCovered: number;
  milestonesTotal: number;
}

export function computeLessonCoverage(
  nodes: PlanNode[],
  tasks: PlanTask[],
): LessonCoverageSummary {
  const csTasks = tasks.filter((t) => t.task_type === 'cs_lesson');
  const designTasks = tasks.filter((t) => t.task_type === 'system_design');
  const milestoneTasks = tasks.filter((t) => t.task_type === 'project_milestone');
  const dsaModules = nodes.filter((n) => n.track === 'dsa' && n.kind === 'module');
  const sqlModules = nodes.filter((n) => n.track === 'sql' && n.kind === 'module');

  return {
    totalLessonsAuthored: ALL_LESSONS.length,
    csCovered: csTasks.filter((t) => LESSON_MAP.has(t.task_id)).length,
    csTotal: csTasks.length,
    dsaModulesCovered: dsaModules.filter((n) => LESSON_MAP.has(n.node_id)).length,
    dsaModulesTotal: dsaModules.length,
    sqlModulesCovered: sqlModules.filter((n) => LESSON_MAP.has(n.node_id)).length,
    sqlModulesTotal: sqlModules.length,
    designCovered: designTasks.filter((t) => LESSON_MAP.has(t.task_id)).length,
    designTotal: designTasks.length,
    milestonesCovered: milestoneTasks.filter((t) => LESSON_MAP.has(t.task_id)).length,
    milestonesTotal: milestoneTasks.length,
  };
}

export interface LocalSearchHit {
  kind: 'lesson' | 'task' | 'note' | 'resource';
  id: string;
  title: string;
  subtitle: string;
  targetRoute: string;
}

export function searchLocalKnowledge(params: {
  query: string;
  tasks: PlanTask[];
  resources: PlanResource[];
  notes: NoteRecord[];
}): LocalSearchHit[] {
  const q = params.query.trim().toLowerCase();
  if (!q) return [];
  const hits: LocalSearchHit[] = [];

  for (const lesson of ALL_LESSONS) {
    const bodyText = lesson.sections.map((s) => `${s.heading} ${s.bodyMarkdown}`).join(' ');
    const hay = `${lesson.id} ${lesson.title} ${bodyText} ${lesson.pitfalls.join(' ')}`.toLowerCase();
    if (hay.includes(q)) {
      hits.push({
        kind: 'lesson',
        id: lesson.id,
        title: lesson.title,
        subtitle: `${lesson.kind} · ${lesson.id}`,
        targetRoute: `/learn?lesson=${encodeURIComponent(lesson.id)}`,
      });
    }
  }

  for (const task of params.tasks) {
    const hay = `${task.task_id} ${task.title} ${task.instructions} ${task.notes}`.toLowerCase();
    if (hay.includes(q)) {
      hits.push({
        kind: 'task',
        id: task.task_id,
        title: task.title,
        subtitle: `${task.task_type} · ${task.scheduled_date}`,
        targetRoute:
          task.workspace_type === 'code' || task.workspace_type === 'sql'
            ? `/practice?task=${encodeURIComponent(task.task_id)}`
            : `/learn?task=${encodeURIComponent(task.task_id)}`,
      });
    }
  }

  for (const note of params.notes) {
    const hay = `${note.title} ${note.markdown} ${note.scope_id}`.toLowerCase();
    if (hay.includes(q)) {
      hits.push({
        kind: 'note',
        id: String(note.id ?? note.scope_id),
        title: note.title || note.scope_id,
        subtitle: `Note (${note.scope_type})`,
        targetRoute: `/revision?tab=notebook&scope=${encodeURIComponent(note.scope_id)}`,
      });
    }
  }

  for (const res of params.resources) {
    const hay = `${res.resource_id} ${res.title} ${res.url}`.toLowerCase();
    if (hay.includes(q)) {
      hits.push({
        kind: 'resource',
        id: res.resource_id,
        title: res.title,
        subtitle: `${res.type} · ${res.url}`,
        targetRoute: res.url,
      });
    }
  }

  return hits.slice(0, 30);
}
