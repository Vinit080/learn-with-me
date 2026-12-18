import type { ProjectEvidenceRecord } from '@/domain/types/app';
import type {
  PlanEdge,
  PlanNode,
  PlanTask,
  TaskProgressRecord,
  TaskStatus,
  TrackType,
} from '@/domain/types/plan';

export type RoadmapNodeStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'review_due'
  | 'blocked'
  | 'archived';

export interface NodeDerivedMetrics {
  nodeId: string;
  status: RoadmapNodeStatus;
  completedTasks: number;
  totalTasks: number;
  masteryPercent: number | null; // null => N/A for empty nodes
  estimatedMinutes: number;
  blockedByNodeIds: string[];
  overriddenPrereqIds: string[];
  directTasks: PlanTask[];
  descendantTaskIds: string[];
}

export const TRACK_ORDER: readonly TrackType[] = [
  'dsa',
  'sql',
  'cs',
  'design',
  'projects',
  'career',
] as const;

export const TRACK_LABELS: Record<TrackType, string> = {
  dsa: 'DSA (Java)',
  sql: 'SQL & DB',
  cs: 'CS Fundamentals',
  design: 'System Design',
  projects: 'Projects',
  career: 'Career & Mocks',
};

const COMPLETED_STATUSES = new Set<TaskStatus>([
  'completed',
  'revised',
  'solved_independently',
  'solved_with_help',
]);

const STARTED_STATUSES = new Set<TaskStatus>([
  'in_progress',
  'attempted',
  'completed',
  'revised',
  'solved_independently',
  'solved_with_help',
]);

export function isTaskCompleted(
  task: PlanTask,
  progress: TaskProgressRecord | undefined,
  evidenceMap?: Map<string, ProjectEvidenceRecord>,
): boolean {
  if (!progress || !COMPLETED_STATUSES.has(progress.status)) return false;
  if (task.task_type === 'project_milestone' && evidenceMap) {
    const ev = evidenceMap.get(task.task_id);
    // Require explicit user affirmation when milestone evidence record is tracked
    if (ev && !ev.user_affirmed) return false;
  }
  return true;
}

export function deriveAllNodeMetrics(params: {
  nodes: PlanNode[];
  edges: PlanEdge[];
  tasks: PlanTask[];
  progressList: TaskProgressRecord[];
  dueReviewTaskIds?: Set<string>;
  overriddenPairs?: Set<string>; // `${from_node_id}::${to_node_id}`
  evidenceList?: ProjectEvidenceRecord[];
}): Map<string, NodeDerivedMetrics> {
  const {
    nodes,
    edges,
    tasks,
    progressList,
    dueReviewTaskIds = new Set<string>(),
    overriddenPairs = new Set<string>(),
    evidenceList = [],
  } = params;

  const progressMap = new Map<string, TaskProgressRecord>();
  for (const p of progressList) {
    progressMap.set(p.task_id, p);
  }

  const evidenceMap = new Map<string, ProjectEvidenceRecord>();
  for (const ev of evidenceList) {
    evidenceMap.set(ev.task_id, ev);
  }

  const childrenByParent = new Map<string, string[]>();
  for (const n of nodes) {
    if (n.parent_id) {
      const list = childrenByParent.get(n.parent_id) ?? [];
      list.push(n.node_id);
      childrenByParent.set(n.parent_id, list);
    }
  }

  const directTasksByNode = new Map<string, PlanTask[]>();
  const taskById = new Map<string, PlanTask>();
  for (const t of tasks) {
    taskById.set(t.task_id, t);
    const list = directTasksByNode.get(t.node_id) ?? [];
    list.push(t);
    directTasksByNode.set(t.node_id, list);
  }

  // Collect unique descendant task IDs per node (prevent double-counting)
  const descendantCache = new Map<string, Set<string>>();
  const collectDescendantTaskIds = (nodeId: string, visiting = new Set<string>()): Set<string> => {
    const cached = descendantCache.get(nodeId);
    if (cached) return cached;
    const set = new Set<string>();
    if (visiting.has(nodeId)) return set;
    visiting.add(nodeId);

    for (const t of directTasksByNode.get(nodeId) ?? []) {
      set.add(t.task_id);
    }
    for (const childId of childrenByParent.get(nodeId) ?? []) {
      for (const tid of collectDescendantTaskIds(childId, visiting)) {
        set.add(tid);
      }
    }
    descendantCache.set(nodeId, set);
    return set;
  };

  // First pass: base completion counts
  const baseCounts = new Map<
    string,
    {
      completed: number;
      total: number;
      started: number;
      archived: number;
      reviewDue: number;
      estimatedMinutes: number;
      taskIds: string[];
    }
  >();

  for (const node of nodes) {
    const taskIds = Array.from(collectDescendantTaskIds(node.node_id));
    let completed = 0;
    let total = 0;
    let started = 0;
    let archived = 0;
    let reviewDue = 0;
    let estimatedMinutes = 0;

    for (const tid of taskIds) {
      const task = taskById.get(tid);
      if (!task) continue;
      const prog = progressMap.get(tid);
      if (prog?.archived_orphan || prog?.status === 'archived_orphan') {
        archived += 1;
        continue;
      }
      total += 1;
      estimatedMinutes += task.estimated_minutes ?? 0;
      if (isTaskCompleted(task, prog, evidenceMap)) {
        completed += 1;
      }
      if (prog && STARTED_STATUSES.has(prog.status)) {
        started += 1;
      }
      if (dueReviewTaskIds.has(tid)) {
        reviewDue += 1;
      }
    }

    baseCounts.set(node.node_id, {
      completed,
      total,
      started,
      archived,
      reviewDue,
      estimatedMinutes,
      taskIds,
    });
  }

  // Incoming `requires` prerequisites
  const requiresByTarget = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.relationship === 'requires') {
      const list = requiresByTarget.get(edge.to_node_id) ?? [];
      list.push(edge.from_node_id);
      requiresByTarget.set(edge.to_node_id, list);
    }
  }

  const result = new Map<string, NodeDerivedMetrics>();

  for (const node of nodes) {
    const counts = baseCounts.get(node.node_id)!;
    const reqs = requiresByTarget.get(node.node_id) ?? [];
    const blockedByNodeIds: string[] = [];
    const overriddenPrereqIds: string[] = [];

    for (const prereqId of reqs) {
      const prereqCounts = baseCounts.get(prereqId);
      const prereqDone =
        prereqCounts && prereqCounts.total > 0 && prereqCounts.completed === prereqCounts.total;
      if (!prereqDone) {
        const pairKey = `${prereqId}::${node.node_id}`;
        if (overriddenPairs.has(pairKey)) {
          overriddenPrereqIds.push(prereqId);
        } else {
          blockedByNodeIds.push(prereqId);
        }
      }
    }

    let status: RoadmapNodeStatus = 'not_started';
    if (counts.total === 0 && counts.archived > 0) {
      status = 'archived';
    } else if (counts.total > 0 && counts.completed === counts.total) {
      status = counts.reviewDue > 0 ? 'review_due' : 'completed';
    } else if (blockedByNodeIds.length > 0 && counts.started === 0 && counts.completed === 0) {
      status = 'blocked';
    } else if (counts.reviewDue > 0 && counts.completed > 0) {
      status = 'review_due';
    } else if (counts.started > 0 || counts.completed > 0) {
      status = 'in_progress';
    }

    result.set(node.node_id, {
      nodeId: node.node_id,
      status,
      completedTasks: counts.completed,
      totalTasks: counts.total,
      masteryPercent:
        counts.total === 0 ? null : Math.round((counts.completed / counts.total) * 100),
      estimatedMinutes: counts.estimatedMinutes,
      blockedByNodeIds,
      overriddenPrereqIds,
      directTasks: directTasksByNode.get(node.node_id) ?? [],
      descendantTaskIds: counts.taskIds,
    });
  }

  return result;
}

