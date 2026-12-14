'use client';

import {
  listQueue,
  markQueueItemFailed,
  removeQueueItems,
} from './queue';

export interface SyncRunResult {
  status: 'OK' | 'AUTH_REQUIRED' | 'NETWORK_ERROR' | 'EMPTY';
  accepted: number;
  duplicates: number;
  failed: number;
}

export async function syncOfflineQueue(): Promise<SyncRunResult> {
  const items = await listQueue();
  const pending = items.filter((i) => i.status === 'PENDING');
  if (pending.length === 0) {
    return { status: 'EMPTY', accepted: 0, duplicates: 0, failed: 0 };
  }

  let totalAccepted = 0;
  let totalDup = 0;
  let totalFailed = 0;

  for (let i = 0; i < pending.length; i += 20) {
    const batch = pending.slice(i, i + 20);
    try {
      const resp = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: batch.map((b) => ({
            client_uuid: b.client_uuid,
            type: 'PLOT_CREATE',
            payload: b.payload,
          })),
        }),
      });

      // K-14: Jika sesi habis (401), antrean tetap utuh dan UI meminta login ulang
      if (resp.status === 401) {
        return {
          status: 'AUTH_REQUIRED',
          accepted: totalAccepted,
          duplicates: totalDup,
          failed: totalFailed,
        };
      }

      if (!resp.ok) {
        return {
          status: 'NETWORK_ERROR',
          accepted: totalAccepted,
          duplicates: totalDup,
          failed: totalFailed,
        };
      }

      const data = (await resp.json()) as {
        accepted: string[];
        duplicates: string[];
        failed: Array<{ client_uuid: string; code: string }>;
      };

      await removeQueueItems([...data.accepted, ...data.duplicates]);
      for (const f of data.failed) {
        await markQueueItemFailed(f.client_uuid, f.code);
      }

      totalAccepted += data.accepted.length;
      totalDup += data.duplicates.length;
      totalFailed += data.failed.length;
    } catch {
      return {
        status: 'NETWORK_ERROR',
        accepted: totalAccepted,
        duplicates: totalDup,
        failed: totalFailed,
      };
    }
  }

  return {
    status: 'OK',
    accepted: totalAccepted,
    duplicates: totalDup,
    failed: totalFailed,
  };
}
