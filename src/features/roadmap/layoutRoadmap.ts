import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';
import {
  TRACK_LABELS,
  TRACK_ORDER,
  type NodeDerivedMetrics,
} from '@/domain/calculations/roadmap';
import type { PlanEdge, PlanNode } from '@/domain/types/plan';

export interface SkillNodeData extends Record<string, unknown> {
  node: PlanNode;
  metrics: NodeDerivedMetrics;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  onSelect: (nodeId: string) => void;
}

export interface TrackLaneHeaderData extends Record<string, unknown> {
  label: string;
  track: string;
  nodeCount: number;
}

const NODE_WIDTH = 248;
const NODE_HEIGHT = 118;

export function buildRoadmapFlowElements(params: {
  nodes: PlanNode[];
  edges: PlanEdge[];
  metricsMap: Map<string, NodeDerivedMetrics>;
  selectedNodeId: string | null;
  highlightedNodeIds: Set<string>;
  highlightedEdgeIds: Set<string>;
  showHierarchyLinks: boolean;
  onSelectNode: (nodeId: string) => void;
}): {
  flowNodes: Node[];
  flowEdges: Edge[];
} {
  const {
    nodes,
    edges,
    metricsMap,
    selectedNodeId,
    highlightedNodeIds,
    highlightedEdgeIds,
    showHierarchyLinks,
    onSelectNode,
  } = params;

  const visibleIdSet = new Set(nodes.map((n) => n.node_id));
  const hasSelection = selectedNodeId !== null && highlightedNodeIds.size > 0;

  const flowNodes: Node[] = [];
  let currentYOffset = 24;

  // Lay out each track in its own horizontal lane using Dagre
  for (const track of TRACK_ORDER) {
    const trackNodes = nodes
      .filter((n) => n.track === track)
      .sort((a, b) => a.sort_order - b.sort_order || a.start_date.localeCompare(b.start_date));

    if (trackNodes.length === 0) continue;

    const trackNodeIds = new Set(trackNodes.map((n) => n.node_id));
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({
      rankdir: 'LR',
      nodesep: 28,
      ranksep: 64,
      marginx: 16,
      marginy: 16,
    });

    for (const n of trackNodes) {
      g.setNode(n.node_id, { width: NODE_WIDTH, height: NODE_HEIGHT });
    }

    // Add within-track parent hierarchy and dependency edges to guide rank ordering
    for (const n of trackNodes) {
      if (n.parent_id && trackNodeIds.has(n.parent_id)) {
        g.setEdge(n.parent_id, n.node_id);
      }
    }
    for (const e of edges) {
      if (trackNodeIds.has(e.from_node_id) && trackNodeIds.has(e.to_node_id)) {
        g.setEdge(e.from_node_id, e.to_node_id);
      }
    }

    dagre.layout(g);

    let maxYInLane = 0;
    for (const n of trackNodes) {
      const pos = g.node(n.node_id);
      if (pos) {
        maxYInLane = Math.max(maxYInLane, pos.y + NODE_HEIGHT / 2);
      }
    }

    flowNodes.push({
      id: `lane-${track}`,
      type: 'trackLaneHeader',
      position: { x: 16, y: currentYOffset },
      data: {
        label: TRACK_LABELS[track],
        track,
        nodeCount: trackNodes.length,
      } satisfies TrackLaneHeaderData,
      draggable: false,
      selectable: false,
      focusable: false,
    });

    const laneTop = currentYOffset + 44;

    for (const n of trackNodes) {
      const pos = g.node(n.node_id) ?? { x: NODE_WIDTH / 2, y: NODE_HEIGHT / 2 };
      const metrics = metricsMap.get(n.node_id) ?? {
        nodeId: n.node_id,
        status: 'not_started',
        completedTasks: 0,
        totalTasks: 0,
        masteryPercent: null,
        estimatedMinutes: 0,
        blockedByNodeIds: [],
        overriddenPrereqIds: [],
        directTasks: [],
        descendantTaskIds: [],
      };

      const isSelected = selectedNodeId === n.node_id;
      const isHighlighted = highlightedNodeIds.has(n.node_id);
      const isDimmed = hasSelection && !isHighlighted;

      flowNodes.push({
        id: n.node_id,
        type: 'skillNode',
        position: {
          x: Math.round(pos.x - NODE_WIDTH / 2 + 16),
          y: Math.round(laneTop + (pos.y - NODE_HEIGHT / 2)),
        },
        data: {
          node: n,
          metrics,
          isSelected,
          isHighlighted,
          isDimmed,
          onSelect: onSelectNode,
        } satisfies SkillNodeData,
      });
    }

    currentYOffset = laneTop + Math.max(maxYInLane, NODE_HEIGHT) + 52;
  }

  const flowEdges: Edge[] = [];

  if (showHierarchyLinks) {
    for (const n of nodes) {
      if (n.parent_id && visibleIdSet.has(n.parent_id)) {
        const edgeId = `hier-${n.parent_id}-${n.node_id}`;
        const active = highlightedEdgeIds.has(edgeId);
        flowEdges.push({
          id: edgeId,
          source: n.parent_id,
          target: n.node_id,
          type: 'smoothstep',
          style: {
            stroke: active ? '#27B78D' : '#475569',
            strokeWidth: active ? 2 : 1,
            strokeDasharray: '3 4',
            opacity: hasSelection && !active ? 0.2 : 0.7,
          },
        });
      }
    }
  }

  for (const e of edges) {
    if (!visibleIdSet.has(e.from_node_id) || !visibleIdSet.has(e.to_node_id)) continue;
    const edgeId = `dep-${e.edge_id}`;
    const active = highlightedEdgeIds.has(edgeId);
    const isRequires = e.relationship === 'requires';

    flowEdges.push({
      id: edgeId,
      source: e.from_node_id,
      target: e.to_node_id,
      type: 'smoothstep',
      animated: active && isRequires,
      label: active ? e.relationship : undefined,
      style: {
        stroke: active ? '#27B78D' : isRequires ? '#F59E0B' : '#64748B',
        strokeWidth: active ? 2.5 : isRequires ? 1.8 : 1.25,
        strokeDasharray: isRequires ? undefined : '6 4',
        opacity: hasSelection && !active ? 0.18 : isRequires ? 0.9 : 0.65,
      },
    });
  }

  return { flowNodes, flowEdges };
}
