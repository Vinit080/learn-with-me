import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Filter, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '@/db/dexie/database';
import {
  buildProgressReportMarkdown,
  computeAnalyticsSnapshot,
  type RatioMetric,
} from '@/domain/calculations/analytics';
import { TRACK_LABELS, TRACK_ORDER } from '@/domain/calculations/roadmap';
import { getTodayKolkataIsoDate } from '@/domain/date';
import type { TrackType } from '@/domain/types/plan';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';

function fmtPct(r: RatioMetric): string {
  return r.percent !== null ? `${r.percent}%` : 'N/A';
}

const HEATMAP_TONES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
  1: 'bg-emerald-950/70 border-emerald-800/60',
  2: 'bg-emerald-800/70 border-emerald-600/60',
  3: 'bg-emerald-600/80 border-emerald-400/70',
  4: 'bg-[var(--accent-jade)] border-emerald-300',
};

export function AnalyticsPage() {
  const { activePlan, days, nodes, tasks } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const prefs = useLiveQuery(() => db.preferences.get('default'));

  const [trackFilter, setTrackFilter] = useState<TrackType | 'all'>('all');
  const [customStart, setCustomStart] = useState<string | null>(null);
  const [customEnd, setCustomEnd] = useState<string | null>(null);

  const startDate = customStart ?? activePlan?.start_date ?? '2026-12-18';
  const endDate = customEnd ?? activePlan?.end_date ?? '2027-04-30';
  const referenceTodayIso = prefs?.selected_date ?? getTodayKolkataIsoDate();

  const snapshot = useMemo(() => {
    if (!activePlan) return null;
    return computeAnalyticsSnapshot({
      plan: activePlan,
      days,
      nodes,
      tasks,
      progressList: workspace.progressList,
      sessions: workspace.sessions,
      reviews: workspace.reviews,
      attempts: workspace.attempts,
      applications: workspace.applications,
      mockFeedback: workspace.mockFeedback,
      filter: { startDate, endDate, track: trackFilter },
      referenceTodayIso,
    });
  }, [
    activePlan,
    days,
    nodes,
    tasks,
    workspace.progressList,
    workspace.sessions,
    workspace.reviews,
    workspace.attempts,
    workspace.applications,
    workspace.mockFeedback,
    startDate,
    endDate,
    trackFilter,
    referenceTodayIso,
  ]);

  const handleDownloadReport = () => {
    if (!activePlan || !snapshot) return;
    const md = buildProgressReportMarkdown(activePlan, snapshot, {
      startDate,
      endDate,
      track: trackFilter,
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ascend-progress-${activePlan.plan_id}-${referenceTodayIso}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activePlan || !snapshot) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Analytics</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Strict numerator/denominator tracking from real IndexedDB completion and session records.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Analytics"
          areaDescription="No fake charts or invented completion percentages — import your workbook to initialize tracking."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Analytics</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Real IndexedDB counts with strict numerator/denominator math — zero synthetic baselines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            Verified local state
          </span>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:brightness-110"
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            Export Markdown Report
          </button>
        </div>
      </header>

      {/* Date Bounds & Track Filters */}
      <section
        aria-label="Analytics filters"
        className="flex flex-wrap items-end gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <Filter aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
          Scope Filters
        </div>
        <div>
          <label htmlFor="analytics-start" className="block text-[11px] text-[var(--text-muted)]">
            From Date
          </label>
          <input
            id="analytics-start"
            type="date"
            value={startDate}
            min={activePlan.start_date}
            max={activePlan.end_date}
            onChange={(e) => setCustomStart(e.target.value || null)}
            className="mt-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label htmlFor="analytics-end" className="block text-[11px] text-[var(--text-muted)]">
            To Date
          </label>
          <input
            id="analytics-end"
            type="date"
            value={endDate}
            min={activePlan.start_date}
            max={activePlan.end_date}
            onChange={(e) => setCustomEnd(e.target.value || null)}
            className="mt-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label htmlFor="analytics-track" className="block text-[11px] text-[var(--text-muted)]">
            Track
          </label>
          <select
            id="analytics-track"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as TrackType | 'all')}
            className="mt-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All 6 Tracks</option>
            {TRACK_ORDER.map((t) => (
              <option key={t} value={t}>
                {TRACK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setCustomStart(null);
            setCustomEnd(null);
            setTrackFilter('all');
          }}
          className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
        >
          Reset Filters
        </button>
      </section>

      {/* Primary KPI Strip */}
      <section aria-label="Core placement preparation KPIs" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Study Hours Logged vs Planned</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {snapshot.studiedHours}h / {snapshot.plannedHours}h
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--accent-jade)]">
            {fmtPct(snapshot.hoursRatio)} · {snapshot.completionsInRangeCount} activity completions
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Unique DSA Solved</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent-jade)]">
            {snapshot.dsaUniqueSolved.numerator} / {snapshot.dsaUniqueSolved.denominator}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {fmtPct(snapshot.dsaUniqueSolved)} · {snapshot.dsaSolvedIndependently} independent ·{' '}
            {snapshot.dsaSolvedWithHelp} w/ help
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">SQL & CS Lessons</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            SQL {snapshot.sqlDone.numerator}/{snapshot.sqlDone.denominator} · CS{' '}
            {snapshot.csLessonsDone.numerator}/{snapshot.csLessonsDone.denominator}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            CS counts 120 lessons separately from module guides
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Submitted Applications (Distinct)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent-amber)]">
            {snapshot.applicationsSubmitted.numerator} / {snapshot.applicationsSubmitted.denominator}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {snapshot.applicationsDraftExcluded} drafts excluded · Due adherence{' '}
            {snapshot.adherencePercent !== null ? `${snapshot.adherencePercent}%` : 'N/A'}
          </p>
        </div>
      </section>

      {/* Secondary Milestone Strip */}
      <section aria-label="Design, Projects, Mocks, and Revisions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-mono text-xs">
          <span className="text-[var(--text-muted)]">System Design Cases: </span>
          <strong className="text-[var(--text-primary)]">
            {snapshot.designCasesDone.numerator} / {snapshot.designCasesDone.denominator} (
            {fmtPct(snapshot.designCasesDone)})
          </strong>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-mono text-xs">
          <span className="text-[var(--text-muted)]">Project Milestones: </span>
          <strong className="text-[var(--text-primary)]">
            {snapshot.milestonesDone.numerator} / {snapshot.milestonesDone.denominator} (
            {fmtPct(snapshot.milestonesDone)})
          </strong>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-mono text-xs">
          <span className="text-[var(--text-muted)]">Mock Interviews: </span>
          <strong className="text-[var(--text-primary)]">
            {snapshot.mocksDone.numerator} / {snapshot.mocksDone.denominator} (
            {fmtPct(snapshot.mocksDone)})
          </strong>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-mono text-xs">
          <span className="text-[var(--text-muted)]">Spaced Revisions: </span>
          <strong className="text-[var(--text-primary)]">
            {snapshot.completedReviewsCount} done · {snapshot.pendingReviewsCount} queued
          </strong>
        </div>
      </section>

      {/* Charts Row: Weekly Hours/Activity vs Track Progress */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Weekly planned vs studied hours and activity completions"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Weekly Hours & Activity Trend (by Study/Completion Date)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Actual studied hours and completed tasks bucketed by real activity dates vs weekly
              planned hours.
            </p>
          </div>
          {snapshot.weeklyTrends.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              No days fall in the selected filter range.
            </p>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height={250} minWidth={240}>
                <ComposedChart data={snapshot.weeklyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2B38" />
                  <XAxis dataKey="weekLabel" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141E28',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="plannedHours" name="Planned hrs" fill="#334155" />
                  <Bar dataKey="studiedHours" name="Studied hrs" fill="#27B78D" />
                  <Line
                    type="monotone"
                    dataKey="completedCount"
                    name="Completions"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section
          aria-label="Current application stage snapshot"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Application Pipeline — Current Stage Snapshot
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Current stage counts only ({snapshot.applicationsDraftExcluded} drafts excluded; not
              cumulative transition history).
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height={250} minWidth={240}>
              <BarChart data={snapshot.stageSnapshot}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2B38" />
                <XAxis dataKey="stage" stroke="#94A3B8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141E28',
                    borderColor: '#334155',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Current Apps" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Track Mastery & DSA Pattern Bars */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Track completion percentages"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
            Track Progress (Filtered Window)
          </h2>
          <ul className="space-y-3">
            {snapshot.trackBreakdown.map((row) => (
              <li key={row.track} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">{row.label}</span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {row.completed} / {row.total} (
                    {row.percent !== null ? `${row.percent}%` : 'N/A'})
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-jade)] transition-all"
                    style={{ width: `${row.percent ?? 0}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label="DSA pattern breakdown"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
            DSA Pattern Breakdown ({snapshot.dsaPatterns.length} Modules)
          </h2>
          {snapshot.dsaPatterns.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No DSA modules in plan.</p>
          ) : (
            <ul className="max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
              {snapshot.dsaPatterns.map((pat) => (
                <li key={pat.nodeId} className="space-y-1">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {pat.nodeId} · {pat.title}
                    </span>
                    <span className="shrink-0 font-mono text-[var(--text-muted)]">
                      {pat.solved} / {pat.total} (
                      {pat.percent !== null ? `${pat.percent}%` : 'N/A'})
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-amber)]"
                      style={{ width: `${pat.percent ?? 0}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Study Activity Heatmap */}
      <section
        aria-label="Study activity heatmap across preparation window"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Daily Activity Heatmap ({snapshot.heatmapDays.length} days)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Shaded strictly by logged study session hours + daily task completions (not planned
              hours).
            </p>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
            <span>0h</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`inline-block h-3 w-3 rounded-sm border ${
                  HEATMAP_TONES[lvl as 0 | 1 | 2 | 3 | 4]
                }`}
              />
            ))}
            <span>6h+</span>
          </div>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(14px,1fr))] gap-1">
          {snapshot.heatmapDays.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date} (${cell.dayType}): ${cell.studiedHours}h studied, ${cell.completions} completed (planned ${cell.plannedHours}h)`}
              aria-label={`${cell.date}: ${cell.studiedHours} hours studied, ${cell.completions} completed`}
              className={`h-3.5 w-3.5 rounded-[3px] border ${HEATMAP_TONES[cell.intensity]}`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
