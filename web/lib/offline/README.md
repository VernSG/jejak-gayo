# `web/lib/offline/` — Antrean IndexedDB & Sinkronisasi

## Tujuan
Menyimpan entri kebun lapangan secara lokal di IndexedDB (`queue` dan `bootstrap`) beserta `client_uuid` idempoten dan menyinkronkannya ke `/api/sync`.

## Kebutuhan yang ditangani
FR-05, NFR-01, NFR-02, NFR-03; Risiko `O-02`.

## Posisi dalam arsitektur
Berjalan di browser pada halaman `/lapangan` (Kontainer **Web App**, C4 L2).

## Kontrak
- `enqueuePlot`, `listQueue`, `removeQueueItems`, `markQueueItemFailed`, `saveBootstrapSnapshot`, `loadBootstrapSnapshot` (`queue.ts`)
- `syncOfflineQueue()` (`sync.ts`)

## Aturan dan ambang
Sinkron per 20 item; pemicu `online`, interval 60 s, manual; 401 → `AUTH_REQUIRED` tanpa menghapus antrean (K-14).

## Dependensi
`idb`.

## Cara menjalankan dan menguji
Uji manual di `/lapangan` dengan DevTools Offline & `npm run typecheck`.

## Test case terkait
`TC-05`..`TC-07`, `TC-30` (`web/tests/offline.test.ts`).

## Status implementasi
| Bagian | Status |
| --- | --- |
| `queue.ts`, `sync.ts` (backoff 5–300 s), `public/sw.js` | Selesai; uji ponsel belum |

## Langkah lanjutan
1. `TODO(JG-OFF-001)`: Kalibrasi parameter `WALK_MAX_ACCURACY_M` dan `WALK_MIN_STEP_M` di lapangan.

## Keputusan terkait
[ADR-005](../../../docs/decisions/ADR-001_006_ringkasan.md), [ADR-009](../../../docs/decisions/ADR-009_kebun_lapangan_ke_lot.md), [ADR-019](../../../docs/decisions/ADR-019_sw_dan_sesi.md).
