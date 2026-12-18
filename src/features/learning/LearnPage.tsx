import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Compass, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROLE_MARKET_PROFILES } from '@/content/roadmaps/marketReality';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { LessonReader } from '@/features/learning/LessonReader';
import { RoleMarketSuiteCard } from '@/features/learning/RoleMarketSuiteCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import {
  computeLessonCoverage,
  getAllLessons,
  getLessonById,
  resolveLessonForTaskOrNode,
  searchLocalKnowledge,
} from '@/services/lessons/lessonRegistry';
import type { RoadmapRoleId } from '@/services/roadmapGenerator/roadmapGenerator';

export function LearnPage() {
  const { loading, activePlan, nodes, tasks, resources } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [catalogSearch, setCatalogSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'cs_lesson' | 'dsa_module' | 'sql_module' | 'system_design' | 'project_milestone'>('all');
  const [showSuiteGuide, setShowSuiteGuide] = useState(false);
  const inferredRoleId = useMemo<RoadmapRoleId>(() => {
    const prefix = activePlan?.plan_id.split('-')[0] as RoadmapRoleId | undefined;
    return prefix && prefix in ROLE_MARKET_PROFILES ? prefix : 'java_sde1';
  }, [activePlan?.plan_id]);
  const [selectedGuideRole, setSelectedGuideRole] = useState<RoadmapRoleId | null>(null);
  const guideRoleId = selectedGuideRole ?? inferredRoleId;

  const paramLessonId = searchParams.get('lesson');
  const paramTaskId = searchParams.get('task');
  const paramNodeId = searchParams.get('node');

  const allLessons = useMemo(() => getAllLessons(), []);
  const coverage = useMemo(
    () => computeLessonCoverage(nodes, tasks),
    [nodes, tasks],
  );

  const selectedTask = useMemo(
    () => (paramTaskId ? tasks.find((t) => t.task_id === paramTaskId) ?? null : null),
    [tasks, paramTaskId],
  );

  const selectedNode = useMemo(
    () => (paramNodeId ? nodes.find((n) => n.node_id === paramNodeId) ?? null : null),
    [nodes, paramNodeId],
  );

  const activeLesson = useMemo(() => {
    if (paramLessonId) return getLessonById(paramLessonId);
    if (selectedTask || selectedNode) {
      return resolveLessonForTaskOrNode({ task: selectedTask, node: selectedNode });
    }
    return getLessonById('CS01-1') ?? allLessons[0] ?? null;
  }, [paramLessonId, selectedTask, selectedNode, allLessons]);

  const matchedTaskForActiveLesson = useMemo(() => {
    if (selectedTask) return selectedTask;
    if (activeLesson) {
      return tasks.find((t) => t.task_id === activeLesson.id) ?? null;
    }
    return null;
  }, [selectedTask, activeLesson, tasks]);

  const searchHits = useMemo(() => {
    if (!catalogSearch.trim()) return [];
    return searchLocalKnowledge({
      query: catalogSearch,
      tasks,
      resources,
      notes: workspace.notes,
    });
  }, [catalogSearch, tasks, resources, workspace.notes]);

  const filteredCatalogLessons = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return allLessons.filter((l) => {
      if (kindFilter !== 'all' && l.kind !== kindFilter) return false;
      if (!q) return true;
      return `${l.id} ${l.title}`.toLowerCase().includes(q);
    });
  }, [allLessons, kindFilter, catalogSearch]);

  if (loading || workspace.loading) {
    return <div aria-busy="true" className="h-48 rounded-xl bg-[var(--bg-surface)]" />;
  }

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Learn</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Versioned original lessons, knowledge checks, and syllabus modules.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Learn"
          areaDescription="Import your workbook first so all 120 CS lessons, 13 DSA modules, 10 SQL modules, 20 Design cases, and 16 Milestones map cleanly."
        />
      </div>
    );
  }

  const fallbackResources = resources.filter((r) =>
    (selectedTask?.resource_ids ?? selectedNode?.resource_ids ?? []).includes(r.resource_id),
  );
  const scopeId = matchedTaskForActiveLesson?.task_id ?? activeLesson?.id ?? '';
  const existingNote = workspace.notes.find((n) => n.scope_id === scopeId);
  const progress = matchedTaskForActiveLesson
    ? workspace.progressMap.get(matchedTaskForActiveLesson.task_id)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Learn</h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            Syllabus Coverage: CS {coverage.csCovered}/{coverage.csTotal} · DSA Modules{' '}
            {coverage.dsaModulesCovered}/{coverage.dsaModulesTotal} · SQL Modules{' '}
            {coverage.sqlModulesCovered}/{coverage.sqlModulesTotal} · Design{' '}
            {coverage.designCovered}/{coverage.designTotal} · Milestones{' '}
            {coverage.milestonesCovered}/{coverage.milestonesTotal}
          </p>
        </div>

        {/* Local Full-Text Search & Role Guide Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            aria-expanded={showSuiteGuide}
            onClick={() => setShowSuiteGuide((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
              showSuiteGuide
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Compass aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            <span>6-Month Suite & Market Guide</span>
          </button>

          <div className="w-full min-w-[240px] sm:w-72">
            <label htmlFor="learn-search" className="visually-hidden">
              Search lessons, tasks, notes, and resources
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
              />
              <input
                id="learn-search"
                type="search"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search lessons, notes, tasks, resources..."
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>
      </div>

      {showSuiteGuide ? (
        <RoleMarketSuiteCard
          roleId={guideRoleId}
          onSelectRole={setSelectedGuideRole}
          onOpenLesson={(lessonId) => {
            setSearchParams({ lesson: lessonId });
            setShowSuiteGuide(false);
          }}
        />
      ) : null}

      {/* Local Search Results Drawer if typing */}
      {catalogSearch.trim().length > 0 && searchHits.length > 0 ? (
        <section
          aria-label="Search matches"
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-jade)]">
            Local Search Matches ({searchHits.length})
          </p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {searchHits.slice(0, 9).map((hit) => (
              <li key={`${hit.kind}-${hit.id}`}>
                {hit.kind === 'resource' ? (
                  <a
                    href={hit.targetRoute}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs no-underline hover:bg-[var(--bg-hover)]"
                  >
                    <p className="font-semibold text-[var(--accent-jade)]">{hit.title}</p>
                    <p className="truncate text-[var(--text-muted)]">{hit.subtitle}</p>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(hit.targetRoute);
                      setCatalogSearch('');
                    }}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-left text-xs hover:bg-[var(--bg-hover)]"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">{hit.title}</p>
                    <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                      {hit.kind} · {hit.subtitle}
                    </p>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Lesson Selector Strip */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <div className="flex items-center gap-2">
          <BookOpen aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
          <label htmlFor="lesson-kind-filter" className="text-xs font-medium text-[var(--text-muted)]">
            Track:
          </label>
          <select
            id="lesson-kind-filter"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All ({allLessons.length})</option>
            <option value="cs_lesson">
              CS & Advanced Role ({allLessons.filter((l) => l.kind === 'cs_lesson').length})
            </option>
            <option value="dsa_module">
              DSA Modules ({allLessons.filter((l) => l.kind === 'dsa_module').length})
            </option>
            <option value="sql_module">
              SQL Modules ({allLessons.filter((l) => l.kind === 'sql_module').length})
            </option>
            <option value="system_design">
              System Design Cases ({allLessons.filter((l) => l.kind === 'system_design').length})
            </option>
            <option value="project_milestone">
              Project Milestones ({allLessons.filter((l) => l.kind === 'project_milestone').length})
            </option>
          </select>
        </div>

        <div className="min-w-[240px] flex-1">
          <label htmlFor="lesson-picker" className="visually-hidden">
            Choose lesson
          </label>
          <select
            id="lesson-picker"
            value={activeLesson?.id ?? ''}
            onChange={(e) => setSearchParams({ lesson: e.target.value })}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
          >
            {filteredCatalogLessons.map((l) => {
              const p = workspace.progressMap.get(l.id);
              const done =
                p?.status === 'completed' || p?.status === 'revised' || p?.status === 'solved_independently';
              return (
                <option key={l.id} value={l.id}>
                  {done ? '✓ ' : ''}[{l.id}] {l.title}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          {(() => {
            const idx = filteredCatalogLessons.findIndex((l) => l.id === activeLesson?.id);
            const prev = idx > 0 ? filteredCatalogLessons[idx - 1] : null;
            const next =
              idx >= 0 && idx < filteredCatalogLessons.length - 1
                ? filteredCatalogLessons[idx + 1]
                : null;
            return (
              <>
                <button
                  type="button"
                  disabled={!prev}
                  onClick={() => prev && setSearchParams({ lesson: prev.id })}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={!next}
                  onClick={() => next && setSearchParams({ lesson: next.id })}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-jade-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-jade)] hover:brightness-110 disabled:opacity-40"
                >
                  Next Lesson
                  <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </>
            );
          })()}
        </div>

        <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
          {allLessons.length} interactive lessons ready
        </span>
      </div>

      <LessonReader
        key={matchedTaskForActiveLesson?.task_id ?? activeLesson?.id ?? 'general'}
        planId={activePlan.plan_id}
        lesson={activeLesson}
        linkedTask={matchedTaskForActiveLesson}
        fallbackTitle={selectedTask?.title ?? selectedNode?.title ?? 'Lesson'}
        fallbackResources={fallbackResources}
        progress={progress}
        existingNote={existingNote}
        revisionOffsets={activePlan.revision_offsets_days}
      />
    </div>
  );
}
