import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatBytes,
  isQuotaExceededError,
  readStorageEstimate,
} from '@/services/pwa/storageQuota';

describe('Phase 7 Storage Quota, Fallback & Error Hardening', () => {
  const originalStorage = navigator.storage;

  afterEach(() => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: originalStorage,
    });
  });

  it('reports nearLimit warning when storage utilization exceeds 80%', async () => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        estimate: vi.fn().mockResolvedValue({
          usage: 85 * 1024 * 1024,
          quota: 100 * 1024 * 1024,
        }),
        persisted: vi.fn().mockResolvedValue(true),
      },
    });

    const snap = await readStorageEstimate();
    expect(snap.supported).toBe(true);
    expect(snap.percentUsed).toBe(85);
    expect(snap.nearLimit).toBe(true);
    expect(snap.persisted).toBe(true);
    expect(formatBytes(snap.usageBytes)).toBe('85.0 MB');
  });

  it('falls back safely when navigator.storage.estimate is missing', async () => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: undefined,
    });

    const snap = await readStorageEstimate();
    expect(snap.supported).toBe(false);
    expect(snap.percentUsed).toBeNull();
    expect(snap.nearLimit).toBe(false);
    expect(formatBytes(snap.usageBytes)).toBe('Unavailable');
  });

  it('detects DOM QuotaExceededError across browsers cleanly', () => {
    const err = new DOMException('Quota exceeded', 'QuotaExceededError');
    expect(isQuotaExceededError(err)).toBe(true);
    expect(isQuotaExceededError(new Error('Other'))).toBe(false);
  });
});
