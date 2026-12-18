import { FocusWalkthrough } from '@/features/journey/FocusWalkthrough';
import { ArrowRight, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useActivePlan } from '@/hooks/useActivePlan';
import { isPlacementPlan, startPlacementPlan } from '@/services/placementPlan';

export function PlacementCard() {
  const { allPlans } = useActivePlan();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start() {
    setBusy(true);
    try {
      await startPlacementPlan();
      navigate('/journey');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open this plan.');
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-[var(--accent-jade)]/40 bg-[var(--bg-surface)] p-5 sm:p-7">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-jade)]">
        18 Dec 2026 – 30 Apr 2027 · 134 days
      </p>
      <h2 className="mt-2 text-xl font-bold">20-week placement plan</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">Java SDE I, backend and full-stack roles · ₹12 LPA target</p>
      <ol className="my-5 grid gap-2 text-sm sm:grid-cols-5">
        {['Foundation', 'Core engineering', 'Production engineering', 'Interview preparation', 'Placement execution'].map((phase, i) => (
          <li key={phase} className="flex gap-2 rounded-lg bg-[var(--bg-canvas)] p-3 sm:flex-col">
            <span className="font-mono text-xs text-[var(--accent-jade)]">0{i + 1}</span>{phase}
          </li>
        ))}
      </ol>
      <p className="max-w-3xl text-sm leading-6 text-[var(--text-muted)]">
        Solve 300 coding problems and 100 SQL exercises. Study 120 CS lessons and 20 system designs,
        complete 16 project milestones and 16 mocks, and track 300 applications. Sundays are for review and rest.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="button" disabled={busy} onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-jade-fg)] disabled:opacity-60">
          {busy ? 'Opening…' : allPlans.some(isPlacementPlan) ? 'Resume placement plan' : 'Start placement plan'} <ArrowRight size={16} />
        </button>
        <FocusWalkthrough />
        <Link to="/learners" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] no-underline"><Users size={16} /> Invite or add learners</Link>
      </div>
      {error && <p className="mt-3 text-sm text-[var(--accent-danger)]" role="alert">{error}</p>}
    </section>
  );
}
