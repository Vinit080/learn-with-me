import { db, type AscendDatabase } from '@/db/dexie/database';
import type { UserPreferences } from '@/domain/types/app';
import type {
  ImportHistoryRecord,
  ParsedWorkbook,
  PlanDay,
  PlanNode,
  PlanRecord,
  PlanTask,
  ReimportDiff,
} from '@/domain/types/plan';

export type ImportResolutionMode =
  | 'fresh'
  | 'same_plan_upsert'
  | 'different_plan_separate'
  | 'different_plan_replace'
  | 'different_plan_merge';

export async function getPreferences(database: AscendDatabase = db): Promise<UserPreferences> {
  const existing = await database.preferences.get('default');
  if (existing) return existing;
  const fallback: UserPreferences = {
    id: 'default',
    active_plan_id: null,
    selected_date: null,
    color_scheme: 'dark',
    reduced_motion: false,
    browser_notifications_opt_in: false,
    updated_at: new Date().toISOString(),
  };
  await database.preferences.put(fallback);
  return fallback;
}

export async function setActivePlanId(
  planId: string | null,
  database: AscendDatabase = db,
): Promise<void> {
  const prefs = await getPreferences(database);
  await database.preferences.put({
    ...prefs,
    active_plan_id: planId,
    updated_at: new Date().toISOString(),
  });
}

function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

export async function computeReimportDiff(
  parsed: ParsedWorkbook,
  database: AscendDatabase = db,
): Promise<ReimportDiff> {
  const plans = await database.plans.toArray();
  const samePlan = plans.find((p) => p.plan_id === parsed.meta.plan_id);

  if (!samePlan) {
    if (plans.length === 0) {
      return {
        mode: 'fresh',
        daysAdded: parsed.days.length,
        daysChanged: 0,
        daysRemoved: 0,
        nodesAdded: parsed.nodes.length,
        nodesChanged: 0,
        nodesRemoved: 0,
        tasksAdded: parsed.tasks.length,
        tasksChanged: 0,
        tasksRemoved: 0,
        orphanedProgressCount: 0,
        removedTaskIds: [],
      };
    }

    const prefs = await getPreferences(database);
    const otherPlan =
      plans.find((p) => p.plan_id === prefs.active_plan_id) ?? plans[0]!;

    return {
      mode: 'different_plan',
      existingPlanId: otherPlan.plan_id,
      existingPlanTitle: otherPlan.plan_title,
      daysAdded: parsed.days.length,
      daysChanged: 0,
      daysRemoved: 0,
      nodesAdded: parsed.nodes.length,
      nodesChanged: 0,
      nodesRemoved: 0,
      tasksAdded: parsed.tasks.length,
      tasksChanged: 0,
      tasksRemoved: 0,
      orphanedProgressCount: 0,
      removedTaskIds: [],
    };
  }

  const planId = parsed.meta.plan_id;
  const [oldDays, oldNodes, oldTasks, progressRows] = await Promise.all([
    database.days.where('plan_id').equals(planId).toArray(),
    database.nodes.where('plan_id').equals(planId).toArray(),
    database.tasks.where('plan_id').equals(planId).toArray(),
    database.taskProgress.where('plan_id').equals(planId).toArray(),
  ]);

  const diffMap = <T,>(
    oldList: T[],
    newList: T[],
    getId: (item: T) => string,
  ): { added: number; changed: number; removedIds: string[] } => {
    const oldMap = new Map(oldList.map((item) => [getId(item), stableJson(item)]));
    const newMap = new Map(newList.map((item) => [getId(item), stableJson(item)]));
    let added = 0;
    let changed = 0;
    const removedIds: string[] = [];

    for (const [id, json] of newMap.entries()) {
      const prev = oldMap.get(id);
      if (prev === undefined) added += 1;
      else if (prev !== json) changed += 1;
    }
    for (const id of oldMap.keys()) {
      if (!newMap.has(id)) removedIds.push(id);
    }
    return { added, changed, removedIds };
  };

  const dayDiff = diffMap<PlanDay>(oldDays, parsed.days, (d) => d.date);
  const nodeDiff = diffMap<PlanNode>(oldNodes, parsed.nodes, (n) => n.node_id);
  const taskDiff = diffMap<PlanTask>(oldTasks, parsed.tasks, (t) => t.task_id);

  const removedTaskIdSet = new Set(taskDiff.removedIds);
  const orphanedProgressCount = progressRows.filter((p) =>
    removedTaskIdSet.has(p.task_id),
  ).length;

  return {
    mode: 'same_plan',
    existingPlanId: samePlan.plan_id,
    existingPlanTitle: samePlan.plan_title,
    daysAdded: dayDiff.added,
    daysChanged: dayDiff.changed,
    daysRemoved: dayDiff.removedIds.length,
    nodesAdded: nodeDiff.added,
    nodesChanged: nodeDiff.changed,
    nodesRemoved: nodeDiff.removedIds.length,
    tasksAdded: taskDiff.added,
    tasksChanged: taskDiff.changed,
    tasksRemoved: taskDiff.removedIds.length,
    orphanedProgressCount,
    removedTaskIds: taskDiff.removedIds,
  };
}

