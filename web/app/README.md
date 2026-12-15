# `web/app/` — Halaman Antarmuka (Next.js App Router)

## Tujuan
Menyediakan antarmuka web responsif untuk pengurus koperasi (desktop) dan petugas lapangan (mobile `/lapangan`).

## Kebutuhan yang ditangani
FR-01..FR-05, FR-13..FR-16, FR-18, FR-20, NFR-11, NFR-12.

## Posisi dalam arsitektur
Kontainer **Web App** (C4 L2). Memanggil route `/api/*` dan menyimpan antrean lokal di IndexedDB pada `/lapangan`.

## Kontrak
- `/login` — Login kode koperasi + username + PIN
- `/` — Halaman depan (tanpa masuk)
- `/lots` — Daftar lot & buat lot
- `/anggota` — Daftar anggota, tambah anggota (PENGURUS), ubah/cabut persetujuan & izin nama
- `/lots/[id]` — Dashboard ringkasan lot, jalankan cek, panel detail + visual, modal ekspor
- `/lots/[id]/input` — Unggah CSV/GeoJSON + pratinjau 10 baris
- `/lots/[id]/map` — Peta Leaflet lampu lalu lintas
- `/lapangan` — Mode lapangan offline (titik GPS `< 4 ha` & mode WALK `≥ 4 ha`)

## Aturan dan ambang
Tombol utama minimal tinggi 44 px (`NFR-11`); status lampu selalu disertai ikon & teks (`NFR-12`); label mode CACHE vs MOCK dibedakan (`K-06`).

## Dependensi
`next`, `react`, `leaflet`, `lucide-react`, `papaparse`, `@turf/turf`, `idb`.

## Cara menjalankan dan menguji
`npm run dev` lalu buka `http://localhost:3000`; `npm run typecheck`; `npm run lint`.

## Test case terkait
`TC-01`..`TC-07`, `TC-24`, `OPS-01`, `OPS-02`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| Seluruh 7 halaman PRD + v1.1 | Selesai |

## Langkah lanjutan
1. Uji kegunaan lapangan dengan pengurus & petugas (`OPS-01`/`OPS-02`).

## Keputusan terkait
[ADR-010](../../docs/decisions/ADR-010_mode_walk.md), [ADR-012](../../docs/decisions/ADR-012_label_mode_dan_simulasi.md), [ADR-019](../../docs/decisions/ADR-019_sw_dan_sesi.md).
