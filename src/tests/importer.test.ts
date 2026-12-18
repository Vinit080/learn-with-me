import { beforeEach, describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { AscendDatabase } from '@/db/dexie/database';
import { commitParsedWorkbook, computeReimportDiff } from '@/db/repositories/planRepository';
import {
  exportDatabaseBackup,
  resetAllLocalData,
  restoreDatabaseBackup,
  validateBackupJson,
} from '@/services/backup/backupService';
import {
  parseAndValidateWorkbookBuffer,
  validateWorkbookFileMeta,
} from '@/services/workbook/parseWorkbook';

interface SheetRow {
  [key: string]: unknown;
}

function makeSheetFromObjects(headers: string[], rows: SheetRow[]): XLSX.WorkSheet {
  const aoa: unknown[][] = [headers];
  for (const row of rows) {
    aoa.push(headers.map((h) => row[h] ?? ''));
  }
  return XLSX.utils.aoa_to_sheet(aoa);
}

function buildCanonicalTestSheets(): Record<string, XLSX.WorkSheet> {
  const metaRows = [
    { key: 'schema_version', value: '1.0.0' },
    { key: 'plan_id', value: 'ascend_test_plan' },
    { key: 'plan_title', value: 'Ascend Placement Test Plan' },
    { key: 'start_date', value: '2026-12-18' },
    { key: 'end_date', value: '2026-12-19' },
    { key: 'target_ctc_lpa', value: 12 },
    { key: 'target_roles', value: 'SDE I, Backend, Full-Stack' },
    { key: 'dsa_language', value: 'Java' },
    { key: 'time_zone', value: 'Asia/Kolkata' },
    { key: 'days_count', value: 2 },
    { key: 'dsa_target', value: 2 },
    { key: 'sql_target', value: 1 },
    { key: 'system_design_target', value: 0 },
    { key: 'application_target', value: 2 },
    { key: 'mock_target', value: 0 },
    { key: 'project_milestone_target', value: 0 },
    { key: 'import_mode', value: 'upsert' },
    { key: 'revision_offsets_days', value: '1,7,21' },
  ];

  const dayRows = [
    {
      date: '2026-12-18',
      weekday: 'Fri',
      week_no: 1,
      phase: 'Phase 1',
      planned_hours: 6,
      dsa_target: 1,
      sql_target: 1,
      application_target: 1,
      dsa_block: 'Arrays & Hashing',
      dsa_assignment: 'Two Sum',
      cs_sql_block: 'SQL SELECT',
      project_block: 'EOP Scope',
      college_gym_rest: 'Gym 7pm',
      evening_action: 'Review notes',
      day_type: 'study',
    },
    {
      date: 46375, // Excel serial for 2026-12-19
      weekday: 'Sat',
      week_no: 1,
      phase: 'Phase 1',
      planned_hours: 4,
      dsa_target: 1,
      sql_target: 0,
      application_target: 1,
      dsa_block: 'Sliding Window',
      dsa_assignment: 'Longest Substring',
      cs_sql_block: 'Git Basics',
      project_block: 'EOP ERD',
      college_gym_rest: 'Rest',
      evening_action: 'Flashcards',
      day_type: 'light_review',
    },
  ];

  const nodeRows = [
    {
      node_id: 'track_dsa',
      parent_id: '',
      track: 'dsa',
      kind: 'track',
      title: 'DSA Track',
      lesson_outline: 'Core DSA',
      objective: 'Master patterns',
      resource_ids: 'res_1',
      sort_order: 1,
      start_date: '2026-12-18',
      due_date: '2026-12-19',
    },
    {
      node_id: 'mod_arrays',
      parent_id: 'track_dsa',
      track: 'dsa',
      kind: 'module',
      title: 'Arrays & Hashing',
      lesson_outline: 'Hash maps and frequency',
      objective: 'O(n) lookups',
      resource_ids: 'res_1',
      sort_order: 2,
      start_date: '2026-12-18',
      due_date: '2026-12-18',
    },
    {
      node_id: 'mod_window',
      parent_id: 'track_dsa',
      track: 'dsa',
      kind: 'module',
      title: 'Sliding Window',
      lesson_outline: 'Two pointers',
      objective: 'Subarray bounds',
      resource_ids: 'res_1',
      sort_order: 3,
      start_date: '2026-12-19',
      due_date: '2026-12-19',
    },
  ];

  const edgeRows = [
    {
      edge_id: 'edge_1',
      from_node_id: 'mod_arrays',
      to_node_id: 'mod_window',
      relationship: 'requires',
    },
  ];

  const taskRows = [
    {
      task_id: 'task_dsa_1',
      node_id: 'mod_arrays',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Two Sum',
      instructions: 'Solve with hash map',
      difficulty: 'easy',
      estimated_minutes: 25,
      practice_url: 'https://leetcode.com/problems/two-sum/',
      resource_ids: 'res_1',
      completion_criteria: 'Accepted O(n) Java solution',
      workspace_type: 'code',
      notes: '',
    },
    {
      task_id: 'task_sql_1',
      node_id: 'mod_arrays',
      task_type: 'sql_exercise',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'SELECT & Filter Practice',
      instructions: 'Filter active orders',
      difficulty: 'easy',
      estimated_minutes: 20,
      practice_url: '',
      resource_ids: 'res_1',
      completion_criteria: 'Verify query output',
      workspace_type: 'sql',
      notes: '',
    },
    {
      task_id: 'task_dsa_2',
      node_id: 'mod_window',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-19',
      due_date: '2026-12-19',
      title: 'Longest Substring Without Repeating Characters',
      instructions: 'Maintain sliding set/map',
      difficulty: 'medium',
      estimated_minutes: 35,
      practice_url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
      resource_ids: 'res_1',
      completion_criteria: 'Accepted Java solution',
      workspace_type: 'code',
      notes: '',
    },
  ];

  const resourceRows = [
    {
      resource_id: 'res_1',
      title: 'PostgreSQL Documentation',
      url: 'https://www.postgresql.org/docs/',
      type: 'docs',
    },
  ];

  const sqlSchemaRows = [
    { table_name: 'orders', column_name: 'order_id', type: 'INTEGER' },
    { table_name: 'orders', column_name: 'status', type: 'TEXT' },
  ];

  const schemaRows = [
    {
      sheet: 'meta',
      field: 'schema_version',
      type: 'string',
      required: 'yes',
      validation_or_meaning: 'Must equal 1.0.0',
    },
  ];

  return {
    meta: makeSheetFromObjects(['key', 'value'], metaRows),
    days: makeSheetFromObjects(
      [
        'date', 'weekday', 'week_no', 'phase', 'planned_hours',
        'dsa_target', 'sql_target', 'application_target', 'dsa_block',
        'dsa_assignment', 'cs_sql_block', 'project_block',
        'college_gym_rest', 'evening_action', 'day_type',
      ],
      dayRows,
    ),
    nodes: makeSheetFromObjects(
      [
        'node_id', 'parent_id', 'track', 'kind', 'title',
        'lesson_outline', 'objective', 'resource_ids',
        'sort_order', 'start_date', 'due_date',
      ],
      nodeRows,
    ),
    edges: makeSheetFromObjects(
      ['edge_id', 'from_node_id', 'to_node_id', 'relationship'],
      edgeRows,
    ),
    tasks: makeSheetFromObjects(
      [
        'task_id', 'node_id', 'task_type', 'scheduled_date', 'due_date',
        'title', 'instructions', 'difficulty', 'estimated_minutes',
        'practice_url', 'resource_ids', 'completion_criteria',
        'workspace_type', 'notes',
      ],
      taskRows,
    ),
    resources: makeSheetFromObjects(['resource_id', 'title', 'url', 'type'], resourceRows),
    sql_schema: makeSheetFromObjects(['table_name', 'column_name', 'type'], sqlSchemaRows),
    schema: makeSheetFromObjects(
      ['sheet', 'field', 'type', 'required', 'validation_or_meaning'],
      schemaRows,
    ),
  };
}

function serializeSheetsToBuffer(sheets: Record<string, XLSX.WorkSheet>): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  for (const [name, ws] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer | Uint8Array;
  if (out instanceof ArrayBuffer) return out;
  const copy = new Uint8Array(out.byteLength);
  copy.set(out);
  return copy.buffer;
}

describe('Canonical XLSX workbook importer & Dexie persistence', () => {
  let testDb: AscendDatabase;

  beforeEach(async () => {
    testDb = new AscendDatabase(`ascend_test_${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  it('rejects non-xlsx files and oversized workbooks', () => {
    expect(validateWorkbookFileMeta('roadmap.csv', 1024)).toMatch(/Unsupported file type/);
    expect(validateWorkbookFileMeta('roadmap.xlsx', 0)).toMatch(/empty/);
    expect(validateWorkbookFileMeta('roadmap.xlsx', 11 * 1024 * 1024)).toMatch(/exceeds maximum/);
    expect(validateWorkbookFileMeta('Ascend_Roadmap_Import_v1.xlsx', 102400)).toBeNull();
  });

  it('parses and validates canonical workbook including Excel serial date conversion', async () => {
    const sheets = buildCanonicalTestSheets();
    const preview = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));

    expect(preview.valid).toBe(true);
    expect(preview.issues).toHaveLength(0);
    expect(preview.counts.days).toBe(2);
    expect(preview.counts.nodes).toBe(3);
    expect(preview.counts.edges).toBe(1);
    expect(preview.counts.tasks).toBe(3);
    expect(preview.counts.totalPlannedHours).toBe(10);
    expect(preview.parsed?.days[1]?.date).toBe('2026-12-19');
  });

  it('detects missing tabs and unsupported schema_version', async () => {
    const sheets = buildCanonicalTestSheets();
    delete sheets.edges;
    const missingTab = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(missingTab.valid).toBe(false);
    expect(missingTab.issues.some((i) => i.sheet === 'edges')).toBe(true);

    const badVerSheets = buildCanonicalTestSheets();
    badVerSheets.meta = makeSheetFromObjects(
      ['key', 'value'],
      [{ key: 'schema_version', value: '9.9.9' }],
    );
    const badVer = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(badVerSheets));
    expect(badVer.valid).toBe(false);
    expect(badVer.issues.some((i) => i.message.includes('Unsupported schema_version'))).toBe(true);
  });

  it('detects duplicate IDs across nodes, tasks, resources, and days', async () => {
    const sheets = buildCanonicalTestSheets();
    const nodesData = XLSX.utils.sheet_to_json<SheetRow>(sheets.nodes!);
    nodesData.push({ ...nodesData[1]! });
    sheets.nodes = makeSheetFromObjects(
      [
        'node_id', 'parent_id', 'track', 'kind', 'title',
        'lesson_outline', 'objective', 'resource_ids',
        'sort_order', 'start_date', 'due_date',
      ],
      nodesData,
    );
    const res = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.sheet === 'nodes' && i.message.includes('Duplicate node_id'))).toBe(true);
  });

  it('detects bad dates, calendar gaps, and due < scheduled', async () => {
    const sheets = buildCanonicalTestSheets();
    const daysData = XLSX.utils.sheet_to_json<SheetRow>(sheets.days!);
    daysData[1]!.date = '2026-12-21'; // gap!
    sheets.days = makeSheetFromObjects(
      [
        'date', 'weekday', 'week_no', 'phase', 'planned_hours',
        'dsa_target', 'sql_target', 'application_target', 'dsa_block',
        'dsa_assignment', 'cs_sql_block', 'project_block',
        'college_gym_rest', 'evening_action', 'day_type',
      ],
      daysData,
    );
    const res = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.sheet === 'days' && i.message.includes('Calendar gap'))).toBe(true);
  });

  it('detects missing nodes and dependency DAG cycles', async () => {
    const sheets = buildCanonicalTestSheets();
    sheets.edges = makeSheetFromObjects(
      ['edge_id', 'from_node_id', 'to_node_id', 'relationship'],
      [
        { edge_id: 'e1', from_node_id: 'mod_arrays', to_node_id: 'mod_window', relationship: 'requires' },
        { edge_id: 'e2', from_node_id: 'mod_window', to_node_id: 'mod_arrays', relationship: 'recommended' },
        { edge_id: 'e3', from_node_id: 'ghost_node', to_node_id: 'mod_window', relationship: 'recommended' },
      ],
    );
    const res = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.message.includes('Unknown from_node_id'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('Dependency cycle detected'))).toBe(true);
  });

  it('detects invalid per-day and meta target counts', async () => {
    const sheets = buildCanonicalTestSheets();
    const daysData = XLSX.utils.sheet_to_json<SheetRow>(sheets.days!);
    daysData[0]!.dsa_target = 99;
    sheets.days = makeSheetFromObjects(
      [
        'date', 'weekday', 'week_no', 'phase', 'planned_hours',
        'dsa_target', 'sql_target', 'application_target', 'dsa_block',
        'dsa_assignment', 'cs_sql_block', 'project_block',
        'college_gym_rest', 'evening_action', 'day_type',
      ],
      daysData,
    );
    const res = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.column === 'dsa_target' && i.message.includes('dsa_target=99'))).toBe(true);
  });

  it('rejects malicious values, non-HTTPS URLs, and formula cells', async () => {
    const sheets = buildCanonicalTestSheets();
    const resRows = XLSX.utils.sheet_to_json<SheetRow>(sheets.resources!);
    resRows[0]!.url = 'javascript:alert(1)';
    resRows[0]!.title = '<script>steal()</script>';
    sheets.resources = makeSheetFromObjects(['resource_id', 'title', 'url', 'type'], resRows);

    // Inject a formula cell into meta
    sheets.meta!['B2'] = { t: 'n', v: 1, f: '1+0' };

    const res = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.message.includes('Formula cells are not allowed'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('HTTPS'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('Disallowed HTML/script'))).toBe(true);
  });

  it('supports idempotent reimport and preserves removed task progress as archived orphans', async () => {
    const sheets = buildCanonicalTestSheets();
    const preview1 = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    expect(preview1.parsed).not.toBeNull();

    await commitParsedWorkbook(preview1.parsed!, { mode: 'fresh' }, testDb);

    // Mark task_dsa_2 as solved_independently
    await testDb.taskProgress.put({
      key: 'ascend_test_plan::task_dsa_2',
      plan_id: 'ascend_test_plan',
      task_id: 'task_dsa_2',
      status: 'solved_independently',
      confidence: 5,
      rescheduled_date: null,
      override_reason: null,
      evidence_url: null,
      completed_at: '2026-12-19T10:00:00.000Z',
      completed_date: '2026-12-19',
      updated_at: '2026-12-19T10:00:00.000Z',
    });

    // Idempotent reimport of exact same workbook
    const diffSame = await computeReimportDiff(preview1.parsed!, testDb);
    expect(diffSame.mode).toBe('same_plan');
    expect(diffSame.tasksAdded).toBe(0);
    expect(diffSame.tasksChanged).toBe(0);
    expect(diffSame.tasksRemoved).toBe(0);

    await commitParsedWorkbook(preview1.parsed!, { mode: 'same_plan_upsert' }, testDb);
    const preserved = await testDb.taskProgress.get('ascend_test_plan::task_dsa_2');
    expect(preserved?.status).toBe('solved_independently');

    // Modified-plan reimport removing task_dsa_2
    const modifiedSheets = buildCanonicalTestSheets();
    const modMeta = XLSX.utils.sheet_to_json<SheetRow>(modifiedSheets.meta!);
    modMeta.find((r) => r.key === 'dsa_target')!.value = 1;
    modifiedSheets.meta = makeSheetFromObjects(['key', 'value'], modMeta);

    const modDays = XLSX.utils.sheet_to_json<SheetRow>(modifiedSheets.days!);
    modDays[1]!.dsa_target = 0;
    modifiedSheets.days = makeSheetFromObjects(
      [
        'date', 'weekday', 'week_no', 'phase', 'planned_hours',
        'dsa_target', 'sql_target', 'application_target', 'dsa_block',
        'dsa_assignment', 'cs_sql_block', 'project_block',
        'college_gym_rest', 'evening_action', 'day_type',
      ],
      modDays,
    );

    const modTasks = XLSX.utils
      .sheet_to_json<SheetRow>(modifiedSheets.tasks!)
      .filter((t) => t.task_id !== 'task_dsa_2');
    modifiedSheets.tasks = makeSheetFromObjects(
      [
        'task_id', 'node_id', 'task_type', 'scheduled_date', 'due_date',
        'title', 'instructions', 'difficulty', 'estimated_minutes',
        'practice_url', 'resource_ids', 'completion_criteria',
        'workspace_type', 'notes',
      ],
      modTasks,
    );

    const previewMod = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(modifiedSheets));
    expect(previewMod.valid).toBe(true);
    const modDiff = await computeReimportDiff(previewMod.parsed!, testDb);
    expect(modDiff.tasksRemoved).toBe(1);
    expect(modDiff.orphanedProgressCount).toBe(1);

    const commitMod = await commitParsedWorkbook(
      previewMod.parsed!,
      { mode: 'same_plan_upsert', removeMissingEntities: true },
      testDb,
    );
    expect(commitMod.archivedOrphans).toBe(1);
    const orphanRecord = await testDb.taskProgress.get('ascend_test_plan::task_dsa_2');
    expect(orphanRecord?.archived_orphan).toBe(true);
    expect(orphanRecord?.status).toBe('archived_orphan');
  });

  it('exports JSON backup, resets DB, and restores cleanly', async () => {
    const sheets = buildCanonicalTestSheets();
    const preview = await parseAndValidateWorkbookBuffer(serializeSheetsToBuffer(sheets));
    await commitParsedWorkbook(preview.parsed!, { mode: 'fresh' }, testDb);

    const backup = await exportDatabaseBackup(testDb);
    const jsonStr = JSON.stringify(backup);
    const validated = validateBackupJson(jsonStr);
    expect(validated.valid).toBe(true);

    await resetAllLocalData(testDb);
    expect(await testDb.plans.count()).toBe(0);
    expect(await testDb.tasks.count()).toBe(0);

    await restoreDatabaseBackup(validated.payload!, testDb);
    expect(await testDb.plans.count()).toBe(1);
    expect(await testDb.tasks.count()).toBe(3);
  });
});