export interface CommitImportOptions {
  mode: ImportResolutionMode;
  removeMissingEntities?: boolean;
  replacePlanId?: string;
  mergeIntoPlanId?: string;
}

export async function commitParsedWorkbook(
  parsed: ParsedWorkbook,
  options: CommitImportOptions,
  database: AscendDatabase = db,
): Promise<{ planId: string; archivedOrphans: number }> {
  const nowIso = new Date().toISOString();
  const targetPlanId =
    options.mode === 'different_plan_merge' && options.mergeIntoPlanId
      ? options.mergeIntoPlanId
      : parsed.meta.plan_id;

  const rewritePlanId = <T extends { plan_id: string }>(items: T[]): T[] =>
    targetPlanId === parsed.meta.plan_id
      ? items
      : items.map((item) => ({ ...item, plan_id: targetPlanId }));

  let archivedOrphans = 0;

  await database.transaction(
    'rw',
    [
      database.plans,
      database.days,
      database.nodes,
      database.edges,
      database.tasks,
      database.resources,
      database.sqlSchema,
      database.taskProgress,
      database.preferences,
      database.importHistory,
    ],
    async () => {
      if (options.mode === 'different_plan_replace' && options.replacePlanId) {
        const oldId = options.replacePlanId;
        await Promise.all([
          database.plans.delete(oldId),
          database.days.where('plan_id').equals(oldId).delete(),
          database.nodes.where('plan_id').equals(oldId).delete(),
          database.edges.where('plan_id').equals(oldId).delete(),
          database.tasks.where('plan_id').equals(oldId).delete(),
          database.resources.where('plan_id').equals(oldId).delete(),
          database.sqlSchema.where('plan_id').equals(oldId).delete(),
        ]);
      }

      if (options.mode === 'same_plan_upsert') {
        const existingTasks = await database.tasks
          .where('plan_id')
          .equals(targetPlanId)
          .toArray();
        const incomingTaskIds = new Set(parsed.tasks.map((t) => t.task_id));
        const removedTaskIds = existingTasks
          .map((t) => t.task_id)
          .filter((id) => !incomingTaskIds.has(id));

        if (removedTaskIds.length > 0) {
          const removedSet = new Set(removedTaskIds);
          const existingProgress = await database.taskProgress
            .where('plan_id')
            .equals(targetPlanId)
            .toArray();

          for (const prog of existingProgress) {
            if (removedSet.has(prog.task_id)) {
              archivedOrphans += 1;
              await database.taskProgress.put({
                ...prog,
                archived_orphan: true,
                status: 'archived_orphan',
                updated_at: nowIso,
              });
            }
          }

          if (options.removeMissingEntities) {
            const incomingDaySet = new Set(parsed.days.map((d) => d.date));
            const incomingNodeSet = new Set(parsed.nodes.map((n) => n.node_id));
            const incomingEdgeSet = new Set(parsed.edges.map((e) => e.edge_id));
            const incomingResSet = new Set(parsed.resources.map((r) => r.resource_id));

            const [oldDays, oldNodes, oldEdges, oldResources] = await Promise.all([
              database.days.where('plan_id').equals(targetPlanId).toArray(),
              database.nodes.where('plan_id').equals(targetPlanId).toArray(),
              database.edges.where('plan_id').equals(targetPlanId).toArray(),
              database.resources.where('plan_id').equals(targetPlanId).toArray(),
            ]);

            await database.days.bulkDelete(
              oldDays.filter((d) => !incomingDaySet.has(d.date)).map((d) => [targetPlanId, d.date]),
            );
            await database.nodes.bulkDelete(
              oldNodes
                .filter((n) => !incomingNodeSet.has(n.node_id))
                .map((n) => [targetPlanId, n.node_id]),
            );
            await database.edges.bulkDelete(
              oldEdges
                .filter((e) => !incomingEdgeSet.has(e.edge_id))
                .map((e) => [targetPlanId, e.edge_id]),
            );
            await database.tasks.bulkDelete(
              removedTaskIds.map((id) => [targetPlanId, id] as [string, string]),
            );
            await database.resources.bulkDelete(
              oldResources
                .filter((r) => !incomingResSet.has(r.resource_id))
                .map((r) => [targetPlanId, r.resource_id]),
            );
          }
        }
      }

      const planRecord: PlanRecord = {
        ...parsed.meta,
        plan_id: targetPlanId,
        fingerprint: parsed.fingerprint,
        imported_at: nowIso,
      };
      await database.plans.put(planRecord);

      await database.days.bulkPut(rewritePlanId(parsed.days));
      await database.nodes.bulkPut(rewritePlanId(parsed.nodes));
      await database.edges.bulkPut(rewritePlanId(parsed.edges));
      await database.tasks.bulkPut(rewritePlanId(parsed.tasks));
      await database.resources.bulkPut(rewritePlanId(parsed.resources));
      await database.sqlSchema.bulkPut(rewritePlanId(parsed.sqlSchema));

      const prefs = await database.preferences.get('default');
      await database.preferences.put({
        id: 'default',
        active_plan_id: targetPlanId,
        selected_date: prefs?.selected_date ?? null,
        color_scheme: prefs?.color_scheme ?? 'dark',
        reduced_motion: prefs?.reduced_motion ?? false,
        browser_notifications_opt_in: prefs?.browser_notifications_opt_in ?? false,
        updated_at: nowIso,
      });

      const historyEntry: ImportHistoryRecord = {
        plan_id: targetPlanId,
        plan_title: parsed.meta.plan_title,
        schema_version: parsed.meta.schema_version,
        fingerprint: parsed.fingerprint,
        mode: options.mode,
        imported_at: nowIso,
        counts: {
          days: parsed.days.length,
          nodes: parsed.nodes.length,
          edges: parsed.edges.length,
          tasks: parsed.tasks.length,
          resources: parsed.resources.length,
          sqlSchemaColumns: parsed.sqlSchema.length,
          dsaTasks: parsed.tasks.filter((t) => t.task_type === 'dsa_problem').length,
          sqlTasks: parsed.tasks.filter((t) => t.task_type === 'sql_exercise').length,
          csTasks: parsed.tasks.filter((t) => t.task_type === 'cs_lesson').length,
          designTasks: parsed.tasks.filter((t) => t.task_type === 'system_design').length,
          milestoneTasks: parsed.tasks.filter((t) => t.task_type === 'project_milestone').length,
          mockTasks: parsed.tasks.filter((t) => t.task_type === 'mock_interview').length,
          totalPlannedHours: Number(
            parsed.days.reduce((sum, d) => sum + d.planned_hours, 0).toFixed(2),
          ),
          totalApplicationTarget: parsed.days.reduce((sum, d) => sum + d.application_target, 0),
        },
      };
      await database.importHistory.add(historyEntry);
    },
  );

  return { planId: targetPlanId, archivedOrphans };
}
