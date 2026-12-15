# `web/components/` — Komponen UI Bersama

## Tujuan
Menyediakan komponen UI yang dapat dipakai ulang: navigasi aplikasi (`AppNav`), chip lampu lalu lintas aksesibel (`TrafficLightChip`), dan lencana mode AI (`AiModeBadge`).

## Kebutuhan yang ditangani
FR-15, FR-20, NFR-12.

## Posisi dalam arsitektur
Bagian dari **Web App** (C4 L3), diimpor oleh halaman-halaman di `web/app/`.

## Kontrak
- `TrafficLightChip({ light })`
- `AiModeBadge({ mode, modelVersion })` — model berawalan `pra_rilis` diberi penanda merah
- `AppNav({ cooperativeName, userDisplayName, role })`

## Aturan dan ambang
Tampilan memakai tema Furrow dari Hallmark. Warna, huruf, dan jarak hanya diambil dari `web/app/tokens.css`. Oranye hanya untuk isian tombol, bukan untuk teks.

Warna lampu selalu disertai ikon (`LampMark`: cakram, segitiga, wajik) + teks; label `mock` = *"MODE SIMULASI — DATA CONTOH"*, `cache` = *"MODE DEMO — DATA TERSIMPAN"*.

## Dependensi
`react`, `next/link`, `lucide-react`.

## Cara menjalankan dan menguji
`npm run typecheck` & `npm run lint`.

## Test case terkait
Review aksesibilitas NFR-12 & label mode K-06.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `AppNav`, `TrafficLightChip`, `AiModeBadge`, `SatelliteThumb` (citra + garis kebun) | Selesai |

## Langkah lanjutan
1. Periksa posisi garis kebun dengan citra Sentinel-2 nyata (`TODO(JG-AI-003)`).

## Keputusan terkait
[ADR-012](../../docs/decisions/ADR-012_label_mode_dan_simulasi.md).
