// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AscendDatabase } from '@/db/dexie/database';
import { snapshot, synchronize, Conflict, type Remote } from '@/services/cloud/sync';
import type { AscendBackupPayload, NoteRecord } from '@/domain/types/app';
import { createApi } from '../../server/api';

const databases: AscendDatabase[] = [];
function device() {
  const db = new AscendDatabase('ascend_cloud_' + crypto.randomUUID());
  databases.push(db);
  return db;
}
afterEach(async () => {
  await Promise.all(databases.splice(0).map(db => db.delete()));
});

function server(): Remote {
  let revision = 0;
  let data: AscendBackupPayload | null = null;
  return {
    read: async since => ({ revision, snapshot: since === revision ? null : structuredClone(data) }),
    write: async (expected, next) => {
      if (expected !== revision) throw new Error('Conflict');
      data = structuredClone(next);
      return ++revision;
    },
  };
}
const note: NoteRecord = {
  id: 1, plan_id: 'test', scope_type: 'day', scope_id: 'week-1', title: 'Review',
  markdown: 'Original', bookmarked: true, updated_at: new Date().toISOString(),
};

describe('Cloud workspace', () => {
  it('round-trips notes, skips unchanged uploads and retains unsynced edits on failure', async () => {
    const a = device();
    const b = device();
    const remote = server();
    await a.notes.put(note);
    await synchronize(a, remote);
    await synchronize(b, remote);
    expect(await b.notes.get(1)).toEqual(note);
    await synchronize(b, remote);
    expect((await remote.read(-1)).revision).toBe(1);
    await b.notes.update(1, { markdown: 'Offline' });
    await expect(synchronize(b, { ...remote, write: async () => { throw new Error('Offline'); } })).rejects.toThrow('Offline');
    expect((await b.notes.get(1))?.markdown).toBe('Offline');
    await synchronize(b, remote);
    await synchronize(a, remote);
    expect((await a.notes.get(1))?.markdown).toBe('Offline');
  });

  it('requires a decision for conflicting saves and refuses a stale decision', async () => {
    const a = device();
    const b = device();
    const remote = server();
    await a.notes.put(note);
    await synchronize(a, remote);
    await synchronize(b, remote);
    await a.notes.update(1, { markdown: 'One' });
    await b.notes.update(1, { markdown: 'Two' });
    await synchronize(a, remote);
    const conflict = await synchronize(b, remote).catch(e => e);
    expect(conflict).toBeInstanceOf(Conflict);
    expect((await b.notes.get(1))?.markdown).toBe('Two');
    await a.notes.update(1, { markdown: 'Three' });
    await synchronize(a, remote);
    await expect(synchronize(b, remote, { conflict, choice: 'local' })).rejects.toBeInstanceOf(Conflict);
    const latest = await synchronize(b, remote).catch(e => e);
    await synchronize(b, remote, { conflict: latest, choice: 'remote' });
    expect((await b.notes.get(1))?.markdown).toBe('Three');
  });

  it('rejects unverified, mismatched and owner-forged requests before any SQL and returns 409 for stale writes', async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const api = createApi(async token => token === 'signed' ? 'alice' : undefined, query);
    const headers = { Authorization: 'Bearer signed', 'X-Ascend-Account': 'alice' };
    expect((await api.request('/workspace')).status).toBe(401);
    expect((await api.request('/workspace', { headers: { ...headers, Authorization: 'Bearer invalid' } })).status).toBe(401);
    expect((await api.request('/workspace', { headers: { ...headers, 'X-Ascend-Account': 'bob' } })).status).toBe(401);
    const data = { revision: 1, snapshot: await snapshot(device()) };
    const put = (value: unknown) => api.request('/workspace', { method: 'PUT', headers, body: JSON.stringify(value) });
    expect((await put({ ...data, owner_id: 'bob' })).status).toBe(400);
    expect(query).not.toHaveBeenCalled();
    expect((await put(data)).status).toBe(409);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('WHERE owner_id = $1 AND revision = $3'), ['alice', expect.any(String), 1]);
  });
});
