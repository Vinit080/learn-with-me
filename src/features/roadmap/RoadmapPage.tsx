import {
  Crosshair,
  GitBranch,
  ListTree,
  Network,
  RotateCcw,
  Search,
} from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  deriveAllNodeMetrics,
  getNodeNeighborhood,
  TRACK_LABELS,
  TRACK_ORDER,
  type NodeDerivedMetrics,
  type RoadmapNodeStatus,
} from '@/domain/calculations/roadmap';
import { compareIsoDates, getTodayKolkataIsoDate } from '@/domain/date';
import type { PlanNode, TaskDifficulty, TrackType } from '@/domain/types/plan';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { NodeDetailDrawer } from '@/features/roadmap/NodeDetailDrawer';
import { STATUS_META } from '@/features/roadmap/SkillNodeCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';

const RoadmapGraphCanvas = lazy(() =>
  import('@/features/roadmap/RoadmapGraphCanvas').then((m) => ({
    default: m.RoadmapGraphCanvas,
  })),
);

export function RoadmapPage() {
  const { loading, activePlan, days, nodes, edges, tasks, resources } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'graph' | 'tree'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'tree' : 'graph',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState<TrackType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<RoadmapNodeStatus | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<TaskDifficulty | 'all'>('all');
  const [phaseFilter, setPhaseFilter] = useState<string>('all');
  const [currentWeekOnly, setCurrentWeekOnly] = useState(false);
  const [showHierarchyLinks, setShowHierarchyLinks] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);

  const selectedNodeId = searchParams.get('node');

  const setSelectedNodeId = (nodeId: string | null) => {
    if (nodeId) {
      setSearchParams({ node: nodeId });
    } else {
      setSearchParams({});
    }
  };

  const todayIst = useMemo(() => getTodayKolkataIsoDate(), []);
  const currentWeekBounds = useMemo(() => {
    const todayDay =
      days.find((d) => d.date === todayIst) ?? days[0] ?? null;
    if (!todayDay) return null;
    const weekDays = days.filter((d) => d.week_no === todayDay.week_no);
    return {
      weekNo: todayDay.week_no,
      start: weekDays[0]?.date ?? todayDay.date,
      end: weekDays[weekDays.length - 1]?.date ?? todayDay.date,
    };
  }, [days, todayIst]);

  const phases = useMemo(() => {
    const set = new Set<string>();
    for (const d of days) {
      if (d.phase) set.add(d.phase);
    }
    return Array.from(set);
  }, [days]);

  const phaseWindowByName = useMemo(() => {
    const map = new Map<string, { start: string; end: string }>();
    for (const d of days) {
      const curr = map.get(d.phase);
      if (!curr) map.set(d.phase, { start: d.date, end: d.date });
      else map.set(d.phase, { start: curr.start, end: d.date });
    }
    return map;
  }, [days]);

  const dueReviewTaskIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of workspace.reviews) {
      const effectiveDue = r.snoozed_to_date ?? r.due_date;
      if (r.status === 'pending' && compareIsoDates(effectiveDue, todayIst) <= 0) {
        set.add(r.task_id);
      }
    }
    return set;
  }, [workspace.reviews, todayIst]);

  const metricsMap = useMemo(
    () =>
      deriveAllNodeMetrics({
        nodes,
        edges,
        tasks,
        progressList: workspace.progressList,
        dueReviewTaskIds,
        overriddenPairs: workspace.overriddenPairs,
        evidenceList: workspace.evidenceList,
      }),
    [nodes, edges, tasks, workspace.progressList, dueReviewTaskIds, workspace.overriddenPairs, workspace.evidenceList],
  );

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const phaseWin = phaseFilter !== 'all' ? phaseWindowByName.get(phaseFilter) : null;

    return nodes.filter((node) => {
      if (trackFilter !== 'all' && node.track !== trackFilter) return false;
      const m = metricsMap.get(node.node_id);
      if (statusFilter !== 'all' && m?.status !== statusFilter) return false;

      if (difficultyFilter !== 'all') {
        const hasDiff = (m?.directTasks ?? []).some((t) => t.difficulty === difficultyFilter);
        if (!hasDiff && node.kind !== 'track') return false;
      }

      if (phaseWin) {
        const overlapsPhase =
          compareIsoDates(node.start_date, phaseWin.end) <= 0 &&
          compareIsoDates(node.due_date, phaseWin.start) >= 0;
        if (!overlapsPhase) return false;
      }

      if (currentWeekOnly && currentWeekBounds) {
        const overlapsWeek =
          compareIsoDates(node.start_date, currentWeekBounds.end) <= 0 &&
          compareIsoDates(node.due_date, currentWeekBounds.start) >= 0;
        if (!overlapsWeek) return false;
      }

      if (q) {
        const hay = `${node.title} ${node.node_id} ${node.lesson_outline} ${node.objective}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    nodes,
    trackFilter,
    statusFilter,
    difficultyFilter,
    phaseFilter,
    phaseWindowByName,
    currentWeekOnly,
    currentWeekBounds,
    searchQuery,
    metricsMap,
  ]);

  const { highlightedNodeIds, highlightedEdgeIds } = useMemo(
    () => getNodeNeighborhood(selectedNodeId, nodes, edges),
    [selectedNodeId, nodes, edges],
  );

  const allNodesMap = useMemo(
    () => new Map(nodes.map((n) => [n.node_id, n])),
    [nodes],
  );

  const resourcesMap = useMemo(
    () => new Map(resources.map((r) => [r.resource_id, r])),
    [resources],
  );

  const selectedNode = selectedNodeId ? allNodesMap.get(selectedNodeId) ?? null : null;
  const selectedMetrics = selectedNode ? metricsMap.get(selectedNode.node_id) ?? null : null;

  const resetFilters = () => {
    setSearchQuery('');
    setTrackFilter('all');
    setStatusFilter('all');
    setDifficultyFilter('all');
    setPhaseFilter('all');
    setCurrentWeekOnly(false);
    setSelectedNodeId(null);
    setFitTrigger((n) => n + 1);
  };

  if (loading || workspace.loading) {
    return <div aria-busy="true" className="h-64 rounded-xl bg-[var(--bg-surface)]" />;
  }

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Roadmap</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Interactive skill tree projection of imported nodes, hierarchy, and dependencies.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Roadmap"
          areaDescription="Import your canonical workbook to explore all 91 syllabus nodes, 71 dependency edges, and mastery counts."
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Roadmap</h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            Showing {filteredNodes.length} of {nodes.length} nodes · {edges.length} dependency edges
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/journey" className="rounded-lg bg-[var(--accent-jade-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-jade)] no-underline">Weekly plan →</Link>
          <div role="tablist" aria-label="Roadmap view mode" className="inline-flex rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0.5">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'graph'}
              onClick={() => setViewMode('graph')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'graph'
                  ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Network aria-hidden="true" className="h-3.5 w-3.5" />
              Graph Canvas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'tree'}
              onClick={() => setViewMode('tree')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'tree'
                  ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ListTree aria-hidden="true" className="h-3.5 w-3.5" />
              Accessible List / Tree
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCurrentWeekOnly((v) => !v)}
            aria-pressed={currentWeekOnly}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              currentWeekOnly
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <Crosshair aria-hidden="true" className="h-3.5 w-3.5" />
            {currentWeekBounds ? `Week ${currentWeekBounds.weekNo} Focus` : 'Current Week'}
          </button>

          <button
            type="button"
            onClick={() => setShowHierarchyLinks((v) => !v)}
            aria-pressed={showHierarchyLinks}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              showHierarchyLinks
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            <GitBranch aria-hidden="true" className="h-3.5 w-3.5" />
            Hierarchy Links
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="roadmap-search" className="block text-[11px] font-medium text-[var(--text-muted)]">
            Search nodes
          </label>
          <div className="relative mt-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-muted)]"
            />
            <input
              id="roadmap-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Title, ID, topic..."
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="roadmap-track" className="block text-[11px] font-medium text-[var(--text-muted)]">
            Track
          </label>
          <select
            id="roadmap-track"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as TrackType | 'all')}
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All tracks</option>
            {TRACK_ORDER.map((t) => (
              <option key={t} value={t}>
                {TRACK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="roadmap-status" className="block text-[11px] font-medium text-[var(--text-muted)]">
            Status
          </label>
          <select
            id="roadmap-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as RoadmapNodeStatus | 'all')}
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All statuses</option>
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="roadmap-difficulty" className="block text-[11px] font-medium text-[var(--text-muted)]">
            Task difficulty
          </label>
          <select
            id="roadmap-difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as TaskDifficulty | 'all')}
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div>
          <label htmlFor="roadmap-phase" className="block text-[11px] font-medium text-[var(--text-muted)]">
            Phase
          </label>
          <select
            id="roadmap-phase"
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All phases</option>
            {phases.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Graph or Accessible Tree + Detail Drawer */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className={selectedNode ? 'lg:col-span-7' : 'lg:col-span-12'}>
          {viewMode === 'graph' ? (
            <Suspense
              fallback={
                <div
                  aria-busy="true"
                  className="flex h-[560px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-muted)]"
                >
                  Loading interactive skill tree…
                </div>
              }
            >
              <RoadmapGraphCanvas
                nodes={filteredNodes}
                edges={edges}
                metricsMap={metricsMap}
                selectedNodeId={selectedNodeId}
                highlightedNodeIds={highlightedNodeIds}
                highlightedEdgeIds={highlightedEdgeIds}
                showHierarchyLinks={showHierarchyLinks}
                fitTrigger={fitTrigger}
                onSelectNode={(id) => setSelectedNodeId(id)}
              />
            </Suspense>
          ) : (
            <AccessibleRoadmapTree
              nodes={filteredNodes}
              metricsMap={metricsMap}
              selectedNodeId={selectedNodeId}
              highlightedNodeIds={highlightedNodeIds}
              onSelectNode={(id) => setSelectedNodeId(id)}
            />
          )}
        </div>

        {selectedNode && selectedMetrics ? (
          <div className="lg:col-span-5">
            <NodeDetailDrawer
              planId={activePlan.plan_id}
              node={selectedNode}
              metrics={selectedMetrics}
              allNodesMap={allNodesMap}
              allMetricsMap={metricsMap}
              edges={edges}
              resourcesMap={resourcesMap}
              progressMap={workspace.progressMap}
              revisionOffsets={activePlan.revision_offsets_days}
              onClose={() => setSelectedNodeId(null)}
              onSelectNode={(id) => setSelectedNodeId(id)}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AccessibleRoadmapTree({
  nodes,
  metricsMap,
  selectedNodeId,
  highlightedNodeIds,
  onSelectNode,
}: {
  nodes: PlanNode[];
  metricsMap: Map<string, NodeDerivedMetrics>;
  selectedNodeId: string | null;
  highlightedNodeIds: Set<string>;
  onSelectNode: (nodeId: string) => void;
}) {
  return (
    <div className="space-y-4">
      {TRACK_ORDER.map((track) => {
        const trackNodes = nodes.filter((n) => n.track === track);
        if (trackNodes.length === 0) return null;

        return (
          <section
            key={track}
            aria-label={TRACK_LABELS[track]}
            className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent-jade)]">
              {TRACK_LABELS[track]} ({trackNodes.length})
            </h2>
            <ul className="mt-3 space-y-2">
              {trackNodes.map((node) => {
                const m = metricsMap.get(node.node_id);
                const statusInfo = STATUS_META[m?.status ?? 'not_started'];
                const StatusIcon = statusInfo.icon;
                const isSelected = selectedNodeId === node.node_id;
                const inPath = highlightedNodeIds.has(node.node_id);

                return (
                  <li key={node.node_id} className={node.parent_id ? 'pl-4' : ''}>
                    <button
                      type="button"
                      onClick={() => onSelectNode(node.node_id)}
                      aria-pressed={isSelected}
                      className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left ${
                        isSelected
                          ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)]'
                          : inPath
                            ? 'border-[var(--accent-jade)]/60 bg-[var(--bg-elevated)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {node.title}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {node.node_id} · {node.kind} · {node.start_date} → {node.due_date}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          {m && m.totalTasks > 0
                            ? `${m.completedTasks}/${m.totalTasks} (${m.masteryPercent}%)`
                            : 'N/A'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                        >
                          <StatusIcon aria-hidden="true" className="h-3 w-3" />
                          {statusInfo.label}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
