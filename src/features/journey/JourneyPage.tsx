import { FocusWalkthrough } from '@/features/journey/FocusWalkthrough';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Circle, Network } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { routeForTask } from '@/app/taskRoute';
import { weeklyGuide } from '@/content/roadmaps/weeklyGuide';
import { buildJourney } from '@/domain/calculations/journey';
import { formatCivilDateDisplay, getTodayKolkataIsoDate } from '@/domain/date';
import type { TaskType } from '@/domain/types/plan';
import { PlacementCard } from '@/features/journey/PlacementCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { isPlacementPlan } from '@/services/placementPlan';

const tracks: [TaskType, string][] = [
  ['dsa_problem', 'DSA'], ['sql_exercise', 'SQL'], ['cs_lesson', 'CS'],
  ['system_design', 'Design'], ['project_milestone', 'Projects'], ['mock_interview', 'Mocks'],
];
const shortDate = (date: string) => formatCivilDateDisplay(date).slice(0, 6);
const panel = 'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]';
const muted = 'text-xs text-[var(--text-muted)]';
const link = 'inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-jade)] no-underline hover:underline';

function Progress({ completed, total }: { completed: number; total: number }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--border-subtle)]">
      <span className="block h-full bg-[var(--accent-jade)]" style={{ width: total ? `${completed / total * 100}%` : 0 }} />
    </span>
  );
}

