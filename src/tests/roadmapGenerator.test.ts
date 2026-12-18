import { describe, expect, it } from 'vitest';
import { getAdvancedLessonIdsForRole } from '@/content/roadmaps/roleAdvancedLessons';
import { EXPECTED_HEADERS } from '@/domain/schemas/workbook';
import type { ParsedWorkbook } from '@/domain/types/plan';
import { getLessonById } from '@/services/lessons/lessonRegistry';
import {
  generateRoleRoadmapWorkbook,
  ROLE_PRESETS,
  type RoadmapLanguage,
} from '@/services/roadmapGenerator/roadmapGenerator';
import {
  validateRawWorkbook,
  type RawWorkbookSheets,
} from '@/services/workbook/validateWorkbook';

async function toValidatedWorkbook(wb: ParsedWorkbook) {
  const metaRows = [
    { key: 'schema_version', value: wb.meta.schema_version },
    { key: 'plan_id', value: wb.meta.plan_id },
    { key: 'plan_title', value: wb.meta.plan_title },
    { key: 'start_date', value: wb.meta.start_date },
    { key: 'end_date', value: wb.meta.end_date },
    { key: 'target_ctc_lpa', value: wb.meta.target_ctc_lpa },
    { key: 'target_roles', value: wb.meta.target_roles },
    { key: 'dsa_language', value: wb.meta.dsa_language },
    { key: 'time_zone', value: wb.meta.time_zone },
    { key: 'days_count', value: wb.meta.days_count },
    { key: 'dsa_target', value: wb.meta.dsa_target },
    { key: 'sql_target', value: wb.meta.sql_target },
    { key: 'system_design_target', value: wb.meta.system_design_target },
    { key: 'application_target', value: wb.meta.application_target },
    { key: 'mock_target', value: wb.meta.mock_target },
    { key: 'project_milestone_target', value: wb.meta.project_milestone_target },
    { key: 'import_mode', value: wb.meta.import_mode },
    { key: 'revision_offsets_days', value: wb.meta.revision_offsets_days.join(',') },
  ];

  const toRows = (headers: readonly string[], objs: Array<Record<string, unknown>>) =>
    objs.map((o, idx) => ({
      rowNumber: idx + 2,
      cells: Object.fromEntries(headers.map((h) => [h, o[h] ?? ''])),
      formulaColumns: [] as string[],
    }));

  const raw: RawWorkbookSheets = {
    meta: {
      headers: [...EXPECTED_HEADERS.meta],
      rows: toRows(EXPECTED_HEADERS.meta, metaRows),
    },
    days: {
      headers: [...EXPECTED_HEADERS.days],
      rows: toRows(EXPECTED_HEADERS.days, wb.days as unknown as Array<Record<string, unknown>>),
    },
    nodes: {
      headers: [...EXPECTED_HEADERS.nodes],
      rows: toRows(
        EXPECTED_HEADERS.nodes,
        wb.nodes.map((n) => ({ ...n, resource_ids: n.resource_ids.join(',') })),
      ),
    },
    edges: {
      headers: [...EXPECTED_HEADERS.edges],
      rows: toRows(EXPECTED_HEADERS.edges, wb.edges as unknown as Array<Record<string, unknown>>),
    },
    tasks: {
      headers: [...EXPECTED_HEADERS.tasks],
      rows: toRows(
        EXPECTED_HEADERS.tasks,
        wb.tasks.map((t) => ({ ...t, resource_ids: t.resource_ids.join(',') })),
      ),
    },
    resources: {
      headers: [...EXPECTED_HEADERS.resources],
      rows: toRows(EXPECTED_HEADERS.resources, wb.resources as unknown as Array<Record<string, unknown>>),
    },
    sql_schema: {
      headers: [...EXPECTED_HEADERS.sql_schema],
      rows: toRows(EXPECTED_HEADERS.sql_schema, wb.sqlSchema as unknown as Array<Record<string, unknown>>),
    },
    schema: {
      headers: [...EXPECTED_HEADERS.schema],
      rows: toRows(EXPECTED_HEADERS.schema, [
        { sheet: 'meta', field: 'schema_version', type: 'string', required: 'yes', validation_or_meaning: '1.0.0' },
      ]),
    },
  };

  return validateRawWorkbook(raw);
}

