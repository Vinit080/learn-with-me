import { CloudAccount } from './CloudAccount';
import { Copy, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { AscendDatabase } from '@/db/dexie/database';
import {
  account, activeLearnerId, learnerDatabaseName, learnerName, listLearners, saveLearner, switchLearner,
} from '@/db/learners';
import { startPlacementPlan } from '@/services/placementPlan';

const panel = 'space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5';
const input = 'min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm';
const button = 'inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)] disabled:opacity-60';

export default function LearnersPage() {
  const [name, setName] = useState('');
  const [currentName, setCurrentName] = useState(learnerName());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const joinUrl = new URL(window.location.pathname, window.location.origin);
  joinUrl.hash = '/learners';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(joinUrl.hostname);

  async function enroll() {
    setBusy(true);
    setError('');
    try {
      const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
      const database = new AscendDatabase(learnerDatabaseName(id));
      try {
        await startPlacementPlan(database);
        saveLearner(id, name);
      } catch (err) {
        // Roll back this new, unregistered database if enrollment fails.
        await database.delete();
        throw err;
      } finally {
        database.close();
      }
      switchLearner(id, '/journey');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not enroll this learner.');
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(joinUrl.href);
      setCopyMessage('Link copied.');
    } catch {
      setCopyMessage('Select the link above and copy it manually.');
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Learners</h1>
      <CloudAccount />
      {!account && <>
      <p className="max-w-3xl text-sm leading-6 text-[var(--text-muted)]">
        Each learner has a separate plan, notes and progress in this browser. Anyone using this browser can switch profiles.
        Use your own device or browser profile for privacy. Export a backup in Settings before changing devices.
      </p>
      {error && <p role="alert" className="text-sm text-[var(--accent-danger)]">{error}</p>}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={panel}>
          <h2 className="text-lg font-semibold">Join the 20-week placement plan</h2>
          <p className="text-sm text-[var(--text-muted)]">18 Dec 2026 – 30 Apr 2027 · Java SDE I, backend and full-stack</p>
          <form onSubmit={(e) => { e.preventDefault(); void enroll(); }} className="space-y-2">
            <label htmlFor="new-learner" className="text-sm font-medium">New learner name</label>
            <div className="flex flex-wrap gap-2">
              <input id="new-learner" className={input} required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
              <button className={button} disabled={busy || !name.trim()}><UserPlus size={16} /> {busy ? 'Enrolling…' : 'Enroll learner'}</button>
            </div>
          </form>
          <p className="text-xs text-[var(--text-muted)]">Enrollment opens the new profile with an empty tracker. Switch back anytime.</p>
        </section>
        <section className={panel}>
          <h2 className="text-lg font-semibold">Invite a study partner</h2>
          <p className="text-sm text-[var(--text-muted)]">Share this link to let someone enroll on their own device. The link contains no profile or progress data.</p>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Join link" readOnly className={input} value={joinUrl.href} onFocus={(e) => e.target.select()} />
            <button className={button} onClick={copyLink}><Copy size={16} /> Copy link</button>
          </div>
          {local && <p className="text-xs text-[var(--accent-amber-text)]">This address only works on this computer. Open the hosted app to copy a link for other devices.</p>}
          <p role="status" className="text-xs">{copyMessage}</p>
        </section>
      </div>
      <section className={panel}>
        <h2 className="text-lg font-semibold">Profiles on this device</h2>
        <ul className="divide-y divide-[var(--border-subtle)]">
          {listLearners().map(({ id, name }) => (
            <li key={id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="break-all">{name}</span>
              {id === activeLearnerId ? <span className="text-[var(--accent-jade)]">Current</span> :
                <button disabled={busy} className="rounded-lg border border-[var(--border-strong)] px-3 py-2" onClick={() => switchLearner(id, '/today')}>Switch</button>}
            </li>
          ))}
        </ul>
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => {
          e.preventDefault();
          try {
            saveLearner(activeLearnerId, currentName);
            window.location.reload();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save the name.');
          }
        }}>
          <label className="text-sm" htmlFor="profile-name">Your display name</label>
          <input id="profile-name" className={input} required maxLength={40} value={currentName} onChange={(e) => setCurrentName(e.target.value)} />
          <button className={button} disabled={busy || !currentName.trim()}>Rename</button>
        </form>
      </section>
      </>}
    </div>
  );
}