export default function JourneyPage() {
  const { activePlan, loading, tasks, days } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const [params, setParams] = useSearchParams();
  const { weeks, phases, overall, scheduled, done, outside } = useMemo(
    () => buildJourney(days, tasks, workspace), [days, tasks, workspace],
  );
  const details = useRef<HTMLElement>(null);
  const today = getTodayKolkataIsoDate();
  const current = weeks.find(w => w.start <= today && today <= w.end);
  const week = weeks.find(w => w.number === Number(params.get('week'))) ?? current
    ?? weeks.find(w => w.completed < w.total) ?? weeks.at(-1);
  if (loading || workspace.loading) return <p role="status">Loading weekly plan…</p>;
  if (!activePlan) return <PlacementCard />;
  if (!week || !overall) return <p>No scheduled days for this plan.</p>;

  const select = (number: number) => {
    setParams({ week: String(number) });
    const top = details.current?.getBoundingClientRect().top ?? 0;
    if (top < 60 || top > window.innerHeight / 2) details.current?.scrollIntoView({ block: 'start' });
  };
  const index = weeks.indexOf(week);
  const guide = isPlacementPlan(activePlan) ? weeklyGuide[week.number - 1] : undefined;
  const focus = week.days.find(day => day.day_type === 'study') ?? week.days[0]!;
  const next = week.days.find(day => scheduled.get(day.date)?.some(t => !done.has(t.task_id)));
  const review = `/today?date=${week.end}&tab=review`;
  const percent = overall.total ? Math.round(overall.completed / overall.total * 1000) / 10 : 0;
  const weekPhases = [...new Set(week.days.map(d => d.phase))];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Weekly plan</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{activePlan.plan_title} · {formatCivilDateDisplay(overall.start)} – {formatCivilDateDisplay(overall.end)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <FocusWalkthrough />
          <Link to="/roadmap" className={link}><Network size={16} /> Skill tree</Link>
        </div>
      </div>
      {!isPlacementPlan(activePlan) && (
        <details>
          <summary className="mb-3 cursor-pointer text-sm font-semibold">Open the 20-week placement plan</summary>
          <PlacementCard />
        </details>
      )}
      <section className={`${panel} space-y-4 p-4 sm:p-5`} aria-label="Roadmap tracker">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold"><span className="text-2xl text-[var(--accent-jade)]">{percent}%</span> · {overall.completed} / {overall.total} tasks</h2>
          <span className={muted}>{overall.logged.toFixed(1)} / {overall.hours} hours · {overall.submitted} / {overall.target} applications</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {phases.map((phase, i) => {
            const active = weekPhases.includes(phase.name);
            return (
              <button key={phase.name} aria-pressed={active} onClick={() => select(phase.days[0]!.week_no)}
                className={`flex items-center gap-2 rounded-lg border p-2 text-left sm:flex-col sm:items-start sm:p-3 hover:bg-[var(--bg-hover)] ${active ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'}`}>
                <span className="font-mono text-[11px] uppercase text-[var(--accent-jade)]"><span className="hidden sm:inline">Phase </span>{i + 1}</span>
                <span className="flex-1 text-sm font-semibold">{phase.name.replace(/^Phase \d+ · /, '')}</span>
                <span className={`${muted} hidden sm:inline`}>{shortDate(phase.start)} – {shortDate(phase.end)}</span>
                <span className="w-16 space-y-1 sm:w-full">
                  <Progress {...phase} />
                  <span className={muted}>{phase.completed} / {phase.total}<span className="hidden sm:inline"> tasks</span></span>
                </span>
              </button>
            );
          })}
        </div>
        {outside.length > 0 && <p className={muted}>{outside.length} tasks fall outside this calendar and are excluded from the counts. <Link to="/roadmap">View roadmap</Link></p>}
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Study weeks" className={`${panel} hidden p-2 lg:block`}>
          {weeks.map(w => (
            <button key={w.number} aria-current={week === w ? 'step' : undefined} onClick={() => select(w.number)}
              className={`block w-full space-y-1.5 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--bg-hover)] ${week === w ? 'bg-[var(--accent-jade-soft)]' : ''}`}>
              <span className="flex items-center justify-between gap-1">
                <span className="text-sm font-semibold">Week {w.number} {w === current && <span className="text-xs text-[var(--accent-jade)]">· Now</span>}</span>
                <span className={muted}>{w.completed}/{w.total}</span>
              </span>
              <span className={muted}>{shortDate(w.start)} – {shortDate(w.end)}</span>
              <Progress {...w} />
            </button>
          ))}
        </nav>
        <section ref={details} className="min-w-0 scroll-mt-20 space-y-4" aria-label={`Week ${week.number} details`}>
          <div className={`${panel} space-y-4 p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1">
                <button aria-label="Previous week" disabled={!index} onClick={() => select(weeks[index - 1]!.number)} className="p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
                <select aria-label="Study week" value={week.number} onChange={e => select(Number(e.target.value))} className="min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-1.5 text-sm font-semibold">
                  {weeks.map(w => <option key={w.number} value={w.number}>Week {w.number} · {shortDate(w.start)} – {shortDate(w.end)}</option>)}
                </select>
                <button aria-label="Next week" disabled={index === weeks.length - 1} onClick={() => select(weeks[index + 1]!.number)} className="p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
              </div>
              {current && current !== week && <button className={link} onClick={() => select(current.number)}>This week</button>}
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--accent-jade)]">{weekPhases.join(' → ')}</p>
              <h2 className="mt-1 text-xl font-bold">{guide?.title ?? focus.dsa_assignment}</h2>
            </div>
            <div className="space-y-2 text-sm leading-6 text-[var(--text-muted)]">
              <p>{guide?.practice ?? focus.cs_sql_block}</p>
              <p><strong className="text-[var(--text-primary)]">Checkpoint · </strong>{guide?.checkpoint ?? focus.project_block}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {tracks.map(([type, label]) => {
                const items = week.items.filter(t => t.task_type === type);
                return (
                  <div key={type} className="rounded-lg bg-[var(--bg-canvas)] p-2.5">
                    <p className={muted}>{label}</p>
                    <p className="mt-1 font-mono text-sm font-semibold">{items.length ? `${items.filter(t => done.has(t.task_id)).length}/${items.length}` : '—'}</p>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={muted}>{week.completed} / {week.total} tasks · {week.logged.toFixed(1)} / {week.hours} hours</span>
              {week.submitted || week.target ? (
                <Link to="/career" className={link}>{week.submitted} / {week.target} applications <ArrowRight size={14} /></Link>
              ) : <span className={muted}>No applications due</span>}
            </div>
            <Progress {...week} />
            <div className="flex flex-wrap items-center gap-4">
              {next && <Link to={`/today?date=${next.date}`} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)] no-underline">Continue · {shortDate(next.date)} <ArrowRight size={16} /></Link>}
              <Link to={review} className={link}>Review week {week.number}</Link>
            </div>
          </div>
          <h3 className="font-semibold">Daily assignments</h3>
          {week.days.map(day => {
            const items = scheduled.get(day.date) ?? [];
            const light = day.day_type === 'light_review';
            return (
              <details className={`${panel} px-4`} key={day.date} open={day === next}>
                <summary className="cursor-pointer py-3 text-sm font-semibold">
                  {day.weekday}, {shortDate(day.date)} · {day.planned_hours}h
                  <span className={`ml-2 ${muted}`}>{light ? 'Light review' : `${items.filter(t => done.has(t.task_id)).length}/${items.length} tasks`}</span>
                  <span className="mt-1 block text-xs font-normal leading-5 text-[var(--text-muted)]">{day.phase} · {day.dsa_assignment}</span>
                </summary>
                <div className="space-y-3 border-t border-[var(--border-subtle)] py-4">
                  <div className="text-xs leading-5 text-[var(--text-muted)]">
                    <p>{day.dsa_block} · {day.cs_sql_block}</p>
                    <p>{day.project_block}</p>
                    <p>{day.college_gym_rest} · {day.evening_action}</p>
                  </div>
                  {items.map(t => (
                    <Link key={t.task_id} to={routeForTask(t)} className="flex items-start gap-2 text-sm text-[var(--text-primary)] no-underline hover:underline">
                      {done.has(t.task_id) ? <CheckCircle2 aria-label="Completed" size={16} className="mt-0.5 shrink-0 text-[var(--accent-jade)]" /> : <Circle aria-label="Pending" size={16} className="mt-0.5 shrink-0 text-[var(--text-muted)]" />}
                      <span><span className="font-mono text-xs text-[var(--accent-jade)]">{t.task_id}</span> {t.title}
                        {t.task_type === 'project_milestone' && <span className={muted}> · due {shortDate(t.due_date)}</span>}
                      </span>
                    </Link>
                  ))}
                  <Link to={`/today?date=${day.date}`} className={link}>Open daily plan <ArrowRight size={14} /></Link>
                </div>
              </details>
            );
          })}
          <p className={muted}>Projects count in the week they start. Open a day to study or log progress. Application counts exclude drafts and duplicates.</p>
        </section>
      </div>
    </div>
  );
}
