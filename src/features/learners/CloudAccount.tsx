import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AscendDatabase, db } from '@/db/dexie/database';
import { account, learnerDatabaseName, learnerName, activeLearnerId } from '@/db/learners';
import { useActivePlan } from '@/hooks/useActivePlan';
import { restoreDatabaseBackup, triggerJsonDownload } from '@/services/backup/backupService';
import { auth } from '@/services/cloud/client';
import { snapshot } from '@/services/cloud/sync';
import { changeSession, syncNow, useSyncStatus } from '@/services/cloud/session';

const button = 'rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)] disabled:opacity-60';
const minor = 'rounded-lg border border-[var(--border-strong)] px-3 py-2 text-sm disabled:opacity-60';
const input = 'mt-1 block w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm';

export function CloudAccount() {
  const status = useSyncStatus();
  const { allPlans, loading } = useActivePlan();
  const [mode, setMode] = useState<'login' | 'signup' | 'verify'>('login');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const disabled = busy || status.busy;
  const conflict = status.conflict;

  async function run(fn: () => Promise<void>) {
    setMessage('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function authenticate(form: FormData) {
    const password = String(form.get('password') ?? '');
    const result = mode === 'verify'
      ? await auth.emailOtp.verifyEmail({ email, otp: String(form.get('otp')).trim() })
      : mode === 'signup'
        ? await auth.signUp.email({ email, password, name: String(form.get('name')).trim() })
        : await auth.signIn.email({ email, password });
    if (result.error) {
      if (result.error.code === 'EMAIL_NOT_VERIFIED') {
        setMode('verify');
        return;
      }
      throw new Error(result.error.message ?? 'Could not sign in.');
    }
    const session = await auth.getSession();
    if (!session.data?.user) {
      if (mode === 'signup') setMode('verify');
      else {
        setMode('login');
        setMessage(mode === 'verify' ? 'Email verified. Sign in to continue.' : 'Session unavailable. Check browser cookie settings.');
      }
      return;
    }
    changeSession(true);
  }

  async function copyProfile() {
    const source = new AscendDatabase(learnerDatabaseName(activeLearnerId));
    try {
      const payload = await snapshot(source);
      if (!payload.plans.length) throw new Error('No local plan to copy. Start a plan from Today.');
      await db.transaction('rw', db.tables, async () => {
        if (await db.plans.count() || await db.notes.count() || await db.taskProgress.count()) {
          throw new Error('This account already contains data. No records were replaced.');
        }
        await restoreDatabaseBackup(payload, db);
      });
      await syncNow();
    } finally {
      source.close();
    }
  }


  return (
    <section className="space-y-4 rounded-xl border border-[var(--accent-jade)]/50 bg-[var(--bg-surface)] p-5">
      <h2 className="text-lg font-semibold">{account ? 'Cloud workspace' : 'Study on any device'}</h2>
      {status.problem && <p role="alert" className="text-sm text-[var(--accent-amber-text)]">{status.message}</p>}
      {message && <p role="alert" className="text-sm text-[var(--accent-amber-text)]">{message}</p>}
      {account ? (
        <>
          <p className="break-words text-sm">{account.email} · {status.problem ? 'Sync paused' : status.message}</p>
          <p className="text-sm text-[var(--text-muted)]">Plans, saved notes, progress and activity sync automatically. Unsaved drafts stay on this device. Sign out before switching accounts.</p>
          {conflict && (
            <div className="space-y-3 rounded-lg bg-[var(--bg-canvas)] p-4">
              <p className="text-sm">Choose which workspace to keep. A JSON backup of the other copy will download before the change.</p>
              <div className="flex flex-wrap gap-3">
                {(['local', 'remote'] as const).map(choice =>
                  <button key={choice} className={minor} disabled={disabled} onClick={() => {
                    const other = choice === 'local' ? conflict.remote : conflict.local;
                    triggerJsonDownload('ascend-conflict-' + Date.now() + '.json', other);
                    void syncNow(choice);
                  }}>
                    Keep {choice === 'local' ? 'this device' : 'cloud copy'} ({conflict[choice].notes.length} notes, {conflict[choice].taskProgress.length} task records)
                  </button>,
                )}
              </div>
            </div>
          )}
          {!loading && !allPlans.length && !status.problem && (
            <div className="space-y-3 rounded-lg bg-[var(--bg-canvas)] p-4">
              <p className="text-sm">Your account is empty. Copy the plans, notes, progress and career records from <strong>{learnerName()}</strong> only if this is your local profile. The original stays on this device.</p>
              <button className={button} disabled={disabled} onClick={() => void run(copyProfile)}>Copy local workspace to account</button>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Link className={button + ' no-underline'} to="/today">{allPlans.length ? 'Open study plan' : 'Start a new plan'}</Link>
            <button className={minor} disabled={disabled || !!conflict} onClick={() => void syncNow()}>Sync now</button>
            <button className={minor} disabled={busy} onClick={() => void run(async () => {
              await syncNow();
              const result = await auth.signOut();
              if (result.error) throw new Error('Could not sign out. Reconnect and retry.');
              changeSession(false);
            })}>Sign out</button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-[var(--text-muted)]">Sign in to sync saved work. Your local profile stays separate until you choose to copy it.</p>
          <form onSubmit={e => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            void run(() => authenticate(form));
          }} className="grid items-end gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {mode === 'signup' && <label>Display name<input name="name" className={input} autoComplete="name" required maxLength={60} /></label>}
            <label>Email<input type="email" className={input} autoComplete="email" value={email} readOnly={mode === 'verify'} onChange={e => setEmail(e.target.value.trim())} required /></label>
            {mode === 'verify'
              ? <label>Code sent to your email<input name="otp" className={input} autoComplete="one-time-code" inputMode="numeric" required /></label>
              : <label>Password<input name="password" className={input} type="password" minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>}
            <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-3">
              <button disabled={busy} className={button}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'verify' ? 'Verify email' : 'Sign in'}</button>
              <button type="button" disabled={busy} className={minor} onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setMessage('');
              }}>{mode === 'login' ? 'Create account' : 'Back to sign in'}</button>
              {mode === 'verify' && <button type="button" className={minor} disabled={busy} onClick={() => void run(async () => {
                const result = await auth.emailOtp.sendVerificationOtp({ email, type: 'email-verification' });
                if (result.error) throw new Error(result.error.message);
                setMessage('A new code was requested.');
              })}>Resend code</button>}
            </div>
          </form>
        </>
      )}
    </section>
  );
}
