const ACTIVE_KEY = 'ascend:active-learner';
const NAME_PREFIX = 'ascend:learner:';
const DEFAULT_ID = 'default';

function readActiveId() {
  try {
    const id = sessionStorage.getItem(ACTIVE_KEY) ?? localStorage.getItem(ACTIVE_KEY);
    const selected = id && localStorage.getItem(NAME_PREFIX + id) ? id : DEFAULT_ID;
    sessionStorage.setItem(ACTIVE_KEY, selected);
    return selected;
  } catch {
    // Keep the original IndexedDB available if preferences are disabled.
  }
  return DEFAULT_ID;
}

// Pin each running tab to one database. Switching reloads all repositories and drafts.
export const activeLearnerId = readActiveId();

export function learnerDatabaseName(id: string) {
  return id === DEFAULT_ID ? 'ascend_db' : `ascend_db_${id}`;
}

export let account: { id: string; email: string } | null = null;
export function bindAccountStorage(user: { id: string; email: string }) {
  account = user;
}

export function learnerStorageKey(key: string, id = account ? 'account-' + account.id : activeLearnerId) {
  return id === DEFAULT_ID ? key : `${key}:${id}`;
}

export function learnerName(id = activeLearnerId) {
  try {
    return localStorage.getItem(NAME_PREFIX + id) ?? 'My workspace';
  } catch {
    return 'My workspace';
  }
}

export function listLearners() {
  const ids = new Set([DEFAULT_ID]);
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(NAME_PREFIX)) ids.add(key.slice(NAME_PREFIX.length));
  }
  return Array.from(ids, (id) => ({ id, name: learnerName(id) }));
}

export function saveLearner(id: string, input: string) {
  const name = input.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) throw new Error('Enter a name of up to 40 characters.');
  if (listLearners().some((l) => l.id !== id && l.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('That name is already on this device. Choose another or switch profiles.');
  }
  localStorage.setItem(NAME_PREFIX + id, name);
}

export function switchLearner(id: string, path: '/today' | '/journey') {
  if (!listLearners().some((l) => l.id === id)) throw new Error('Learner unavailable.');
  localStorage.setItem(ACTIVE_KEY, id);
  sessionStorage.setItem(ACTIVE_KEY, id);
  window.location.hash = path;
  window.location.reload();
}
