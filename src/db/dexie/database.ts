import { activeLearnerId, learnerDatabaseName } from '@/db/learners';
import Dexie, { type Table } from 'dexie';
import type {
  ApplicationRecord,
  AttemptRecord,
  FlashcardRecord,
  LessonContentRecord,
  MockFeedbackRecord,
  NoteRecord,
  PrerequisiteOverrideRecord,
  ProjectEvidenceRecord,
  ReviewRecord,
  StudySessionRecord,
  UserPreferences,
} from '@/domain/types/app';
import type {
  ImportHistoryRecord,
  PlanDay,
  PlanEdge,
  PlanNode,
  PlanRecord,
  PlanResource,
  PlanTask,
  SqlSchemaColumn,
  TaskProgressRecord,
} from '@/domain/types/plan';

export class AscendDatabase extends Dexie {
  plans!: Table<PlanRecord, string>;
  days!: Table<PlanDay, [string, string]>;
  nodes!: Table<PlanNode, [string, string]>;
  edges!: Table<PlanEdge, [string, string]>;
  tasks!: Table<PlanTask, [string, string]>;
  resources!: Table<PlanResource, [string, string]>;
  sqlSchema!: Table<SqlSchemaColumn, [string, string, string]>;
  lessonContent!: Table<LessonContentRecord, string>;
  taskProgress!: Table<TaskProgressRecord, string>;
  attempts!: Table<AttemptRecord, number>;
  studySessions!: Table<StudySessionRecord, number>;
  reviews!: Table<ReviewRecord, number>;
  flashcards!: Table<FlashcardRecord, number>;
  notes!: Table<NoteRecord, number>;
  projectEvidence!: Table<ProjectEvidenceRecord, string>;
  applications!: Table<ApplicationRecord, number>;
  mockFeedback!: Table<MockFeedbackRecord, number>;
  prerequisiteOverrides!: Table<PrerequisiteOverrideRecord, string>;
  preferences!: Table<UserPreferences, string>;
  importHistory!: Table<ImportHistoryRecord, number>;

  cloudState!: Table<{ key: string; revision: number; digest: string }, string>;

  constructor(name = 'ascend_db') {
    super(name);
    this.version(1).stores({
      plans: 'plan_id, imported_at',
      days: '[plan_id+date], plan_id, date, week_no, phase',
      nodes: '[plan_id+node_id], plan_id, parent_id, track, kind',
      edges: '[plan_id+edge_id], plan_id, from_node_id, to_node_id',
      tasks: '[plan_id+task_id], plan_id, node_id, task_type, scheduled_date, due_date',
      resources: '[plan_id+resource_id], plan_id, type',
      sqlSchema: '[plan_id+table_name+column_name], plan_id, table_name',
      lessonContent: 'key, content_id, version',
      taskProgress: 'key, plan_id, task_id, status, completed_date, archived_orphan',
      attempts: '++id, plan_id, task_id, attempt_date, outcome',
      studySessions: '++id, plan_id, task_id, study_date, started_at',
      reviews: '++id, plan_id, task_id, due_date, status',
      flashcards: '++id, plan_id, node_id, task_id, due_date',
      notes: '++id, plan_id, scope_type, scope_id, bookmarked',
      projectEvidence: 'key, plan_id, task_id, node_id',
      applications: '++id, plan_id, stage, applied_date, company',
      mockFeedback: '++id, plan_id, task_id, mock_date',
      prerequisiteOverrides: 'key, plan_id, from_node_id, to_node_id',
      preferences: 'id',
      importHistory: '++id, plan_id, imported_at',
    });
    if (name.startsWith('ascend_cloud_')) this.version(2).stores({ cloudState: 'key' });
  }
}

// Bound once, before mounting React. Local profiles keep their original database and schema.
export let db = new AscendDatabase(learnerDatabaseName(activeLearnerId));

export function openAccount(id: string) {
  db = new AscendDatabase(`ascend_cloud_${id}`);
}