describe('Multi-Role & Multi-Language Roadmap Generator', () => {
  it('generates schema-valid workbooks passing validateRawWorkbook for every role and language preset', async () => {
    const languages: RoadmapLanguage[] = ['Java', 'Python', 'TypeScript', 'Kotlin', 'Swift'];

    for (const preset of ROLE_PRESETS) {
      const lang = languages[ROLE_PRESETS.indexOf(preset) % languages.length]!;
      const wb = generateRoleRoadmapWorkbook({
        roleId: preset.id,
        language: lang,
        startDate: '2026-12-18',
        durationDays: 60,
        dailyHours: 4,
        targetCtcLpa: 12,
      });

      const validation = await toValidatedWorkbook(wb);
      expect(
        validation.valid,
        `Validation issues for ${preset.id}: ${JSON.stringify(validation.issues)}`,
      ).toBe(true);
      expect(wb.days).toHaveLength(60);
      expect(wb.meta.dsa_language).toBe(lang);
      expect(wb.resources.length).toBeGreaterThan(10);
      expect(wb.tasks.length).toBeGreaterThan(30);
    }
  });

  it('generates non-repeating 180-day 6-month roadmaps with role advanced lessons and free sites for all 6 roles', async () => {
    for (const preset of ROLE_PRESETS) {
      const wb = generateRoleRoadmapWorkbook({
        roleId: preset.id,
        language: preset.defaultLanguage,
        startDate: '2026-12-18',
        durationDays: 180,
        dailyHours: 4,
        targetCtcLpa: 15,
      });

      const validation = await toValidatedWorkbook(wb);
      expect(
        validation.valid,
        `180-day validation issues for ${preset.id}: ${JSON.stringify(validation.issues)}`,
      ).toBe(true);
      expect(wb.days).toHaveLength(180);

      // Zero duplicate DSA problems across 180 days
      const dsaTasks = wb.tasks.filter((t) => t.task_type === 'dsa_problem');
      const dsaTitles = new Set(dsaTasks.map((t) => t.title));
      expect(dsaTitles.size).toBe(dsaTasks.length);
      if (preset.id === 'data_analyst') {
        expect(dsaTasks.length).toBe(90);
      } else {
        expect(dsaTasks.length).toBe(180);
      }

      // Zero duplicate SQL exercises across 90-problem catalog
      const sqlTasks = wb.tasks.filter((t) => t.task_type === 'sql_exercise');
      const sqlTitles = new Set(sqlTasks.map((t) => t.title));
      expect(sqlTitles.size).toBe(sqlTasks.length);
      if (preset.id === 'data_analyst') {
        expect(sqlTasks.length).toBe(90);
      } else {
        expect(sqlTasks.length).toBeGreaterThanOrEqual(45);
      }

      // All 12 role-specific advanced lessons are scheduled and backed by LessonRegistry
      const expectedAdvIds = getAdvancedLessonIdsForRole(preset.id);
      expect(expectedAdvIds).toHaveLength(12);
      const scheduledIds = new Set(wb.tasks.map((t) => t.task_id));
      for (const advId of expectedAdvIds) {
        expect(scheduledIds.has(advId)).toBe(true);
        const doc = getLessonById(advId);
        expect(doc).not.toBeNull();
        expect(doc!.recallQuestions.length).toBeGreaterThanOrEqual(5);
      }

      // System design cases (20) & project milestones (4) resolve cleanly
      const sdTasks = wb.tasks.filter((t) => t.task_type === 'system_design');
      expect(sdTasks.length).toBe(20);
      for (const sd of sdTasks) {
        expect(getLessonById(sd.task_id)).not.toBeNull();
      }

      const milestoneTasks = wb.tasks.filter((t) => t.task_type === 'project_milestone');
      expect(milestoneTasks.length).toBe(4);
      for (const m of milestoneTasks) {
        expect(getLessonById(m.task_id)).not.toBeNull();
      }
    }
  });
});
