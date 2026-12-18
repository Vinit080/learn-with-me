import { ArrowRight, ExternalLink, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  commitParsedWorkbook,
  computeReimportDiff,
} from '@/db/repositories/planRepository';
import { getTodayKolkataIsoDate } from '@/domain/date';
import { RoleMarketSuiteCard } from '@/features/learning/RoleMarketSuiteCard';
import {
  FREE_INTEGRATIONS,
  generateRoleRoadmapWorkbook,
  ROLE_PRESETS,
  type RoadmapLanguage,
  type RoadmapRoleId,
} from '@/services/roadmapGenerator/roadmapGenerator';
import { useUiStore } from '@/stores/uiStore';

interface QuickRoadmapBuilderProps {
  compact?: boolean;
  onCreated?: (planId: string) => void;
}

export function QuickRoadmapBuilder({ compact = false, onCreated }: QuickRoadmapBuilderProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const navigate = useNavigate();

  const [roleId, setRoleId] = useState<RoadmapRoleId>('java_sde1');
  const [language, setLanguage] = useState<RoadmapLanguage>('Java');
  const [durationDays, setDurationDays] = useState<60 | 90 | 134 | 180>(180);
  const [dailyHours, setDailyHours] = useState<2 | 4 | 6>(4);
  const [startDate, setStartDate] = useState(getTodayKolkataIsoDate());
  const [building, setBuilding] = useState(false);

  const selectedPreset = ROLE_PRESETS.find((r) => r.id === roleId) ?? ROLE_PRESETS[0]!;

  const handleSelectRole = (nextRole: RoadmapRoleId) => {
    setRoleId(nextRole);
    const preset = ROLE_PRESETS.find((r) => r.id === nextRole);
    if (preset) setLanguage(preset.defaultLanguage);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBuilding(true);
    try {
      const workbook = generateRoleRoadmapWorkbook({
        roleId,
        language,
        startDate,
        durationDays,
        dailyHours,
        targetCtcLpa: 12,
      });
      const diff = await computeReimportDiff(workbook);
      const mode =
        diff.mode === 'fresh'
          ? 'fresh'
          : diff.mode === 'same_plan'
            ? 'same_plan_upsert'
            : 'different_plan_separate';
      await commitParsedWorkbook(workbook, { mode });
      pushToast({
        title: `${selectedPreset.title} (${language}) ready`,
        description: `${durationDays}-day roadmap loaded cleanly. Start your Day 1 block now.`,
        tone: 'success',
      });
      onCreated?.(workbook.meta.plan_id);
      if (compact) {
        navigate('/today');
      }
    } finally {
      setBuilding(false);
    }
  };

  const matchingPortals = FREE_INTEGRATIONS.filter(
    (item) => item.field === selectedPreset.field || item.field === 'All Fields',
  ).slice(0, 6);

  return (
    <section
      aria-labelledby="quick-roadmap-heading"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="quick-roadmap-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <Sparkles aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
            Quick-Start Role Roadmap Generator
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Generate a complete start-to-end daily roadmap with timeline, rest days, and free
            practice sites in 1 click — zero spreadsheet required.
          </p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="mt-4 space-y-4">
        {/* Role cards */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_PRESETS.map((preset) => {
            const active = preset.id === roleId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectRole(preset.id)}
                aria-pressed={active}
                className={`rounded-lg border p-3 text-left transition ${
                  active
                    ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)]/50'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {preset.title}
                  </span>
                  <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent-jade)]">
                    {preset.field}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-muted)]">
                  {preset.tagline}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="gen-lang" className="block text-[11px] font-medium text-[var(--text-muted)]">
              Primary Language
            </label>
            <select
              id="gen-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as RoadmapLanguage)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              {(['Java', 'Python', 'TypeScript', 'Kotlin', 'Swift'] as const).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gen-duration" className="block text-[11px] font-medium text-[var(--text-muted)]">
              Timeline
            </label>
            <select
              id="gen-duration"
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value) as 60 | 90 | 134 | 180)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value={180}>180 Days (6-Month Full Suite)</option>
              <option value={134}>134 Days (Full Semester)</option>
              <option value={90}>90 Days (Standard)</option>
              <option value={60}>60 Days (Sprint)</option>
            </select>
          </div>

          <div>
            <label htmlFor="gen-hours" className="block text-[11px] font-medium text-[var(--text-muted)]">
              Daily Hours
            </label>
            <select
              id="gen-hours"
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value) as 2 | 4 | 6)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value={2}>2 hrs/day (College pace)</option>
              <option value={4}>4 hrs/day (Focused)</option>
              <option value={6}>6 hrs/day (Intensive)</option>
            </select>
          </div>

          <div>
            <label htmlFor="gen-start" className="block text-[11px] font-medium text-[var(--text-muted)]">
              Start Date
            </label>
            <input
              id="gen-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value || getTodayKolkataIsoDate())}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        {/* Matching free practice platforms */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Free Sites Integrated for {selectedPreset.field} ({selectedPreset.title})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {matchingPortals.map((site) => (
              <a
                key={site.id}
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                title={site.whyFree}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--accent-jade)] no-underline hover:border-[var(--accent-jade)]"
              >
                {site.name}
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Includes Sunday rest/review days · Saved locally in your browser
          </span>
          <button
            type="submit"
            disabled={building}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
          >
            <span>{building ? 'Generating...' : `Start ${selectedPreset.title} Roadmap`}</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="mt-4">
        <RoleMarketSuiteCard roleId={roleId} compact />
      </div>
    </section>
  );
}
