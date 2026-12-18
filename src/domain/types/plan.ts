export type TrackType = 'dsa' | 'sql' | 'cs' | 'design' | 'projects' | 'career';
export type NodeKind = 'track' | 'module' | 'project' | 'milestone';
export type EdgeRelationship = 'recommended' | 'requires';
export type DayType = 'study' | 'light_review';

export type TaskType =
  | 'dsa_problem'
  | 'sql_exercise'
  | 'cs_lesson'
  | 'system_design'
  | 'project_milestone'
  | 'mock_interview';

export type TaskDifficulty = 'easy' | 'medium' | 'hard' | 'advanced';
export type WorkspaceType = 'code' | 'sql' | 'lesson' | 'diagram' | 'project' | 'mock';

export interface PlanMeta {
  schema_version: string;
  plan_id: string;
  plan_title: string;
  start_date: string;
  end_date: string;
  target_ctc_lpa: number;
  target_roles: string;
  dsa_language: string;
  time_zone: string;
  days_count: number;
  dsa_target: number;
  sql_target: number;
  system_design_target: number;
  application_target: number;
  mock_target: number;
  project_milestone_target: number;
  import_mode: string;
  revision_offsets_days: number[];
}

export interface PlanRecord extends PlanMeta {
  fingerprint: string;
  imported_at: string;
}

export interface PlanDay {
  plan_id: string;
  date: string;
  weekday: string;
  week_no: number;
  phase: string;
  planned_hours: number;
  dsa_target: number;
  sql_target: number;
  application_target: number;
  dsa_block: string;
  dsa_assignment: string;
  cs_sql_block: string;
  project_block: string;
  college_gym_rest: string;
  evening_action: string;
  day_type: DayType;
}

export interface PlanNode {
  plan_id: string;
  node_id: string;
  parent_id: string | null;
  track: TrackType;
  kind: NodeKind;
  title: string;
  lesson_outline: string;
  objective: string;
  resource_ids: string[];
  sort_order: number;
  start_date: string;
  due_date: string;
}

export interface PlanEdge {
  plan_id: string;
  edge_id: string;
  from_node_id: string;
  to_node_id: string;
  relationship: EdgeRelationship;
}

export interface PlanTask {
  plan_id: string;
  task_id: string;
  node_id: string;
  task_type: TaskType;
  scheduled_date: string;
  due_date: string;
  title: string;
  instructions: string;
  difficulty: TaskDifficulty;
  estimated_minutes: number | null;
  practice_url: string | null;
  resource_ids: string[];
  completion_criteria: string;
  workspace_type: WorkspaceType;
  notes: string;
}

export interface PlanResource {
  plan_id: string;
  resource_id: string;
  title: string;
  url: string;
  type: string;
}

export interface SqlSchemaColumn {
  plan_id: string;
  table_name: string;
  column_name: string;
  type: string;
}

export interface SchemaDocRow {
  sheet: string;
  field: string;
  type: string;
  required: string;
  validation_or_meaning: string;
}

export type TaskStatus =
  | 'not_started'
  | 'in_progress'
  | 'attempted'
  | 'solved_independently'
  | 'solved_with_help'
  | 'completed'
  | 'revised'
  | 'skipped'
  | 'archived_orphan';

export interface TaskProgressRecord {
  key: string; // `${plan_id}::${task_id}`
  plan_id: string;
  task_id: string;
  status: TaskStatus;
  confidence: number | null;
  rescheduled_date: string | null;
  override_reason: string | null;
  evidence_url: string | null;
  completed_at: string | null;
  completed_date: string | null; // YYYY-MM-DD civil date in Asia/Kolkata
  updated_at: string;
  archived_orphan?: boolean;
}

export interface ImportIssue {
  severity: 'error' | 'warning';
  sheet: string;
  row: number;
  column: string;
  value: string;
  message: string;
  suggestion: string;
}

export interface ParsedWorkbook {
  meta: PlanMeta;
  days: PlanDay[];
  nodes: PlanNode[];
  edges: PlanEdge[];
  tasks: PlanTask[];
  resources: PlanResource[];
  sqlSchema: SqlSchemaColumn[];
  schemaDocs: SchemaDocRow[];
  fingerprint: string;
}

export interface ReimportDiff {
  mode: 'fresh' | 'same_plan' | 'different_plan';
  existingPlanId?: string;
  existingPlanTitle?: string;
  daysAdded: number;
  daysChanged: number;
  daysRemoved: number;
  nodesAdded: number;
  nodesChanged: number;
  nodesRemoved: number;
  tasksAdded: number;
  tasksChanged: number;
  tasksRemoved: number;
  orphanedProgressCount: number;
  removedTaskIds: string[];
}

export interface ImportPreviewResult {
  valid: boolean;
  issues: ImportIssue[];
  parsed: ParsedWorkbook | null;
  counts: {
    days: number;
    nodes: number;
    edges: number;
    tasks: number;
    resources: number;
    sqlSchemaColumns: number;
    dsaTasks: number;
    sqlTasks: number;
    csTasks: number;
    designTasks: number;
    milestoneTasks: number;
    mockTasks: number;
    totalPlannedHours: number;
    totalApplicationTarget: number;
  };
  dateRange: {
    start: string;
    end: string;
  } | null;
  reimportDiff: ReimportDiff | null;
}

export interface ImportHistoryRecord {
  id?: number;
  plan_id: string;
  plan_title: string;
  schema_version: string;
  fingerprint: string;
  mode: 'fresh' | 'same_plan_upsert' | 'different_plan_separate' | 'different_plan_replace' | 'different_plan_merge';
  imported_at: string;
  counts: ImportPreviewResult['counts'];
}
