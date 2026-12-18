import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Archive,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  RotateCcw,
} from 'lucide-react';
import type { RoadmapNodeStatus } from '@/domain/calculations/roadmap';
import type {
  SkillNodeData,
  TrackLaneHeaderData,
} from '@/features/roadmap/layoutRoadmap';

export const STATUS_META: Record<
  RoadmapNodeStatus,
  {
    label: string;
    icon: typeof Circle;
    badgeClass: string;
  }
> = {
  not_started: {
    label: 'Not started',
    icon: Circle,
    badgeClass: 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]',
  },
  in_progress: {
    label: 'In progress',
    icon: Clock,
    badgeClass: 'border-[var(--accent-jade)]/40 bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]',
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    badgeClass: 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]',
  },
  review_due: {
    label: 'Review due',
    icon: RotateCcw,
    badgeClass: 'border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)]',
  },
  blocked: {
    label: 'Blocked',
    icon: Lock,
    badgeClass: 'border-[var(--accent-danger)]/50 bg-[var(--accent-danger-soft)] text-[var(--accent-danger)]',
  },
  archived: {
    label: 'Archived',
    icon: Archive,
    badgeClass: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]',
  },
};

export function TrackLaneHeaderNode({ data }: NodeProps) {
  const lane = data as TrackLaneHeaderData;
  return (
    <div className="pointer-events-none flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
      <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent-jade)]">
        {lane.label}
      </span>
      <span className="font-mono text-[11px] text-[var(--text-muted)]">
        ({lane.nodeCount} nodes)
      </span>
    </div>
  );
}

export function SkillNodeCard({ data }: NodeProps) {
  const { node, metrics, isSelected, isHighlighted, isDimmed, onSelect } =
    data as SkillNodeData;
  const statusInfo = STATUS_META[metrics.status];
  const StatusIcon = statusInfo.icon;

  return (
    <div
      className={`w-[248px] rounded-xl border bg-[var(--bg-surface)] p-3 shadow-md transition-opacity ${
        isSelected
          ? 'border-[var(--accent-jade)] ring-2 ring-[var(--accent-jade)]/40'
          : isHighlighted
            ? 'border-[var(--accent-jade)]/70'
            : 'border-[var(--border-strong)]'
      } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !bg-[var(--border-strong)]" />
      <button
        type="button"
        onClick={() => onSelect(node.node_id)}
        className="w-full text-left focus:outline-none"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
            {node.track} · {node.kind}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusInfo.badgeClass}`}
          >
            <StatusIcon aria-hidden="true" className="h-3 w-3" />
            {statusInfo.label}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs font-semibold leading-4 text-[var(--text-primary)]">
          {node.title}
        </p>

        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
          <span>
            {metrics.totalTasks === 0
              ? 'Mastery: N/A'
              : `${metrics.completedTasks}/${metrics.totalTasks} (${metrics.masteryPercent}%)`}
          </span>
          <span>{node.start_date.slice(5)}</span>
        </div>
      </button>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !bg-[var(--accent-jade)]" />
    </div>
  );
}
