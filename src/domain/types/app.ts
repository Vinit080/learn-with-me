export type ColorSchemePreference = 'dark' | 'light' | 'light dark';

export interface UserPreferences {
  id: 'default';
  active_plan_id: string | null;
  selected_date: string | null; // null = live Asia/Kolkata today
  color_scheme: ColorSchemePreference;
  reduced_motion: boolean;
  browser_notifications_opt_in: boolean;
  updated_at: string;
}

export interface StudySessionRecord {
  id?: number;
  plan_id: string;
  task_id: string | null;
  node_id: string | null;
  started_at: string; // ISO instant
  ended_at: string | null; // ISO instant
  duration_seconds: number;
  study_date: string; // YYYY-MM-DD civil date in Asia/Kolkata
  source: 'timer' | 'manual';
  notes: string;
}

export interface AttemptRecord {
  id?: number;
  plan_id: string;
  task_id: string;
  attempt_no: number;
  outcome: 'attempted' | 'solved_independently' | 'solved_with_help' | 'failed';
  duration_seconds: number;
  code_language: string;
  code_snapshot: string;
  notes: string;
  evidence_url: string | null;
  created_at: string;
  attempt_date: string; // YYYY-MM-DD
}

export interface ReviewRecord {
  id?: number;
  plan_id: string;
  task_id: string;
  offset_days: number;
  due_date: string; // YYYY-MM-DD
  status: 'pending' | 'completed' | 'skipped' | 'snoozed';
  snoozed_to_date: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface FlashcardRecord {
  id?: number;
  plan_id: string;
  node_id: string | null;
  task_id: string | null;
  front: string;
  back: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  due_date: string; // YYYY-MM-DD
  last_reviewed_at: string | null;
}

export interface NoteRecord {
  id?: number;
  plan_id: string;
  scope_type: 'node' | 'task' | 'day' | 'general';
  scope_id: string;
  title: string;
  markdown: string;
  bookmarked: boolean;
  updated_at: string;
}

export interface ProjectEvidenceRecord {
  key: string; // `${plan_id}::${task_id}`
  plan_id: string;
  task_id: string;
  node_id: string;
  github_url: string | null;
  test_results: string;
  benchmark_notes: string;
  hours_logged: number;
  blockers: string;
  user_affirmed: boolean;
  updated_at: string;
}

export type ApplicationStage =
  | 'draft'
  | 'applied'
  | 'oa'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export interface ApplicationRecord {
  id?: number;
  plan_id: string;
  company: string;
  role: string;
  location: string;
  job_url: string | null;
  applied_date: string | null; // YYYY-MM-DD
  stage: ApplicationStage;
  referral_contact: string;
  referral_history: string;
  follow_up_date: string | null;
  ctc_lpa: number | null;
  base_lpa: number | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface MockFeedbackRecord {
  id?: number;
  plan_id: string;
  task_id: string | null;
  mock_date: string; // YYYY-MM-DD
  title: string;
  dsa_score: number | null;
  cs_score: number | null;
  project_score: number | null;
  communication_score: number | null;
  feedback: string;
  next_action: string;
  created_at: string;
}

export interface LessonContentRecord {
  key: string; // `${content_id}`
  content_id: string;
  version: string;
  title: string;
  markdown: string;
  updated_at: string;
}

export interface PrerequisiteOverrideRecord {
  key: string; // `${plan_id}::${from_node_id}::${to_node_id}`
  plan_id: string;
  from_node_id: string;
  to_node_id: string;
  reason: string;
  created_at: string;
}

export interface AscendBackupPayload {
  backup_schema_version: '1.0.0';
  app: 'ascend';
  exported_at: string;
  plans: unknown[];
  days: unknown[];
  nodes: unknown[];
  edges: unknown[];
  tasks: unknown[];
  resources: unknown[];
  sqlSchema: unknown[];
  taskProgress: TaskProgressRecord[];
  attempts: AttemptRecord[];
  studySessions: StudySessionRecord[];
  reviews: ReviewRecord[];
  flashcards: FlashcardRecord[];
  notes: NoteRecord[];
  projectEvidence: ProjectEvidenceRecord[];
  applications: ApplicationRecord[];
  mockFeedback: MockFeedbackRecord[];
  prerequisiteOverrides: PrerequisiteOverrideRecord[];
  preferences: UserPreferences[];
  importHistory: unknown[];
}

import type { TaskProgressRecord } from './plan';
