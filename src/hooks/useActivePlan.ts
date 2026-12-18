import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/dexie/database';
import type {
  ImportHistoryRecord,
  PlanDay,
  PlanEdge,
  PlanNode,
  PlanRecord,
  PlanResource,
  PlanTask,
} from '@/domain/types/plan';

export interface ActivePlanState {
  loading: boolean;
  activePlan: PlanRecord | null;
  allPlans: PlanRecord[];
  days: PlanDay[];
  nodes: PlanNode[];
  edges: PlanEdge[];
  tasks: PlanTask[];
  resources: PlanResource[];
  importHistory: ImportHistoryRecord[];
}

export function useActivePlan(): ActivePlanState {
  const data = useLiveQuery(async () => {
    const [prefs, allPlans, importHistory] = await Promise.all([
      db.preferences.get('default'),
      db.plans.toArray(),
      db.importHistory.orderBy('id').reverse().limit(10).toArray(),
    ]);

    const activePlan =
      allPlans.find((p) => p.plan_id === prefs?.active_plan_id) ?? allPlans[0] ?? null;

    if (!activePlan) {
      return {
        activePlan: null,
        allPlans,
        days: [],
        nodes: [],
        edges: [],
        tasks: [],
        resources: [],
        importHistory,
      };
    }

    const planId = activePlan.plan_id;
    const [days, nodes, edges, tasks, resources] = await Promise.all([
      db.days.where('plan_id').equals(planId).sortBy('date'),
      db.nodes.where('plan_id').equals(planId).sortBy('sort_order'),
      db.edges.where('plan_id').equals(planId).toArray(),
      db.tasks.where('plan_id').equals(planId).toArray(),
      db.resources.where('plan_id').equals(planId).toArray(),
    ]);

    return {
      activePlan,
      allPlans,
      days,
      nodes,
      edges,
      tasks,
      resources,
      importHistory,
    };
  }, []);

  if (!data) {
    return {
      loading: true,
      activePlan: null,
      allPlans: [],
      days: [],
      nodes: [],
      edges: [],
      tasks: [],
      resources: [],
      importHistory: [],
    };
  }

  return {
    loading: false,
    ...data,
  };
}
