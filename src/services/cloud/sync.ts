import type { AscendDatabase } from '@/db/dexie/database';
import type { AscendBackupPayload } from '@/domain/types/app';
import { exportDatabaseBackup, restoreDatabaseBackup, validateBackupJson } from '@/services/backup/backupService';

export type SyncChoice = 'local' | 'remote';
export interface Remote {
  read: (revision: number) => Promise<{ revision: number; snapshot: unknown }>;
  write: (revision: number, snapshot: AscendBackupPayload) => Promise<number>;
}

export class Conflict extends Error {
  constructor(readonly local: AscendBackupPayload, readonly remote: AscendBackupPayload, readonly revision: number) {
    super('Both devices have changes.');
  }
}

export function snapshot(database: AscendDatabase) {
  return database.transaction('r', database.tables, () => exportDatabaseBackup(database));
}

function content(data: AscendBackupPayload) {
  return JSON.stringify({ ...data, exported_at: '' });
}

async function digest(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function synchronize(database: AscendDatabase, remote: Remote, resolution?: {
  conflict: Conflict; choice: SyncChoice;
}) {
  const state = await database.cloudState.get('base');
  const revision = state?.revision ?? 0;
  const server = await remote.read(revision);
  if (server.revision < revision) throw new Error('Cloud history changed. Your local copy is safe.');
  const local = await snapshot(database);
  const localText = content(local);
  const localDigest = await digest(localText);
  const changed = state ? state.digest !== localDigest : local.plans.length > 0 ||
    local.notes.length > 0 || local.taskProgress.length > 0;
  let nextDigest = localDigest;
  let nextRevision = server.revision;
  let restore: AscendBackupPayload | undefined;
  let upload = changed;

  if (server.revision > revision) {
    const parsed = validateBackupJson(JSON.stringify(server.snapshot));
    if (!parsed.payload) throw new Error('Invalid cloud backup. Your local copy was kept.');
    const incoming = parsed.payload;
    const remoteText = content(incoming);
    upload = false;
    if (remoteText !== localText) {
      if (changed && (!resolution || resolution.conflict.revision !== server.revision ||
        content(resolution.conflict.local) !== localText)) {
        throw new Conflict(local, incoming, server.revision);
      }
      if (changed && resolution?.choice === 'local') upload = true;
      else {
        restore = incoming;
        nextDigest = await digest(remoteText);
      }
    }
  }
  if (upload) nextRevision = await remote.write(server.revision, local);
  if (!restore && state?.revision === nextRevision && state.digest === nextDigest) return;

  // Network calls happen outside IndexedDB. Recheck after waiting for the write lock.
  await database.transaction('rw', database.tables, async () => {
    const current = await database.cloudState.get('base');
    if (current?.revision !== state?.revision || current?.digest !== state?.digest) {
      throw new Error('Another tab synced. Retrying…');
    }
    if (restore) {
      if (content(await exportDatabaseBackup(database)) !== localText) throw new Error('New changes. Retrying…');
      await restoreDatabaseBackup(restore, database);
    }
    await database.cloudState.put({ key: 'base', revision: nextRevision, digest: nextDigest });
  });
}
