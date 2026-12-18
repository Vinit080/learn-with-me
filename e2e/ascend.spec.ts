import { expect, test } from '@playwright/test';
import * as XLSX from 'xlsx';

function buildSyntheticWorkbookBuffer(): Buffer {
  const metaRows = [
    { key: 'schema_version', value: '1.0.0' },
    { key: 'plan_id', value: 'e2e_synthetic_plan' },
    { key: 'plan_title', value: 'Ascend E2E Synthetic Plan' },
    { key: 'start_date', value: '2026-12-18' },
    { key: 'end_date', value: '2026-12-19' },
    { key: 'target_ctc_lpa', value: 12 },
    { key: 'target_roles', value: 'SDE I, Backend' },
    { key: 'dsa_language', value: 'Java' },
    { key: 'time_zone', value: 'Asia/Kolkata' },
    { key: 'days_count', value: 2 },
    { key: 'dsa_target', value: 1 },
    { key: 'sql_target', value: 1 },
    { key: 'system_design_target', value: 0 },
    { key: 'application_target', value: 1 },
    { key: 'mock_target', value: 1 },
    { key: 'project_milestone_target', value: 1 },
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
      dsa_block: 'Arrays',
      dsa_assignment: 'Two Sum',
      cs_sql_block: 'CS01-1',
      project_block: 'P01',
      college_gym_rest: 'Normal',
      evening_action: 'Revise',
      day_type: 'study',
    },
    {
      date: '2026-12-19',
      weekday: 'Sat',
      week_no: 1,
      phase: 'Phase 1',
      planned_hours: 4,
      dsa_target: 0,
      sql_target: 0,
      application_target: 0,
      dsa_block: 'Review',
      dsa_assignment: 'Review',
      cs_sql_block: 'Review',
      project_block: 'P01',
      college_gym_rest: 'Rest',
      evening_action: 'Flashcards',
      day_type: 'light_review',
    },
  ];

  const nodeRows = [
    {
      node_id: 'DSA-01',
      parent_id: '',
      track: 'dsa',
      kind: 'module',
      title: 'Arrays & Hashing',
      lesson_outline: 'Hash maps',
      objective: 'O(n) lookups',
      resource_ids: 'res_1',
      sort_order: 1,
      start_date: '2026-12-18',
      due_date: '2026-12-18',
    },
    {
      node_id: 'CS-01',
      parent_id: '',
      track: 'cs',
      kind: 'module',
      title: 'Operating Systems',
      lesson_outline: 'Processes & threads',
      objective: 'Understand isolation',
      resource_ids: 'res_1',
      sort_order: 2,
      start_date: '2026-12-18',
      due_date: '2026-12-19',
    },
    {
      node_id: 'PROJ-1',
      parent_id: '',
      track: 'projects',
      kind: 'project',
      title: 'EOP Foundation',
      lesson_outline: 'Bootstrap repo',
      objective: 'Monorepo + CI',
      resource_ids: 'res_1',
      sort_order: 3,
      start_date: '2026-12-18',
      due_date: '2026-12-19',
    },
  ];

  const edgeRows = [
    {
      edge_id: 'e1',
      from_node_id: 'DSA-01',
      to_node_id: 'CS-01',
      relationship: 'recommended',
    },
  ];

  const taskRows = [
    {
      task_id: 'D001',
      node_id: 'DSA-01',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Two Sum',
      instructions: 'Solve with HashMap in O(n)',
      difficulty: 'easy',
      estimated_minutes: 30,
      practice_url: 'https://leetcode.com/problems/two-sum/',
      resource_ids: 'res_1',
      completion_criteria: 'Accepted Java solution',
      workspace_type: 'code',
      notes: '',
    },
    {
      task_id: 'S001',
      node_id: 'DSA-01',
      task_type: 'sql_exercise',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'SELECT & Filter Practice',
      instructions: 'Query tasks table',
      difficulty: 'easy',
      estimated_minutes: 20,
      practice_url: '',
      resource_ids: 'res_1',
      completion_criteria: 'SQL verified',
      workspace_type: 'sql',
      notes: '',
    },
    {
      task_id: 'CS01-1',
      node_id: 'CS-01',
      task_type: 'cs_lesson',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Process vs Thread & Memory Isolation',
      instructions: 'Complete lesson & quiz',
      difficulty: 'easy',
      estimated_minutes: 25,
      practice_url: '',
      resource_ids: 'res_1',
      completion_criteria: 'Recall quiz passed',
      workspace_type: 'lesson',
      notes: '',
    },
    {
      task_id: 'P01',
      node_id: 'PROJ-1',
      task_type: 'project_milestone',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-19',
      title: 'EOP repository setup & schema',
      instructions: 'Create clean repo + tests',
      difficulty: 'medium',
      estimated_minutes: 90,
      practice_url: '',
      resource_ids: 'res_1',
      completion_criteria: 'Affirmed with test evidence',
      workspace_type: 'project',
      notes: '',
    },
    {
      task_id: 'M01',
      node_id: 'PROJ-1',
      task_type: 'mock_interview',
      scheduled_date: '2026-12-19',
      due_date: '2026-12-19',
      title: 'Technical Mock 1',
      instructions: '45 min mock',
      difficulty: 'medium',
      estimated_minutes: 60,
      practice_url: '',
      resource_ids: 'res_1',
      completion_criteria: 'Rubric scored',
      workspace_type: 'mock',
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
    { table_name: 'tasks', column_name: 'task_id', type: 'INTEGER' },
    { table_name: 'tasks', column_name: 'status', type: 'TEXT' },
  ];

  const schemaRows = [
    {
      sheet: 'meta',
      field: 'schema_version',
      type: 'string',
      required: 'yes',
      validation_or_meaning: '1.0.0',
    },
  ];

  const toSheet = (headers: string[], rows: Record<string, unknown>[]) =>
    XLSX.utils.aoa_to_sheet([
      headers,
      ...rows.map((r) => headers.map((h) => r[h] ?? '')),
    ]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, toSheet(['key', 'value'], metaRows), 'meta');
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(
      [
        'date', 'weekday', 'week_no', 'phase', 'planned_hours',
        'dsa_target', 'sql_target', 'application_target', 'dsa_block',
        'dsa_assignment', 'cs_sql_block', 'project_block',
        'college_gym_rest', 'evening_action', 'day_type',
      ],
      dayRows,
    ),
    'days',
  );
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(
      [
        'node_id', 'parent_id', 'track', 'kind', 'title',
        'lesson_outline', 'objective', 'resource_ids', 'sort_order',
        'start_date', 'due_date',
      ],
      nodeRows,
    ),
    'nodes',
  );
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(['edge_id', 'from_node_id', 'to_node_id', 'relationship'], edgeRows),
    'edges',
  );
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(
      [
        'task_id', 'node_id', 'task_type', 'scheduled_date', 'due_date',
        'title', 'instructions', 'difficulty', 'estimated_minutes',
        'practice_url', 'resource_ids', 'completion_criteria',
        'workspace_type', 'notes',
      ],
      taskRows,
    ),
    'tasks',
  );
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(['resource_id', 'title', 'url', 'type'], resourceRows),
    'resources',
  );
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(['table_name', 'column_name', 'type'], sqlSchemaRows),
    'sql_schema',
  );
  XLSX.utils.book_append_sheet(
    wb,
    toSheet(['sheet', 'field', 'type', 'required', 'validation_or_meaning'], schemaRows),
    'schema',
  );

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

