import { z } from 'zod';

export const REQUIRED_SHEETS = [
  'meta',
  'days',
  'nodes',
  'edges',
  'tasks',
  'resources',
  'sql_schema',
  'schema',
] as const;

export const EXPECTED_HEADERS: Record<(typeof REQUIRED_SHEETS)[number], readonly string[]> = {
  meta: ['key', 'value'],
  days: [
    'date',
    'weekday',
    'week_no',
    'phase',
    'planned_hours',
    'dsa_target',
    'sql_target',
    'application_target',
    'dsa_block',
    'dsa_assignment',
    'cs_sql_block',
    'project_block',
    'college_gym_rest',
    'evening_action',
    'day_type',
  ],
  nodes: [
    'node_id',
    'parent_id',
    'track',
    'kind',
    'title',
    'lesson_outline',
    'objective',
    'resource_ids',
    'sort_order',
    'start_date',
    'due_date',
  ],
  edges: ['edge_id', 'from_node_id', 'to_node_id', 'relationship'],
  tasks: [
    'task_id',
    'node_id',
    'task_type',
    'scheduled_date',
    'due_date',
    'title',
    'instructions',
    'difficulty',
    'estimated_minutes',
    'practice_url',
    'resource_ids',
    'completion_criteria',
    'workspace_type',
    'notes',
  ],
  resources: ['resource_id', 'title', 'url', 'type'],
  sql_schema: ['table_name', 'column_name', 'type'],
  schema: ['sheet', 'field', 'type', 'required', 'validation_or_meaning'],
};

export const SUPPORTED_SCHEMA_VERSION = '1.0.0';
export const MAX_WORKBOOK_BYTES = 10 * 1024 * 1024; // 10 MiB

export const trackSchema = z.enum(['dsa', 'sql', 'cs', 'design', 'projects', 'career']);
export const nodeKindSchema = z.enum(['track', 'module', 'project', 'milestone']);
export const edgeRelationshipSchema = z.enum(['recommended', 'requires']);
export const dayTypeSchema = z.enum(['study', 'light_review']);
export const taskTypeSchema = z.enum([
  'dsa_problem',
  'sql_exercise',
  'cs_lesson',
  'system_design',
  'project_milestone',
  'mock_interview',
]);
export const difficultySchema = z.enum(['easy', 'medium', 'hard', 'advanced']);
export const workspaceTypeSchema = z.enum(['code', 'sql', 'lesson', 'diagram', 'project', 'mock']);

export const REQUIRED_META_KEYS = [
  'schema_version',
  'plan_id',
  'plan_title',
  'start_date',
  'end_date',
  'target_ctc_lpa',
  'target_roles',
  'dsa_language',
  'time_zone',
  'days_count',
  'dsa_target',
  'sql_target',
  'system_design_target',
  'application_target',
  'mock_target',
  'project_milestone_target',
  'import_mode',
  'revision_offsets_days',
] as const;

export function isSafeHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const MALICIOUS_CONTENT_RE =
  /<\s*script\b|<\s*iframe\b|<\s*object\b|<\s*embed\b|\bon[a-z]+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i;

export function containsMaliciousPattern(value: string): boolean {
  return MALICIOUS_CONTENT_RE.test(value);
}

export function parseStrictInteger(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^-?\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

export function parseStrictNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function parseCsvIds(raw: unknown): string[] {
  if (raw === null || raw === undefined) return [];
  const str = String(raw).trim();
  if (!str) return [];
  return str
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function parseRevisionOffsets(raw: unknown): number[] | null {
  const str = String(raw ?? '').trim();
  if (!str) return null;
  const parts = str.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const nums: number[] = [];
  for (const part of parts) {
    const cleaned = part.startsWith('+') ? part.slice(1) : part;
    const n = parseStrictInteger(cleaned);
    if (n === null || n < 0) return null;
    nums.push(n);
  }
  return nums;
}
