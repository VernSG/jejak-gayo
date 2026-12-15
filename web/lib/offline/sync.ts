'use client';

import {
  listQueue,
  markQueueItemFailed,
  removeQueueItems,
  type OfflineQueueItem,
} from './queue';

export interface SyncRunResult {
  status: 'OK' | 'AUTH_REQUIRED' | 'NETWORK_ERROR' | 'EMPTY';
  accepted: number;
  duplicates: number;
  failed: number;
}

const BATCH_SIZE = 20;

function postBatch(batch: OfflineQueueItem[]): Promise<Response> {
  return fetch('/api/sync', {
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
}

/** Item yang disebut server di details[].field, misalnya "items.0.payload.plot_code". */
async function invalidItems(
  resp: Response,
  batch: OfflineQueueItem[],
): Promise<OfflineQueueItem[]> {
  const body = (await resp.json()) as {
    error?: { details?: Array<{ field: string }> };
  };
  const indexes = new Set(
    (body.error?.details ?? []).map((d) => Number(/^items\.(\d+)\./.exec(d.field)?.[1])),
  );
  const named = batch.filter((_, i) => indexes.has(i));
  return named.length > 0 ? named : batch;
}

export async function syncOfflineQueue(): Promise<SyncRunResult> {
  let pending = (await listQueue()).filter((i) => i.status === 'PENDING');
  const total = { accepted: 0, duplicates: 0, failed: 0 };
  if (pending.length === 0) return { status: 'EMPTY', ...total };

  try {
    while (pending.length > 0) {
      const batch = pending.slice(0, BATCH_SIZE);
      const resp = await postBatch(batch);

      // K-14: Jika sesi habis (401), antrean tetap utuh dan UI meminta login ulang
      if (resp.status === 401) return { status: 'AUTH_REQUIRED', ...total };

      // Skema salah: tandai item yang salah, lalu kirim ulang item lain
      if (resp.status === 422) {
        const bad = await invalidItems(resp, batch);
        for (const b of bad) await markQueueItemFailed(b.client_uuid, 'VALIDATION_ERROR');
        total.failed += bad.length;
        pending = pending.filter((p) => !bad.includes(p));
        continue;
      }

      if (!resp.ok) return { status: 'NETWORK_ERROR', ...total };

      const data = (await resp.json()) as {
        accepted: string[];
        duplicates: string[];
        failed: Array<{ client_uuid: string; code: string }>;
      };
      await removeQueueItems([...data.accepted, ...data.duplicates]);
      for (const f of data.failed) await markQueueItemFailed(f.client_uuid, f.code);

      total.accepted += data.accepted.length;
      total.duplicates += data.duplicates.length;
      total.failed += data.failed.length;
      pending = pending.slice(batch.length);
    }
  } catch {
    return { status: 'NETWORK_ERROR', ...total };
  }
  return { status: 'OK', ...total };
}