test('full end-to-end journey on /ascend/ subpath, persistence across reload, and offline shell', async ({
  page,
  context,
  browserName,
}, testInfo) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();

  // First-run import prompt visible cleanly with no fake analytics
  await expect(page.getByText(/Import your canonical workbook/i).first()).toBeVisible();

  // Keyboard navigation sanity: focus skip link and open command palette via Ctrl+K
  await page.keyboard.press('Tab');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  // Upload synthetic XLSX workbook via Settings file input
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('link', { name: 'Settings' }).click();
  } else {
    await page.getByRole('link', { name: 'Settings' }).click();
  }

  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

  const fileInput = page.locator('input[type="file"][accept*=".xlsx"]');
  await fileInput.setInputFiles({
    name: 'ascend-e2e-seed.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: buildSyntheticWorkbookBuffer(),
  });

  await expect(page.getByRole('button', { name: /Confirm Atomic Import/i })).toBeVisible();
  await page.getByRole('button', { name: /Confirm Atomic Import/i }).click();

  await expect(page.getByText(/Active plans stored locally: 1/i)).toBeVisible();
  await expect(page.locator('main').getByText('Ascend E2E Synthetic Plan').first()).toBeVisible();

  // Reload to confirm IndexedDB persistence under /ascend/ subpath
  await page.reload();
  await expect(page.locator('main').getByText('Ascend E2E Synthetic Plan').first()).toBeVisible();

  // Navigate to Roadmap -> Accessible List -> Learn CS01-1
  await page.goto('./#/roadmap');
  await expect(page.getByRole('heading', { level: 1, name: 'Roadmap' })).toBeVisible();
  await page.getByRole('tab', { name: /Accessible List/i }).click();
  await expect(page.getByText('Operating Systems').first()).toBeVisible();

  await page.goto('./#/learn?lesson=CS01-1');
  await expect(page.getByRole('heading', { level: 2, name: /Java collections/i })).toBeVisible();

  // Projects workflow: affirm P01 with URL + test evidence
  await page.goto('./#/projects');
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
  await page.getByLabel(/GitHub Repo/i).fill('https://github.com/Vinit080/eop');
  await page.getByLabel(/Verified Test Results/i).fill('vitest 10/10 passing');
  await page.getByRole('checkbox', { name: /Explicit Milestone Affirmation/i }).check();
  await page.getByRole('button', { name: /Save Milestone Evidence/i }).click();
  await expect(page.getByText('Affirmed', { exact: true }).first()).toBeVisible();

  // Career workflow: log application and verify distinct submitted KPI updates
  await page.goto('./#/career');
  await page.getByRole('button', { name: /Log Application/i }).click();
  await page.getByLabel(/Company/i).fill('Zerodha');
  await page.getByLabel(/^Role/i).fill('Backend SDE I');
  await page.getByRole('button', { name: /Save Application/i }).click();
  await expect(page.getByText('Zerodha').first()).toBeVisible();
  await expect(page.getByText('1 / 1').first()).toBeVisible();

  // Analytics live reflection
  await page.goto('./#/analytics');
  await expect(page.getByText('1 / 1').first()).toBeVisible();

  // Offline verification on desktop Chromium when Service Worker controls page
  if (testInfo.project.name === 'desktop' && browserName === 'chromium') {
    const swControlled = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      await navigator.serviceWorker.ready;
      return navigator.serviceWorker.controller !== null;
    });
    if (!swControlled) {
      await page.reload();
    }
    const readyAfter = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      await navigator.serviceWorker.ready;
      return navigator.serviceWorker.controller !== null;
    });

    if (readyAfter) {
      await context.setOffline(true);
      await page.goto('./#/today');
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
      await page.goto('./#/projects');
      await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
      await context.setOffline(false);
    }
  }

  expect(pageErrors).toEqual([]);
});
