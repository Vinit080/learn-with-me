import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEffect, useMemo } from 'react';
import type { NodeDerivedMetrics } from '@/domain/calculations/roadmap';
import type { PlanEdge, PlanNode } from '@/domain/types/plan';
import { buildRoadmapFlowElements } from '@/features/roadmap/layoutRoadmap';
import {
  SkillNodeCard,
  TrackLaneHeaderNode,
} from '@/features/roadmap/SkillNodeCard';

const nodeTypes: NodeTypes = {
  skillNode: SkillNodeCard,
  trackLaneHeader: TrackLaneHeaderNode,
};

interface InnerCanvasProps {
  nodes: PlanNode[];
  edges: PlanEdge[];
  metricsMap: Map<string, NodeDerivedMetrics>;
  selectedNodeId: string | null;
  highlightedNodeIds: Set<string>;
  highlightedEdgeIds: Set<string>;
  showHierarchyLinks: boolean;
  fitTrigger: number;
  onSelectNode: (nodeId: string) => void;
}

function InnerCanvas({
  nodes,
  edges,
  metricsMap,
  selectedNodeId,
  highlightedNodeIds,
  highlightedEdgeIds,
  showHierarchyLinks,
  fitTrigger,
  onSelectNode,
}: InnerCanvasProps) {
  const { fitView } = useReactFlow();

  const { flowNodes, flowEdges } = useMemo(
    () =>
      buildRoadmapFlowElements({
        nodes,
        edges,
        metricsMap,
        selectedNodeId,
        highlightedNodeIds,
        highlightedEdgeIds,
        showHierarchyLinks,
        onSelectNode,
      }),
    [
      nodes,
      edges,
      metricsMap,
      selectedNodeId,
      highlightedNodeIds,
      highlightedEdgeIds,
      showHierarchyLinks,
      onSelectNode,
    ],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.15, duration: 200 });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [fitView, fitTrigger, nodes.length]);

  return (
    <div className="h-[560px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.2}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} size={1} color="var(--border-subtle)" />
        <Controls />
        <MiniMap
          pannable
          zoomable
          nodeColor={() => '#27B78D'}
          style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)' }}
        />
      </ReactFlow>
    </div>
  );
}

export function RoadmapGraphCanvas(props: InnerCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerCanvas {...props} />
    </ReactFlowProvider>
  );
}
