'use client';

import { openDB, type IDBPDatabase } from 'idb';

export interface OfflineQueueItem {
  client_uuid: string;
  type: 'PLOT_CREATE';
  status: 'PENDING' | 'FAILED';
  error_code?: string;
  created_at: string;
  payload: {
    client_uuid: string;
    lot_id: string;
    farmer_id: string;
    plot_code: string;
    source: 'GPS' | 'WALK';
    geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
    declared_area_ha: number;
    gps_accuracy_m: number | null;
    capture_meta?: Record<string, unknown> | null;
  };
}

export interface FieldRules {
  polygon_required_ha: number;
  walk_max_accuracy_m: number;
  walk_min_step_m: number;
  walk_min_points: number;
}

export interface BootstrapSnapshot {
  id: 'current';
  fetched_at: string;
  /** Ambang dari web/config/rules.ts; `undefined` pada snapshot versi lama. */
  rules?: FieldRules;
  lots: Array<{ id: string; lot_code: string; harvest_season: string; status: string }>;
  farmers: Array<{
    id: string;
    member_code: string;
    full_name: string;
    village: string | null;
    consent_status: string;
  }>;
}

const DB_NAME = 'jejak_gayo_offline';
const DB_VERSION = 1;

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('queue')) {
        db.createObjectStore('queue', { keyPath: 'client_uuid' });
      }
      if (!db.objectStoreNames.contains('bootstrap')) {
        db.createObjectStore('bootstrap', { keyPath: 'id' });
      }
    },
  });
}

export async function enqueuePlot(item: OfflineQueueItem): Promise<void> {
  const db = await getDb();
  await db.put('queue', item);
}

export async function listQueue(): Promise<OfflineQueueItem[]> {
  const db = await getDb();
  const items = (await db.getAll('queue')) as OfflineQueueItem[];
  return items.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function removeQueueItems(uuids: string[]): Promise<void> {
  if (uuids.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('queue', 'readwrite');
  for (const id of uuids) {
    await tx.store.delete(id);
  }
  await tx.done;
}

export async function markQueueItemFailed(
  clientUuid: string,
  code: string,
): Promise<void> {
  const db = await getDb();
  const item = (await db.get('queue', clientUuid)) as OfflineQueueItem | undefined;
  if (!item) return;
  item.status = 'FAILED';
  item.error_code = code;
  await db.put('queue', item);
}

/** Mengirim ulang item FAILED, dengan kode kebun baru bila pengguna mengubahnya. */
export async function requeueItem(clientUuid: string, plotCode: string): Promise<void> {
  const db = await getDb();
  const item = (await db.get('queue', clientUuid)) as OfflineQueueItem | undefined;
  if (!item) return;
  item.status = 'PENDING';
  delete item.error_code;
  item.payload.plot_code = plotCode;
  await db.put('queue', item);
}

export async function saveBootstrapSnapshot(
  snapshot: Omit<BootstrapSnapshot, 'id'>,
): Promise<void> {
  const db = await getDb();
  await db.put('bootstrap', { id: 'current', ...snapshot });
}

export async function loadBootstrapSnapshot(): Promise<BootstrapSnapshot | null> {
  const db = await getDb();
  const row = (await db.get('bootstrap', 'current')) as BootstrapSnapshot | undefined;
  return row ?? null;
}
