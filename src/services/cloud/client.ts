import { createAuthClient } from '@neon/auth';
import type { Remote } from './sync';

import { authEndpoint, syncEndpoint } from './endpoints';

const url = import.meta.env.DEV ? location.origin + '/ascend-auth' : import.meta.env.VITE_NEON_AUTH_URL || authEndpoint;
const api = import.meta.env.DEV ? location.origin + '/ascend-sync' : import.meta.env.VITE_NEON_SYNC_URL || syncEndpoint;
export const auth = createAuthClient(String(url));

export function accountRemote(id: string): Remote {
  async function request(path: string, body?: string) {
    const result = await auth.token();
    if (!result?.data?.token) throw new Error('Session expired. Sign in again to sync.');
    const response = await fetch(String(api).replace(/\/$/, '') + '/workspace' + path, {
      method: body ? 'PUT' : 'GET',
      cache: 'no-store',
      headers: {
        Authorization: 'Bearer ' + result.data.token,
        'X-Ascend-Account': id,
        'Content-Type': 'application/json',
      },
      body,
      signal: AbortSignal.timeout(25000),
    });
    if (response.status === 409) throw new Error('Another device saved changes. Sync again.');
    if (response.status === 401) throw new Error('Session expired. Sign in again to sync.');
    if (response.status === 413) throw new Error('Backup exceeds 8 MB. Export a copy from Settings.');
    if (!response.ok) throw new Error('Cloud unavailable. Changes remain on this device.');
    const data = await response.json();
    if (!Number.isSafeInteger(data.revision) || data.revision < 0) throw new Error('Invalid sync response.');
    return data;
  }
  return {
    read: revision => request('?since=' + revision),
    write: async (revision, snapshot) => (await request('', JSON.stringify({ revision, snapshot }))).revision,
  };
}
