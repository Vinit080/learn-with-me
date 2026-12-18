import { db, type AscendDatabase } from '@/db/dexie/database';
import { commitParsedWorkbook, setActivePlanId } from '@/db/repositories/planRepository';
import type { PlanMeta } from '@/domain/types/plan';
import { validateRawWorkbook, type RawWorkbookSheets } from '@/services/workbook/validateWorkbook';

export function isPlacementPlan(plan: PlanMeta) {
  return ['placement-2027', 'vinit-placement-2027'].includes(plan.plan_id)
    && plan.start_date === '2026-12-18' && plan.end_date === '2027-04-30';
}

// Only the public curriculum is shipped. Run it through the same checks as an import.
export async function loadPlacementPlan() {
  const { default: data } = await import('@/content/roadmaps/placement.json');
  const sheets: RawWorkbookSheets = {};
  for (const [key, [header, ...rows]] of Object.entries(data)) {
    const headers = header!.map(String);
    sheets[key] = {
      headers,
      rows: rows.map((row, index) => ({
        rowNumber: index + 2,
        cells: Object.fromEntries(headers.map((name, column) => [name, row[column]])),
        formulaColumns: [],
      })),
    };
  }
  const preview = await validateRawWorkbook(sheets);
  if (!preview.valid || !preview.parsed) {
    throw new Error(preview.issues[0]?.message ?? 'Unable to load the placement plan.');
  }
  return preview.parsed;
}

export async function startPlacementPlan(database: AscendDatabase = db) {
  const plans = await database.plans.toArray();
  const existing = plans.find(isPlacementPlan);
  if (existing) {
    await setActivePlanId(existing.plan_id, database);
    return;
  }
  const plan = await loadPlacementPlan();
  if (plans.some((p) => p.plan_id === plan.meta.plan_id)) {
    throw new Error('This plan ID is already in use. Choose another learner to start a new plan.');
  }
  await commitParsedWorkbook(plan, { mode: plans.length ? 'different_plan_separate' : 'fresh' }, database);
}
