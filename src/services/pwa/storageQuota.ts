export interface StorageQuotaSnapshot {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  percentUsed: number | null;
  nearLimit: boolean;
  persisted: boolean | null;
}

export const STORAGE_WARNING_RATIO = 0.8;

export function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'Unavailable';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export async function readStorageEstimate(): Promise<StorageQuotaSnapshot> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.estimate !== 'function'
  ) {
    return {
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      percentUsed: null,
      nearLimit: false,
      persisted: null,
    };
  }

  try {
    const [est, persisted] = await Promise.all([
      navigator.storage.estimate(),
      typeof navigator.storage.persisted === 'function'
        ? navigator.storage.persisted().catch(() => null)
        : Promise.resolve(null),
    ]);

    const usageBytes = typeof est.usage === 'number' ? est.usage : null;
    const quotaBytes = typeof est.quota === 'number' && est.quota > 0 ? est.quota : null;
    const ratio =
      usageBytes !== null && quotaBytes !== null ? usageBytes / quotaBytes : null;
    const percentUsed = ratio !== null ? Number((ratio * 100).toFixed(1)) : null;

    return {
      supported: true,
      usageBytes,
      quotaBytes,
      percentUsed,
      nearLimit: ratio !== null && ratio >= STORAGE_WARNING_RATIO,
      persisted,
    };
  } catch {
    return {
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      percentUsed: null,
      nearLimit: false,
      persisted: null,
    };
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String(err.name) : '';
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED'
  );
}
