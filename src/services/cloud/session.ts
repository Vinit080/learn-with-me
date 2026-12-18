import Dexie from 'dexie';
import { create } from 'zustand';
import { db, openAccount } from '@/db/dexie/database';
import { account, bindAccountStorage } from '@/db/learners';
import { accountRemote, auth } from './client';
import { Conflict, synchronize, type SyncChoice } from './sync';

const key = 'ascend:session';
interface Status {
  message: string;
  busy: boolean;
  problem: boolean;
  conflict: Conflict | null;
}
export const useSyncStatus = create<Status>(() => ({
  message: '', busy: false, problem: false, conflict: null,
}));

export function changeSession(signedIn: boolean) {
  if (signedIn) localStorage.setItem(key, crypto.randomUUID());
  else localStorage.removeItem(key);
  window.location.hash = '/learners';
  window.location.reload();
}

let running: Promise<void> | undefined;
let pending = false;

export async function syncNow(choice?: SyncChoice): Promise<void> {
  if (!account) return;
  if (running) {
    pending = true;
    return running;
  }
  const { conflict } = useSyncStatus.getState();
  if (conflict && !choice) return;
  const remote = accountRemote(account.id);
  useSyncStatus.setState({ busy: true, message: 'Syncing…' });
  const perform = () => synchronize(db, remote, conflict && choice ? { conflict, choice } : undefined);
  running = (navigator.locks ? navigator.locks.request(db.name, perform) : perform())
    .then(() => {
      useSyncStatus.setState({ message: 'Synced', problem: false, conflict: null });
    })
    .catch((error: unknown) => {
      useSyncStatus.setState({
        problem: true,
        message: error instanceof Error ? error.message : 'Sync paused',
        conflict: error instanceof Conflict ? error : conflict,
      });
    });
  await running;
  running = undefined;
  useSyncStatus.setState({ busy: false });
  if (pending) {
    pending = false;
    await syncNow();
  }
}

export async function initializeSession() {
  window.addEventListener('storage', event => {
    if (event.key === key) window.location.reload();
  });
  try {
    if (!localStorage.getItem(key)) return;
    const { data } = await auth.getSession();
    if (!data?.user) throw new Error('Sign in again');
    const user = { id: data.user.id, email: data.user.email };
    bindAccountStorage(user);
    openAccount(user.id);
    await syncNow();
    let timeout: number;
    Dexie.on('storagemutated', parts => {
      if (!Object.keys(parts).some(k => k.startsWith('idb://' + db.name + '/') && !k.includes('/cloudState/'))) return;
      window.clearTimeout(timeout);
      if (!useSyncStatus.getState().problem) useSyncStatus.setState({ message: 'Saving…' });
      timeout = window.setTimeout(() => void syncNow(), 750);
    });
    const refresh = () => { if (!document.hidden && navigator.onLine) void syncNow(); };
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.setInterval(refresh, 60000);
  } catch {
    useSyncStatus.setState({ problem: true, message: 'Unable to reconnect. Sign in again to open your cloud workspace.' });
    window.location.hash = '/learners';
  }
}