export function getNodeNeighborhood(
  selectedNodeId: string | null,
  nodes: PlanNode[],
  edges: PlanEdge[],
): {
  highlightedNodeIds: Set<string>;
  highlightedEdgeIds: Set<string>;
} {
  const highlightedNodeIds = new Set<string>();
  const highlightedEdgeIds = new Set<string>();
  if (!selectedNodeId) return { highlightedNodeIds, highlightedEdgeIds };

  highlightedNodeIds.add(selectedNodeId);

  // Build adjacency for dependency edges + hierarchy
  const outEdges = new Map<string, Array<{ id: string; target: string }>>();
  const inEdges = new Map<string, Array<{ id: string; source: string }>>();

  for (const e of edges) {
    const outList = outEdges.get(e.from_node_id) ?? [];
    outList.push({ id: e.edge_id, target: e.to_node_id });
    outEdges.set(e.from_node_id, outList);

    const inList = inEdges.get(e.to_node_id) ?? [];
    inList.push({ id: e.edge_id, source: e.from_node_id });
    inEdges.set(e.to_node_id, inList);
  }

  // Upstream prerequisites
  const upQueue = [selectedNodeId];
  while (upQueue.length > 0) {
    const curr = upQueue.shift()!;
    for (const item of inEdges.get(curr) ?? []) {
      highlightedEdgeIds.add(`dep-${item.id}`);
      if (!highlightedNodeIds.has(item.source)) {
        highlightedNodeIds.add(item.source);
        upQueue.push(item.source);
      }
    }
  }

  // Downstream dependents
  const downQueue = [selectedNodeId];
  while (downQueue.length > 0) {
    const curr = downQueue.shift()!;
    for (const item of outEdges.get(curr) ?? []) {
      highlightedEdgeIds.add(`dep-${item.id}`);
      if (!highlightedNodeIds.has(item.target)) {
        highlightedNodeIds.add(item.target);
        downQueue.push(item.target);
      }
    }
  }

  // Include direct parent/children hierarchy links
  for (const n of nodes) {
    if (n.node_id === selectedNodeId && n.parent_id) {
      highlightedNodeIds.add(n.parent_id);
      highlightedEdgeIds.add(`hier-${n.parent_id}-${n.node_id}`);
    }
    if (n.parent_id === selectedNodeId) {
      highlightedNodeIds.add(n.node_id);
      highlightedEdgeIds.add(`hier-${selectedNodeId}-${n.node_id}`);
    }
  }

  return { highlightedNodeIds, highlightedEdgeIds };
}
