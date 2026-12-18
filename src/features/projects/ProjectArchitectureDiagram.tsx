export type ProjectKey = 'eop' | 'heimdall' | 'repotracker' | 'portfolio';

interface DiagramSpec {
  title: string;
  caption: string;
  erdSummary: string;
  nodes: Array<{ id: string; label: string; sub: string; x: number; y: number; tone?: 'jade' | 'amber' | 'neutral' }>;
  edges: Array<{ from: [number, number]; to: [number, number]; label?: string }>;
}

const SPECS: Record<ProjectKey, DiagramSpec> = {
  eop: {
    title: 'Enterprise Operations Platform (EOP) Architecture & Multi-Tenant ERD',
    caption: 'Org-scoped REST API, RBAC/JWT auth, transactional audit_events, Redis/BullMQ workers, and PostgreSQL schema.',
    erdSummary: 'organizations (1) -> (N) users, projects; projects (1) -> (N) tasks; mutations -> audit_events (same DB txn).',
    nodes: [
      { id: 'client', label: 'React / Client', sub: 'HTTPS + JWT', x: 20, y: 70 },
      { id: 'api', label: 'API + RBAC', sub: 'Rate Limit + Zod', x: 185, y: 70, tone: 'jade' },
      { id: 'pg', label: 'PostgreSQL', sub: 'orgs / tasks / audit', x: 375, y: 24, tone: 'jade' },
      { id: 'redis', label: 'Redis + BullMQ', sub: 'Queues + DLQ + Cache', x: 375, y: 120, tone: 'amber' },
      { id: 'worker', label: 'Async Workers', sub: 'Alerts + SLA Jobs', x: 560, y: 120 },
    ],
    edges: [
      { from: [145, 96], to: [185, 96] },
      { from: [325, 86], to: [375, 50], label: 'Txn' },
      { from: [325, 108], to: [375, 145], label: 'Enqueue' },
      { from: [515, 145], to: [560, 145] },
    ],
  },
  heimdall: {
    title: 'Heimdall Event Processing & Real-Time Alert Pipeline',
    caption: 'Schema-validated ingestion -> Redis Streams buffer -> fingerprint deduplication -> SSE live alerts.',
    erdSummary: 'rules(id, org_id, pattern, cooldown_sec) -> alert_incidents(fingerprint, count, last_seen).',
    nodes: [
      { id: 'sdk', label: 'Producer / SDK', sub: 'Batch JSON Events', x: 20, y: 70 },
      { id: 'ingest', label: 'Ingest API', sub: 'Zod + Backpressure', x: 185, y: 70, tone: 'jade' },
      { id: 'stream', label: 'Redis Streams', sub: 'Bounded Buffer', x: 365, y: 70, tone: 'amber' },
      { id: 'dedup', label: 'Dedup Engine', sub: 'Fingerprint + Cooldown', x: 545, y: 70, tone: 'jade' },
    ],
    edges: [
      { from: [145, 96], to: [185, 96] },
      { from: [325, 96], to: [365, 96] },
      { from: [505, 96], to: [545, 96] },
    ],
  },
  repotracker: {
    title: 'RepoTracker Secure Sync & Webhook Resilience',
    caption: 'Encrypted OAuth tokens, HMAC-verified GitHub webhooks, and conditional ETag incremental polling.',
    erdSummary: 'tracked_repos(id, etag, last_synced_at) -> sync_runs(status, rate_remaining, commit_count).',
    nodes: [
      { id: 'gh', label: 'GitHub Webhooks', sub: 'X-Hub-Signature-256', x: 20, y: 70, tone: 'amber' },
      { id: 'verify', label: 'HMAC + ETag Sync', sub: '304 Zero-Cost Poll', x: 205, y: 70, tone: 'jade' },
      { id: 'pg', label: 'PostgreSQL + FTS', sub: 'Encrypted Tokens', x: 405, y: 70, tone: 'jade' },
    ],
    edges: [
      { from: [160, 96], to: [205, 96] },
      { from: [355, 96], to: [405, 96] },
    ],
  },
  portfolio: {
    title: 'Portfolio Standardization & Interview Readiness Flow',
    caption: 'Uniform READMEs, measured-only benchmark proofs, green CI verification, and STAR walkthrough freeze.',
    erdSummary: 'EOP + Heimdall + RepoTracker -> CI badges + ADR docs + 3 trade-off stories per repo.',
    nodes: [
      { id: 'repos', label: '3 Pinned Repos', sub: 'EOP / Heimdall / Repo', x: 20, y: 70, tone: 'jade' },
      { id: 'ci', label: 'CI + Benchmarks', sub: 'Measured Runs Only', x: 215, y: 70, tone: 'amber' },
      { id: 'mocks', label: 'Mock Deep-Dives', sub: 'STAR + Trade-offs', x: 415, y: 70, tone: 'jade' },
    ],
    edges: [
      { from: [160, 96], to: [215, 96] },
      { from: [365, 96], to: [415, 96] },
    ],
  },
};

export function ProjectArchitectureDiagram({ projectKey }: { projectKey: ProjectKey }) {
  const spec = SPECS[projectKey];
  const titleId = `arch-title-${projectKey}`;
  const descId = `arch-desc-${projectKey}`;

  return (
    <figure className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{spec.title}</h3>
        <span className="font-mono text-xs text-[var(--text-muted)]">Architecture & ERD</span>
      </div>
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 705 190"
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
          className="h-auto w-full min-w-[540px]"
        >
          <title id={titleId}>{spec.title}</title>
          <desc id={descId}>{spec.caption} {spec.erdSummary}</desc>
          <defs>
            <marker
              id={`arrow-${projectKey}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
            </marker>
          </defs>
          <g className="text-[var(--text-muted)]">
            {spec.edges.map((e, i) => (
              <g key={i}>
                <line
                  x1={e.from[0]}
                  y1={e.from[1]}
                  x2={e.to[0]}
                  y2={e.to[1]}
                  stroke="currentColor"
                  strokeWidth="2"
                  markerEnd={`url(#arrow-${projectKey})`}
                />
                {e.label ? (
                  <text
                    x={(e.from[0] + e.to[0]) / 2}
                    y={(e.from[1] + e.to[1]) / 2 - 6}
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {e.label}
                  </text>
                ) : null}
              </g>
            ))}
          </g>
          {spec.nodes.map((node) => {
            const stroke =
              node.tone === 'jade'
                ? '#27B78D'
                : node.tone === 'amber'
                  ? '#F59E0B'
                  : '#64748B';
            return (
              <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                <rect
                  width="138"
                  height="52"
                  rx="8"
                  fill="var(--bg-canvas)"
                  stroke={stroke}
                  strokeWidth="1.5"
                />
                <text
                  x="69"
                  y="22"
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="12"
                  fontWeight="600"
                >
                  {node.label}
                </text>
                <text
                  x="69"
                  y="39"
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
        <p>{spec.caption}</p>
        <p className="font-mono text-[11px] text-[var(--text-muted)]">ERD: {spec.erdSummary}</p>
      </figcaption>
    </figure>
  );
}
