import { ArrowUpRight, Briefcase, ChevronRight, Compass, Layers, ShieldAlert } from 'lucide-react';
import { useId } from 'react';
import { ROLE_MARKET_PROFILES } from '@/content/roadmaps/marketReality';
import {
  ALL_ROLE_ADVANCED_LESSONS,
  getAdvancedLessonIdsForRole,
} from '@/content/roadmaps/roleAdvancedLessons';
import { ROLE_PRESETS, type RoadmapRoleId } from '@/services/roadmapGenerator/roadmapGenerator';

interface RoleMarketSuiteCardProps {
  roleId: RoadmapRoleId;
  onSelectRole?: (roleId: RoadmapRoleId) => void;
  onOpenLesson?: (lessonId: string) => void;
  compact?: boolean;
}

const ADV_LESSON_BY_ID = new Map(ALL_ROLE_ADVANCED_LESSONS.map((l) => [l.id, l] as const));

export function RoleMarketSuiteCard({
  roleId,
  onSelectRole,
  onOpenLesson,
  compact = false,
}: RoleMarketSuiteCardProps) {
  const headingId = useId();
  const profile = ROLE_MARKET_PROFILES[roleId] ?? ROLE_MARKET_PROFILES.java_sde1;
  const advIds = getAdvancedLessonIdsForRole(profile.roleId);

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-jade)]">
            2026–2027 Market Reality & 6-Month Prep Suite
          </p>
          <h3 id={headingId} className="mt-1 text-base font-semibold text-[var(--text-primary)]">
            {profile.roleTitle} · {profile.field}
          </h3>
          <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
            {profile.indiaFresherCtcBand}
          </p>
        </div>

        {onSelectRole ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose role guide">
            {ROLE_PRESETS.map((preset) => {
              const active = preset.id === profile.roleId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectRole(preset.id)}
                  aria-pressed={active}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {preset.title}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Market & AI-Era Signal */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Briefcase aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            Current Hiring Reality
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
            {profile.currentMarketSituation}
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Compass aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-sky)]" />
            AI-Era Bar Shift
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
            {profile.aiEraShift}
          </p>
        </div>
      </div>

      {/* Non-exclusive native disclosures so learners inspect only what they need */}
      <div className="space-y-2">
        <details
          open={!compact}
          className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
        >
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-jade)] transition-transform group-open:rotate-90"
            />
            <Layers aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--accent-jade)]" />
            <span>6-Month Execution Timeline & Exit Gates (Months 1–6)</span>
          </summary>
          <div className="grid gap-2.5 border-t border-[var(--border-subtle)] p-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {profile.sixMonthPhases.map((phase) => (
              <div
                key={phase.monthRange}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-jade)]">
                  {phase.monthRange}
                </p>
                <p className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                  {phase.title}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {phase.focus}
                </p>
                <p className="mt-2 border-t border-[var(--border-subtle)] pt-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
                  Gate: {phase.exitGate}
                </p>
              </div>
            ))}
          </div>
        </details>

        <details className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-amber)] transition-transform group-open:rotate-90"
            />
            <ShieldAlert
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-amber)]"
            />
            <span>Interview Loop, Rejection Traps & Non-Negotiable Bar</span>
          </summary>
          <div className="grid gap-4 border-t border-[var(--border-subtle)] p-3.5 md:grid-cols-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Actual Interview Loop
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {profile.hiringLoopRounds.map((round) => (
                  <li key={round} className="leading-relaxed">
                    {round}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-rose)]">
                Rejection Traps to Avoid
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {profile.rejectionTraps.map((trap) => (
                  <li key={trap} className="leading-relaxed">
                    {trap}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-jade)]">
                Non-Negotiable Bar
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {profile.nonNegotiableSkills.map((skill) => (
                  <li key={skill} className="leading-relaxed">
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </details>

        <details
          open={!compact}
          className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
        >
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-jade)] transition-transform group-open:rotate-90"
            />
            <span>
              {advIds.length} Role Advanced Deep-Dives & Free Prep Sites ({profile.freeSuiteLinks.length})
            </span>
          </summary>
          <div className="space-y-4 border-t border-[var(--border-subtle)] p-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Advanced Engineering Curriculum Included in This Role Plan
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {advIds.map((id) => {
                  const doc = ADV_LESSON_BY_ID.get(id);
                  if (!doc) return null;
                  return onOpenLesson ? (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onOpenLesson(id)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-left transition hover:border-[var(--accent-jade)]"
                    >
                      <p className="font-mono text-[10px] text-[var(--accent-jade)]">{id}</p>
                      <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                        {doc.title}
                      </p>
                    </button>
                  ) : (
                    <div
                      key={id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                    >
                      <p className="font-mono text-[10px] text-[var(--accent-jade)]">{id}</p>
                      <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                        {doc.title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Free External Prep Suite (Ranked for {profile.roleTitle})
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {profile.freeSuiteLinks.map((site) => (
                  <a
                    key={site.url + site.label}
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 no-underline transition hover:border-[var(--accent-jade)]"
                  >
                    <p className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--accent-jade)]">
                      <span>{site.label}</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      {site.category}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                      {site.howToUse}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
