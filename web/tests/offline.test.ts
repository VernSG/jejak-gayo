import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSyncScheduler, nextBackoffMs } from '@/lib/offline/backoff';
import {
  enqueuePlot,
  listQueue,
  requeueItem,
  type OfflineQueueItem,
} from '@/lib/offline/queue';
import { syncOfflineQueue } from '@/lib/offline/sync';

function item(n: number): OfflineQueueItem {
  const uuid = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  return {
    client_uuid: uuid,
    type: 'PLOT_CREATE',
    status: 'PENDING',
    created_at: `2026-12-15T00:00:${String(n).padStart(2, '0')}Z`,
    payload: {
      client_uuid: uuid,
      lot_id: 'lot_1',
      farmer_id: 'frm_1',
      plot_code: `KBN-${n}`,
      source: 'GPS',
      geometry: { type: 'Point', coordinates: [96.823456, 4.612345] },
      declared_area_ha: 1.4,
      gps_accuracy_m: 8,
    },
  };
}

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('syncOfflineQueue', () => {
  it('menghapus accepted dan duplicates, menandai failed', async () => {
    const items = [item(1), item(2), item(3)];
    for (const i of items) await enqueuePlot(i);
    vi.stubGlobal('fetch', async () =>
      reply(200, {
        accepted: [items[0].client_uuid],
        duplicates: [items[1].client_uuid],
        failed: [{ client_uuid: items[2].client_uuid, code: 'PLOT_CODE_EXISTS' }],
      }),
    );
    expect(await syncOfflineQueue()).toEqual({
      status: 'OK', accepted: 1, duplicates: 1, failed: 1,
    });
    const rest = await listQueue();
    expect(rest).toHaveLength(1);
    expect(rest[0]).toMatchObject({ status: 'FAILED', error_code: 'PLOT_CODE_EXISTS' });
  });

  it('401 menghasilkan AUTH_REQUIRED dan antrean tetap utuh (TC-30)', async () => {
    await enqueuePlot(item(1));
    vi.stubGlobal('fetch', async () => reply(401, {}));
    expect((await syncOfflineQueue()).status).toBe('AUTH_REQUIRED');
    expect((await listQueue())[0].status).toBe('PENDING');
  });

  it('galat jaringan mempertahankan antrean', async () => {
    await enqueuePlot(item(1));
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('offline');
    });
    expect((await syncOfflineQueue()).status).toBe('NETWORK_ERROR');
    expect(await listQueue()).toHaveLength(1);
  });

  it('mengirim maksimal 20 item per batch', async () => {
    for (let n = 1; n <= 21; n++) await enqueuePlot(item(n));
    const sizes: number[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      const sent = JSON.parse(init.body as string).items as Array<{ client_uuid: string }>;
      sizes.push(sent.length);
      return reply(200, { accepted: sent.map((s) => s.client_uuid), duplicates: [], failed: [] });
    });
    expect((await syncOfflineQueue()).accepted).toBe(21);
    expect(sizes).toEqual([20, 1]);
  });

  it('satu item dengan skema salah (422) tidak menahan item lain', async () => {
    const items = [item(1), item(2)];
    for (const i of items) await enqueuePlot(i);
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      const sent = JSON.parse(init.body as string).items as Array<{ client_uuid: string }>;
      if (sent.length === 2) {
        return reply(422, {
          error: { code: 'VALIDATION_ERROR', details: [{ field: 'items.0.payload.plot_code' }] },
        });
      }
      return reply(200, { accepted: [sent[0].client_uuid], duplicates: [], failed: [] });
    });
    expect(await syncOfflineQueue()).toEqual({
      status: 'OK', accepted: 1, duplicates: 0, failed: 1,
    });
    const rest = await listQueue();
    expect(rest.map((r) => [r.client_uuid, r.error_code])).toEqual([
      [items[0].client_uuid, 'VALIDATION_ERROR'],
    ]);
  });

  it('item FAILED yang diperbaiki kembali PENDING dengan kode baru', async () => {
    const failed: OfflineQueueItem = { ...item(1), status: 'FAILED', error_code: 'PLOT_CODE_EXISTS' };
    await enqueuePlot(failed);
    await requeueItem(failed.client_uuid, 'KBN-BARU');
    const [q] = await listQueue();
    expect(q.status).toBe('PENDING');
    expect(q.error_code).toBeUndefined();
    expect(q.payload.plot_code).toBe('KBN-BARU');
  });
});

describe('backoff NFR-03', () => {
  it('jeda 5, 10, 20 detik dan maksimum 5 menit', () => {
    expect([1, 2, 3].map(nextBackoffMs)).toEqual([5_000, 10_000, 20_000]);
    expect(nextBackoffMs(50)).toBe(300_000);
  });

  it('menjadwalkan ulang setelah galat jaringan dan reset setelah sukses', async () => {
    vi.useFakeTimers();
    const results = ['NETWORK_ERROR', 'NETWORK_ERROR', 'OK', 'NETWORK_ERROR', 'OK'] as const;
    let calls = 0;
    const s = createSyncScheduler(async () => results[calls++]);
    await s.trigger();
    expect(calls).toBe(1);
    await vi.advanceTimersByTimeAsync(4_999);
    expect(calls).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toBe(2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toBe(3);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(calls).toBe(3);
    await s.trigger();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(calls).toBe(5);
    s.stop();
  });

  it('interval rutin tidak memotong jeda backoff dan sinkron tidak berjalan ganda', async () => {
    vi.useFakeTimers();
    let calls = 0;
    const s = createSyncScheduler(async () => {
      calls += 1;
      return 'NETWORK_ERROR';
    });
    await Promise.all([s.trigger(), s.trigger()]);
    expect(calls).toBe(1);
    await s.tick();
    expect(calls).toBe(1);
    s.stop();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(calls).toBe(1);
  });
});
