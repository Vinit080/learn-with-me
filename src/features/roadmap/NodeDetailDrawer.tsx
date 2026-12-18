import {
  ArrowRight,
  ExternalLink,
  Lock,
  Play,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  removePrerequisiteOverride,
  savePrerequisiteOverride,
  updateTaskProgressStatus,
} from '@/db/repositories/progressRepository';
import type { NodeDerivedMetrics } from '@/domain/calculations/roadmap';
import type {
  PlanEdge,
  PlanNode,
  PlanResource,
  PlanTask,
  TaskProgressRecord,
} from '@/domain/types/plan';
import { STATUS_META } from '@/features/roadmap/SkillNodeCard';
import { useUiStore } from '@/stores/uiStore';

interface NodeDetailDrawerProps {
  planId: string;
  node: PlanNode;
  metrics: NodeDerivedMetrics;
  allNodesMap: Map<string, PlanNode>;
  allMetricsMap: Map<string, NodeDerivedMetrics>;
  edges: PlanEdge[];
  resourcesMap: Map<string, PlanResource>;
  progressMap: Map<string, TaskProgressRecord>;
  revisionOffsets: number[];
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
}

export function NodeDetailDrawer({
  planId,
  node,
  metrics,
  allNodesMap,
  allMetricsMap,
  edges,
  resourcesMap,
  progressMap,
  revisionOffsets,
  onClose,
  onSelectNode,
}: NodeDetailDrawerProps) {
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);
  const [overrideTargetPrereq, setOverrideTargetPrereq] = useState<string | null>(null);
  const [overrideReason, setOverrideReason] = useState('');

  const statusInfo = STATUS_META[metrics.status];
  const StatusIcon = statusInfo.icon;

  const incomingEdges = edges.filter((e) => e.to_node_id === node.node_id);
  const nodeResources = node.resource_ids
    .map((id) => resourcesMap.get(id))
    .filter((r): r is PlanResource => Boolean(r));

  const handleStartLearning = (task?: PlanTask) => {
    const targetTask = task ?? metrics.directTasks[0];
    if (!targetTask) {
      navigate(`/learn?node=${encodeURIComponent(node.node_id)}`);
      return;
    }
    if (targetTask.workspace_type === 'code' || targetTask.workspace_type === 'sql') {
      navigate(`/practice?task=${encodeURIComponent(targetTask.task_id)}`);
    } else if (targetTask.workspace_type === 'project') {
      navigate(`/projects?task=${encodeURIComponent(targetTask.task_id)}`);
    } else if (targetTask.workspace_type === 'mock') {
      navigate(`/career?task=${encodeURIComponent(targetTask.task_id)}`);
    } else {
      navigate(`/learn?node=${encodeURIComponent(node.node_id)}&task=${encodeURIComponent(targetTask.task_id)}`);
    }
  };

  const handleSaveOverride = async (fromNodeId: string) => {
    if (!overrideReason.trim()) {
      pushToast({
        title: 'Override reason required',
        description: 'Document why you are bypassing this required prerequisite.',
        tone: 'warning',
      });
      return;
    }
    await savePrerequisiteOverride({
      planId,
      fromNodeId,
      toNodeId: node.node_id,
      reason: overrideReason.trim(),
    });
    setOverrideTargetPrereq(null);
    setOverrideReason('');
    pushToast({
      title: 'Prerequisite overridden',
      description: `Unlocked "${node.title}" with recorded reason.`,
      tone: 'success',
    });
  };

  return (
    <aside
      aria-label={`Node details: ${node.title}`}
      className="card-surface flex flex-col rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[var(--accent-jade)]">
              {node.track} · {node.kind}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
            >
              <StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />
              {statusInfo.label}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)]">{node.title}</h2>
          <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
            {node.node_id} · {node.start_date} → {node.due_date} · Effort:{' '}
            {metrics.estimatedMinutes > 0
              ? `${Math.round((metrics.estimatedMinutes / 60) * 10) / 10}h (${metrics.estimatedMinutes}m)`
              : 'N/A'}
          </p>
        </div>

        <button
          type="button"
          aria-label="Close node details"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Mastery (Mandatory Descendants)
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
            {metrics.totalTasks === 0
              ? 'N/A (empty node)'
              : `${metrics.completedTasks} / ${metrics.totalTasks} (${metrics.masteryPercent}%)`}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => handleStartLearning()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-jade-fg)] hover:opacity-95 sm:w-auto"
          >
            <Play aria-hidden="true" className="h-4 w-4" />
            {metrics.status === 'not_started' ? 'Start Learning' : 'Resume Learning'}
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-3 text-sm">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Lesson Outline
          </h3>
          <p className="mt-1 text-[var(--text-primary)]">{node.lesson_outline || '—'}</p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Objective
          </h3>
          <p className="mt-1 text-[var(--text-primary)]">{node.objective || '—'}</p>
        </div>
      </div>

      {/* Prerequisites */}
      {incomingEdges.length > 0 ? (
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Prerequisites ({incomingEdges.length})
          </h3>
          <ul className="mt-2 space-y-2">
            {incomingEdges.map((edge) => {
              const prereqNode = allNodesMap.get(edge.from_node_id);
              const prereqMetrics = allMetricsMap.get(edge.from_node_id);
              const isBlocked = metrics.blockedByNodeIds.includes(edge.from_node_id);
              const isOverridden = metrics.overriddenPrereqIds.includes(edge.from_node_id);

              return (
                <li
                  key={edge.edge_id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {edge.relationship === 'requires' ? (
                        isBlocked ? (
                          <Lock aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-danger)]" />
                        ) : (
                          <Unlock aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                        )
                      ) : (
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectNode(edge.from_node_id)}
                        className="text-left text-xs font-semibold text-[var(--text-primary)] underline-offset-2 hover:underline"
                      >
                        {prereqNode?.title ?? edge.from_node_id}
                      </button>
                      <span className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        {edge.relationship} · {prereqMetrics?.status.replace('_', ' ') ?? 'unknown'}
                      </span>
                    </div>

                    {isBlocked ? (
                      <button
                        type="button"
                        onClick={() =>
                          setOverrideTargetPrereq(
                            overrideTargetPrereq === edge.from_node_id ? null : edge.from_node_id,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded border border-[var(--accent-amber)]/60 bg-[var(--accent-amber-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-amber-text)]"
                      >
                        <ShieldAlert aria-hidden="true" className="h-3 w-3" />
                        Override prerequisite
                      </button>
                    ) : isOverridden ? (
                      <button
                        type="button"
                        onClick={() =>
                          void removePrerequisiteOverride(planId, edge.from_node_id, node.node_id)
                        }
                        className="text-[11px] font-medium text-[var(--text-muted)] underline"
                      >
                        Clear override
                      </button>
                    ) : null}
                  </div>

                  {overrideTargetPrereq === edge.from_node_id ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label htmlFor={`override-${edge.edge_id}`} className="visually-hidden">
                        Reason for overriding prerequisite
                      </label>
                      <input
                        id={`override-${edge.edge_id}`}
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Reason for overriding required prerequisite..."
                        className="min-w-0 flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveOverride(edge.from_node_id)}
                        className="rounded bg-[var(--accent-jade)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)]"
                      >
                        Confirm Override
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Resources */}
      {nodeResources.length > 0 ? (
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Resources
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {nodeResources.map((res) => (
              <a
                key={res.resource_id}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--accent-jade)] no-underline hover:bg-[var(--bg-hover)]"
              >
                {res.title}
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {/* Direct Tasks */}
      <div className="mt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Direct Tasks ({metrics.directTasks.length})
        </h3>
        {metrics.directTasks.length === 0 ? (
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            Grouping node — tasks live in child modules ({metrics.totalTasks} total descendant tasks).
          </p>
        ) : (
          <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
            {metrics.directTasks.map((task) => {
              const prog = progressMap.get(task.task_id);
              const done =
                prog?.status === 'completed' ||
                prog?.status === 'solved_independently' ||
                prog?.status === 'solved_with_help' ||
                prog?.status === 'revised';
              return (
                <li
                  key={task.task_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {task.title}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      {task.task_id} · {task.scheduled_date} · {task.difficulty}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void updateTaskProgressStatus({
                          planId,
                          taskId: task.task_id,
                          status: done ? 'not_started' : 'completed',
                          revisionOffsets,
                        })
                      }
                      className={`rounded px-2 py-1 text-[11px] font-semibold ${
                        done
                          ? 'bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                          : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      {done ? 'Done' : 'Mark Done'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartLearning(task)}
                      className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      Open
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
