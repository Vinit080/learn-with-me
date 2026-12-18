import { useMemo, useState } from 'react';

interface ParsedNode {
  id: string;
  label: string;
  shape: 'rect' | 'db' | 'round';
}

interface ParsedEdge {
  from: string;
  to: string;
  label?: string;
}

function cleanLabel(raw: string): string {
  return raw.replace(/^["'`]|["'`]$/g, '').trim();
}

function parseNodeToken(token: string): ParsedNode {
  const t = token.trim();
  // Match ID[("Label")] -> db cylinder
  const dbMatch = /^([A-Za-z0-9_-]+)\[\((.+)\)\]$/.exec(t);
  if (dbMatch) return { id: dbMatch[1]!, label: cleanLabel(dbMatch[2]!), shape: 'db' };

  // Match ID(("Label")) or ID(["Label"])
  const roundMatch = /^([A-Za-z0-9_-]+)\(\((.+)\)\)$/.exec(t);
  if (roundMatch) return { id: roundMatch[1]!, label: cleanLabel(roundMatch[2]!), shape: 'round' };

  // Match ID["Label"] or ID[Label]
  const rectMatch = /^([A-Za-z0-9_-]+)\[(.+)\]$/.exec(t);
  if (rectMatch) return { id: rectMatch[1]!, label: cleanLabel(rectMatch[2]!), shape: 'rect' };

  // Match ID("Label")
  const parenMatch = /^([A-Za-z0-9_-]+)\((.+)\)$/.exec(t);
  if (parenMatch) return { id: parenMatch[1]!, label: cleanLabel(parenMatch[2]!), shape: 'round' };

  return { id: t, label: t, shape: 'rect' };
}

function parseMermaidFlow(spec: string): {
  direction: 'LR' | 'TD';
  nodes: ParsedNode[];
  edges: ParsedEdge[];
} {
  const lines = spec
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%') && !l.startsWith('subgraph') && l !== 'end');

  let direction: 'LR' | 'TD' = 'LR';
  const nodeMap = new Map<string, ParsedNode>();
  const edges: ParsedEdge[] = [];

  const ensureNode = (raw: string): string => {
    const parsed = parseNodeToken(raw);
    const existing = nodeMap.get(parsed.id);
    if (!existing || (existing.label === existing.id && parsed.label !== parsed.id)) {
      nodeMap.set(parsed.id, parsed);
    }
    return parsed.id;
  };

  for (const line of lines) {
    if (/^(flowchart|graph)\s+(TD|TB)/i.test(line)) {
      direction = 'TD';
      continue;
    }
    if (/^(flowchart|graph)\s+LR/i.test(line)) {
      direction = 'LR';
      continue;
    }

    // Split chained edges like A --> B --> C or A -->|label| B
    const segments = line.split(/\s*(-->|-\.->|==>)\s*/);
    if (segments.length >= 3) {
      for (let i = 0; i < segments.length - 2; i += 2) {
        const leftRaw = segments[i]!;
        let rightRaw = segments[i + 2]!;
        let edgeLabel: string | undefined;

        const labelMatch = /^\|([^|]+)\|\s*(.+)$/.exec(rightRaw);
        if (labelMatch) {
          edgeLabel = cleanLabel(labelMatch[1]!);
          rightRaw = labelMatch[2]!;
        }

        const fromId = ensureNode(leftRaw);
        const toId = ensureNode(rightRaw);
        edges.push({ from: fromId, to: toId, label: edgeLabel });
      }
    } else if (/^[A-Za-z0-9_-]+\[/.test(line) || /^[A-Za-z0-9_-]+\(/.test(line)) {
      ensureNode(line);
    }
  }

  return { direction, nodes: Array.from(nodeMap.values()), edges };
}

interface MermaidDiagramSvgProps {
  mermaid: string;
  accessibleDescription: string;
}

export function MermaidDiagramSvg({
  mermaid,
  accessibleDescription,
}: MermaidDiagramSvgProps) {
  const [showRaw, setShowRaw] = useState(false);

  const layout = useMemo(() => {
    const { direction, nodes, edges } = parseMermaidFlow(mermaid);
    if (nodes.length === 0) return null;

    // Assign topological column/layer ranks cleanly via BFS relaxation
    const rank = new Map<string, number>();
    for (const n of nodes) rank.set(n.id, 0);
    for (let pass = 0; pass < nodes.length; pass++) {
      for (const e of edges) {
        const rFrom = rank.get(e.from) ?? 0;
        const rTo = rank.get(e.to) ?? 0;
        if (rTo <= rFrom) {
          rank.set(e.to, Math.min(nodes.length - 1, rFrom + 1));
        }
      }
    }

    const byRank = new Map<number, ParsedNode[]>();
    for (const n of nodes) {
      const r = rank.get(n.id) ?? 0;
      const arr = byRank.get(r) ?? [];
      arr.push(n);
      byRank.set(r, arr);
    }

    const nodeW = 152;
    const nodeH = 52;
    const gapX = 48;
    const gapY = 34;
    const pad = 20;

    const coords = new Map<string, { x: number; y: number }>();
    const maxRank = Math.max(...Array.from(byRank.keys()));
    const maxLaneCount = Math.max(...Array.from(byRank.values()).map((a) => a.length));

    for (const [r, group] of byRank.entries()) {
      group.forEach((node, idx) => {
        if (direction === 'LR') {
          const x = pad + r * (nodeW + gapX);
          const totalH = group.length * nodeH + (group.length - 1) * gapY;
          const fullH = maxLaneCount * nodeH + (maxLaneCount - 1) * gapY;
          const y = pad + (fullH - totalH) / 2 + idx * (nodeH + gapY);
          coords.set(node.id, { x, y });
        } else {
          const totalW = group.length * nodeW + (group.length - 1) * gapX;
          const fullW = maxLaneCount * nodeW + (maxLaneCount - 1) * gapX;
          const x = pad + (fullW - totalW) / 2 + idx * (nodeW + gapX);
          const y = pad + r * (nodeH + gapY);
          coords.set(node.id, { x, y });
        }
      });
    }

    const width =
      direction === 'LR'
        ? pad * 2 + (maxRank + 1) * nodeW + maxRank * gapX
        : pad * 2 + maxLaneCount * nodeW + Math.max(0, maxLaneCount - 1) * gapX;
    const height =
      direction === 'LR'
        ? pad * 2 + maxLaneCount * nodeH + Math.max(0, maxLaneCount - 1) * gapY
        : pad * 2 + (maxRank + 1) * nodeH + maxRank * gapY;

    return { direction, nodes, edges, coords, width, height, nodeW, nodeH };
  }, [mermaid]);

  return (
    <figure className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-jade)]">
          Architecture &amp; Flow Diagram
        </figcaption>
        <button
          type="button"
          onClick={() => setShowRaw((v) => !v)}
          className="rounded px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {showRaw ? 'Visual View' : 'Mermaid Spec'}
        </button>
      </div>

      {layout && !showRaw ? (
        <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            role="img"
            aria-label={accessibleDescription}
            className="mx-auto h-auto max-h-[260px] w-full min-w-[360px]"
          >
            <defs>
              <marker
                id="lesson-flow-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-jade)" />
              </marker>
            </defs>

            {layout.edges.map((edge, idx) => {
              const p1 = layout.coords.get(edge.from);
              const p2 = layout.coords.get(edge.to);
              if (!p1 || !p2) return null;

              const x1 =
                layout.direction === 'LR' ? p1.x + layout.nodeW : p1.x + layout.nodeW / 2;
              const y1 =
                layout.direction === 'LR' ? p1.y + layout.nodeH / 2 : p1.y + layout.nodeH;
              const x2 = layout.direction === 'LR' ? p2.x : p2.x + layout.nodeW / 2;
              const y2 = layout.direction === 'LR' ? p2.y + layout.nodeH / 2 : p2.y;

              return (
                <g key={idx}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="var(--border-strong)"
                    strokeWidth="2"
                    markerEnd="url(#lesson-flow-arrow)"
                  />
                  {edge.label ? (
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 5}
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {edge.label}
                    </text>
                  ) : null}
                </g>
              );
            })}

            {layout.nodes.map((node, i) => {
              const pos = layout.coords.get(node.id);
              if (!pos) return null;
              const stroke =
                node.shape === 'db'
                  ? 'var(--accent-amber)'
                  : i === 0 || i === layout.nodes.length - 1
                    ? 'var(--accent-jade)'
                    : 'var(--border-strong)';
              const display =
                node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label;
              return (
                <g key={node.id} transform={`translate(${pos.x}, ${pos.y})`}>
                  <rect
                    width={layout.nodeW}
                    height={layout.nodeH}
                    rx={node.shape === 'round' ? 24 : 8}
                    fill="var(--bg-canvas)"
                    stroke={stroke}
                    strokeWidth="1.5"
                  />
                  <text
                    x={layout.nodeW / 2}
                    y={layout.nodeH / 2 + 4}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {display}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <pre className="mt-2 overflow-x-auto rounded bg-[var(--bg-surface)] p-3 font-mono text-[11px] text-[var(--text-muted)]">
          {mermaid}
        </pre>
      )}

      <p className="mt-2 text-xs text-[var(--text-muted)]">{accessibleDescription}</p>
    </figure>
  );
}
